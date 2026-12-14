#!/usr/bin/env python3
"""Read-only identity audit for the published Nur-TV M3U playlist."""
import csv, re, collections, gzip, hashlib, concurrent.futures, requests
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image, ImageOps
from io import BytesIO

PLAYLIST=Path("live/nurtv-7c4a91d3e8b62f50a7c1d9e4.m3u")
OUT=Path("channel-identity-audit")
OUT.mkdir(exist_ok=True)
QUALITY=re.compile(r"(?i)\b(FHD|UHD|4K|8K|HD|SD|HEVC|H265|H264|1080P|720P|50FPS|60FPS)\b")
SHIFT=re.compile(r"(?i)(?:\(\s*([+-]\d{1,2})\s*\)|\b([+-]\d{1,2})\s*(?:час(?:а|ов)?|h)\b)")
REGIONS=["Москва","МСК","Санкт-Петербург","СПб","Екатеринбург","Новосибирск","Казань","Нижний Новгород","Самара","Челябинск","Уфа","Пермь","Краснодар","Ростов","Волгоград","Воронеж","Саратов","Тюмень","Омск","Иркутск","Красноярск","Владивосток","Хабаровск","Калининград","Белгород","Курск","Тверь","Рязань","Ярославль","Тула","Липецк","Тамбов","Брянск","Смоленск","Псков","Мурманск","Архангельск","Коми","Карелия","Дагестан","Чечня","Татарстан","Башкортостан","Удмуртия","Якутия","Саха","Бурятия","Крым","Севастополь","Грозный","Оренбург","Пенза","Иваново","Кострома","Вологда","Череповец","Астрахань","Абакан","Барнаул","Томск","Кемерово","Новокузнецк","Магадан","Сахалин","Камчатка","Чита","Ульяновск","Йошкар-Ола","Саранск","Чебоксары","Калуга","Владимир","Курган","Беларусь","Казахстан","Узбекистан","Таджикистан","Армения","Азербайджан","Грузия","Кыргызстан","Киргизстан","Молдова","Украина","Латвия","Литва","Эстония","Турция","Германия","США"]
REGION_RE=re.compile("|".join(sorted((re.escape(x) for x in REGIONS),key=len,reverse=True)),re.I)
PUNCT=re.compile(r"[^0-9a-zа-яё]+",re.I)

def attrs(line):
    return {k.lower():v for k,v in re.findall(r'([\w-]+)="([^"]*)"',line)}
def norm(s):
    s=(s or "").lower().replace("ё","е")
    s=re.sub(r"[ᴴᴰ]","",s)
    s=re.sub(r"[\[\]{}]"," ",s)
    return " ".join(PUNCT.sub(" ",s).split())
def parse_name(name):
    raw=name.strip()
    quality=",".join(sorted(set(x.upper() for x in QUALITY.findall(raw))))
    sm=SHIFT.search(raw); shift=(sm.group(1) or sm.group(2)) if sm else ""
    rm=REGION_RE.search(raw); region=rm.group(0) if rm else ""
    base=QUALITY.sub(" ",raw); base=SHIFT.sub(" ",base)
    if region: base=re.sub(re.escape(region)," ",base,flags=re.I)
    base=re.sub(r"(?i)\b(архив|дубль|резерв|backup)\b"," ",base)
    return norm(base),region,shift,quality

def load_epg():
    result=collections.defaultdict(list)
    path=Path("epg.xml.gz")
    if not path.exists(): return result
    try:
        with gzip.open(path,"rb") as stream:
            for _,elem in ET.iterparse(stream,events=("end",)):
                if elem.tag.rsplit("}",1)[-1]=="channel":
                    cid=elem.attrib.get("id","")
                    names=[(x.text or "").strip() for x in elem if x.tag.rsplit("}",1)[-1]=="display-name" and (x.text or "").strip()]
                    if cid and names: result[cid].extend(names)
                    elem.clear()
    except Exception as exc:
        print(f"EPG parse warning: {exc}")
    return result

def image_hash(url):
    try:
        response=requests.get(url,timeout=(4,8),headers={"User-Agent":"NurTV-Logo-Audit/1.0"})
        if response.status_code!=200 or not response.content or len(response.content)>2_000_000: return ""
        image=Image.open(BytesIO(response.content))
        image=ImageOps.fit(image.convert("L"),(8,8))
        pixels=list(image.getdata()); avg=sum(pixels)/len(pixels)
        bits=sum((1<<i) for i,p in enumerate(pixels) if p>=avg)
        return f"{bits:016x}"
    except Exception:
        return ""

def main():
    if not PLAYLIST.exists(): raise SystemExit("live/nurtv-7c4a91d3e8b62f50a7c1d9e4.m3u not found")
    lines=PLAYLIST.read_text(encoding="utf-8-sig",errors="replace").splitlines()
    rows=[]
    for i,line in enumerate(lines):
        if not line.startswith("#EXTINF:"): continue
        j=i+1
        while j<len(lines) and (not lines[j].strip() or lines[j].lstrip().startswith("#")) and not lines[j].startswith("#EXTINF:"):
            j+=1
        url=lines[j].strip() if j<len(lines) and not lines[j].startswith("#") else ""
        if not url: continue
        a=attrs(line); name=line.rsplit(",",1)[-1].strip()
        base,region,shift,quality=parse_name(name)
        rows.append({"name":name,"base_name":base,"region":region,"time_shift":shift,"quality":quality,
          "group":a.get("group-title",""),"tvg_id":a.get("tvg-id",""),"logo":a.get("tvg-logo",""),
          "url":url,"host":urlparse(url).netloc.lower()})
    epg=load_epg()
    for r in rows:
        r["epg_names"]=" | ".join(sorted(set(epg.get(r["tvg_id"],[])))) if r["tvg_id"] else ""
    logo_urls=sorted({r["logo"] for r in rows if r["logo"]})
    logo_hashes={}
    with concurrent.futures.ThreadPoolExecutor(max_workers=40) as pool:
        for url,digest in zip(logo_urls,pool.map(image_hash,logo_urls)):
            logo_hashes[url]=digest
    for r in rows: r["logo_hash"]=logo_hashes.get(r["logo"],"")
    def unique(field): return len({r[field] for r in rows if r[field]})
    brand=collections.defaultdict(list); brand_region=collections.defaultdict(list)
    by_id=collections.defaultdict(list); by_logo=collections.defaultdict(list); by_logo_hash=collections.defaultdict(list); by_url=collections.defaultdict(list)
    for r in rows:
        brand[r["base_name"]].append(r)
        brand_region[(r["base_name"],r["region"].lower(),r["time_shift"])].append(r)
        if r["tvg_id"]: by_id[r["tvg_id"]].append(r)
        if r["logo"]: by_logo[r["logo"]].append(r)
        if r["logo_hash"]: by_logo_hash[r["logo_hash"]].append(r)
        by_url[r["url"]].append(r)
    def write_clusters(path,groups,headers):
        with path.open("w",encoding="utf-8-sig",newline="") as f:
            w=csv.writer(f); w.writerow(headers+["entries","unique_urls","unique_ids","unique_logos","groups","examples"])
            for key,items in sorted(groups.items(),key=lambda x:(-len(x[1]),str(x[0]))):
                keys=key if isinstance(key,tuple) else (key,)
                w.writerow(list(keys)+[len(items),len({x["url"] for x in items}),len({x["tvg_id"] for x in items if x["tvg_id"]}),
                  len({x["logo"] for x in items if x["logo"]})," | ".join(sorted({x["group"] for x in items if x["group"]})),
                  " | ".join(sorted({x["name"] for x in items})[:12])])
    with (OUT/"entries.csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    write_clusters(OUT/"brand-candidates.csv",brand,["base_name"])
    write_clusters(OUT/"brand-region-candidates.csv",brand_region,["base_name","region","time_shift"])
    write_clusters(OUT/"tvg-id-collisions.csv",{k:v for k,v in by_id.items() if len({x["base_name"] for x in v})>1},["tvg_id"])
    write_clusters(OUT/"logo-shared.csv",{k:v for k,v in by_logo.items() if len({x["base_name"] for x in v})>1},["logo"])
    write_clusters(OUT/"logo-image-clusters.csv",{k:v for k,v in by_logo_hash.items() if len({x["base_name"] for x in v})>1},["logo_hash"])
    write_clusters(OUT/"url-duplicates.csv",{k:v for k,v in by_url.items() if len(v)>1},["url"])
    exact=len({r["name"] for r in rows}); normalized=len({norm(r["name"]) for r in rows})
    brands=len({r["base_name"] for r in rows if r["base_name"]})
    variants=len({(r["base_name"],r["region"].lower(),r["time_shift"]) for r in rows if r["base_name"]})
    collisions=sum(1 for v in by_id.values() if len({x["base_name"] for x in v})>1)
    multi_ids=sum(1 for v in brand.values() if len({x["tvg_id"] for x in v if x["tvg_id"]})>1)
    duplicate_rows=sum(len(v)-1 for v in by_url.values())
    report=["# Nur-TV — аудит идентичности каналов","",
      "Метаданные M3U. Плейлист не изменялся. Одинаковое название само по себе не доказывает одинаковый эфир; регион и сдвиг времени вынесены отдельно.","",
      "## Сводка",f"- Записей M3U: **{len(rows):,}**",f"- Уникальных URL: **{unique('url'):,}**",
      f"- Точных названий: **{exact:,}**",f"- Названий после нормализации: **{normalized:,}**",
      f"- Базовых названий-кандидатов после снятия качества/региона/архива: **{brands:,}**",
      f"- Сочетаний канал + регион + часовой сдвиг: **{variants:,}**",
      f"- Записей без tvg-id: **{sum(not r['tvg_id'] for r in rows):,}**",
      f"- Записей без tvg-logo: **{sum(not r['logo'] for r in rows):,}**",
      f"- Уникальных tvg-id: **{unique('tvg_id'):,}**",f"- Уникальных URL логотипов: **{unique('logo'):,}**",
      f"- Повторных записей сверх одного на URL: **{duplicate_rows:,}**",
      f"- tvg-id, объединяющих разные базовые названия: **{collisions:,}**",
      f"- Базовых названий с несколькими tvg-id: **{multi_ids:,}**","","## Крупнейшие группы-кандидаты","","| Название | Записей | URL | ID | Логотипов |","|---|---:|---:|---:|---:|"]
    for name,items in sorted(brand.items(),key=lambda x:(-len(x[1]),x[0]))[:50]:
        report.append(f"| {name} | {len(items)} | {len({x['url'] for x in items})} | {len({x['tvg_id'] for x in items if x['tvg_id']})} | {len({x['logo'] for x in items if x['logo']})} |")
    report += ["","## Файлы","- entries.csv — все записи и их признаки.","- brand-candidates.csv — базовые названия-кандидаты.","- brand-region-candidates.csv — версии с сохранением региона и временного сдвига.","- tvg-id-collisions.csv — подозрительные объединения по EPG ID.","- logo-shared.csv — одинаковые URL логотипов у разных названий.","- logo-image-clusters.csv — визуально похожие логотипы по среднему хешу; это только подсказка.","- url-duplicates.csv — повторяющиеся URL.","- EPG display-name добавлен в entries.csv для сверки tvg-id с программной сеткой.",
      "","**Ограничение:** содержимое эфира не анализировалось. EPG и логотипы — вспомогательные признаки; ffprobe подтверждает наличие медиапотока, но не его телеканал. Для окончательной идентификации спорных групп нужна проверка выборочных кадров эфира."]
    (OUT/"README.md").write_text("\n".join(report)+"\n",encoding="utf-8")
    print("\n".join(report[:25]))
if __name__=="__main__": main()
