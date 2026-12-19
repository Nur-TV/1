#!/usr/bin/env python3
"""Build a separate adult-only Nur-TV playlist from repository and archive sources."""
from __future__ import annotations
import re, zipfile, subprocess, concurrent.futures
from pathlib import Path
from collections import Counter
from urllib.parse import urlparse
import requests

ROOT = Path(".")
ARCHIVE = Path("live2-input/source.zip")
OUT = Path("/tmp/live18.m3u")
REPORT = Path("reports/live18-report.md")
URL_RE = re.compile(r'https?://[^\s"\'<>]+', re.I)
ADULT_RE = re.compile(r'(18\s*\+|xxx|porn|porno|pornhub|xvideos|xnxx|xhamster|redtube|youporn|erotic|erotica|adult|sex|sexy|playboy|penthouse|brazzers|hustler|dorcel|vivid|private|взросл|эрот|порно|секс|интим)', re.I)
VOD_RE = re.compile(r'(vod|видео|запис|фильм|movie|movies|film|films|serial|series|коллекц|архив|on.?demand)', re.I)
PLAYLIST_RE = re.compile(r'\.(m3u8?)(?:$|[?#])|playlist|iptv', re.I)
IMG_EXT = {".jpg",".jpeg",".png",".webp",".bmp"}
MEDIA_EXT = {".mp4",".mkv",".avi",".mov",".m4v",".webm",".flv",".wmv",".mpg",".mpeg"}

SOURCES = [
 ("Xteen18+TV","https://tinyurl.com/xteen18"),
 ("Sexture18+TV","https://tinyurl.com/sexture18"),
 ("Adultip18+TV","https://tinyurl.com/adultip18"),
 ("UfoTV","https://raw.githubusercontent.com/UFOTVM/TV/refs/heads/main/ufo.m3u"),
 ("FreeTV","https://raw.githubusercontent.com/Dimonovich/TV/Dimonovich/FREE/TV"),
 ("EndikTV","https://bit.ly/Endik1"),
 ("KinomixTV","https://tinyurl.com/KinomixTV"),
 ("VivamaxTV","https://bit.ly/vivamax-m3u"),
 ("ShamsTV","https://tinyurl.com/shamsiptv"),
 ("TivinorTV","https://raw.githubusercontent.com/Tivinor/tivinor/refs/heads/main/tivinor.m3u"),
 ("MaxTV","https://raw.githubusercontent.com/MaxTVNew01/Maxtvvhs/refs/heads/main/LICENSE.m3u"),
 ("ZunoTV","https://raw.githubusercontent.com/iptv-free/TV/refs/heads/FREE/TV"),
 ("DolovTV","https://raw.githubusercontent.com/Dolov07KBR/DF_IPTV/refs/heads/main/07.m3u"),
 ("MainTV","https://raw.githubusercontent.com/premiumtvam/sp.server.ru/refs/heads/main/README.md"),
 ("SpirtTV","https://spirt007.github.io/Tvru/Rus.m3u"),
 ("VeronaTV","https://raw.githubusercontent.com/IPTVSHARED/VeronaTV/refs/heads/main/VeronaTV.m3u"),
 ("ZabavaTV","https://raw.githubusercontent.com/CrocoUser/zabava-project/refs/heads/main/zabava-full.m3u"),
 ("Axenov","https://iptv.axenov.dev/so"),
 ("Loganet","https://loganet.vercel.app/LoganetXStrawberry.m3u"),
]
HEADERS={"User-Agent":"NurTV-Live18-Collector/1.0"}

def clean_url(u):
    return u.strip().rstrip("),;]}>'\"")

def parse_m3u(text, source):
    out=[]; block=[]
    for raw in text.replace("\ufeff","").splitlines():
        line=raw.strip()
        if not line: continue
        if line.startswith("#EXTINF:"):
            block=[line]
        elif line.startswith("#"):
            if block: block.append(line)
        elif line.lower().startswith(("http://","https://")):
            if block: out.append((block[:],clean_url(line),source))
            block=[]
    return out

def ocr(data):
    try:
        p=subprocess.run(["tesseract","stdin","stdout","-l","eng+rus"],input=data,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=10)
        return p.stdout.decode("utf-8","ignore")
    except Exception:
        return ""

def attr(line,key):
    m=re.search(rf'{re.escape(key)}="([^"]*)"',line,re.I)
    return m.group(1).strip() if m else ""

def adult_match(block,url,source):
    meta=" ".join(block)+" "+url
    if source in {"Xteen18+TV","Sexture18+TV","Adultip18+TV"}:
        return True
    return bool(ADULT_RE.search(meta))

def genre_group(meta, is_vod):
    s=meta.lower()
    if re.search(r'(lesbian|lesbo|girl.?girl|wlw|лесби)',s): genre="Лесби"
    elif re.search(r'(gay|homo|men.?men|мужчин.?мужчин|гей)',s): genre="Гей"
    elif re.search(r'(bdsm|bondage|fetish|фетиш|бдсм|доминир)',s): genre="Фетиш"
    elif re.search(r'(amateur|homemade|user.?generated|любител|домашн)',s): genre="Любительское"
    elif re.search(r'(anime|hentai|аниме|хентай)',s): genre="Аниме"
    elif re.search(r'(milf|mature|зрел)',s): genre="MILF"
    elif re.search(r'(soft|erotic|эрот|романтик)',s): genre="Эротика"
    else: genre="Разное 18+"
    return ("VOD — " if is_vod else "Эфир — ")+genre

def set_group(line,group):
    val=group.replace('"',"'")
    if re.search(r'group-title="[^"]*"',line,re.I):
        return re.sub(r'group-title="[^"]*"',f'group-title="{val}"',line,count=1,flags=re.I)
    pos=line.rfind(",")
    return line[:pos]+f' group-title="{val}"'+line[pos:] if pos>=0 else line

def fetch_playlist(name,url):
    try:
        r=requests.get(url,headers=HEADERS,timeout=(12,35))
        r.raise_for_status()
        body=r.content[:50*1024*1024].decode("utf-8-sig",errors="replace")
        if "#EXTM3U" not in body[:8192] and "#EXTINF:" not in body[:8192]:
            return [], None, "not_m3u"
        return parse_m3u(body,r.url or name),r.url,"ok"
    except Exception as e:
        return [],None,"fetch_error:"+type(e).__name__

def main():
    all_entries=[]; stats=Counter(); playlist_urls=set()
    # Scan every playlist file already present in the repository, excluding generated outputs.
    for p in ROOT.rglob("*"):
        if not p.is_file() or p == OUT or ".git" in p.parts: continue
        if p.suffix.lower() not in {".m3u",".m3u8"}: continue
        if p.name.lower() in {"live18.m3u","live2.m3u"}: continue
        try:
            all_entries.extend(parse_m3u(p.read_text(encoding="utf-8-sig",errors="replace"),str(p)))
            stats["repository_playlists_scanned"] += 1
        except Exception:
            stats["repository_playlist_errors"] += 1

    # Scan the uploaded archive: all embedded M3U files, screenshots, and backup strings.
    if ARCHIVE.exists():
        with zipfile.ZipFile(ARCHIVE) as z:
            for info in z.infolist():
                if info.is_dir(): continue
                name=info.filename; low=name.lower()
                try: data=z.read(info)
                except Exception:
                    stats["archive_read_errors"]+=1; continue
                if low.endswith((".m3u",".m3u8")):
                    all_entries.extend(parse_m3u(data.decode("utf-8-sig",errors="replace"),"archive:"+name))
                    stats["archive_playlists_scanned"]+=1
                elif Path(low).suffix in IMG_EXT:
                    text=ocr(data)
                    urls=[clean_url(x) for x in URL_RE.findall(text)]
                    stats["ocr_urls_found"]+=len(urls)
                    playlist_urls.update(u for u in urls if PLAYLIST_RE.search(u))
                elif "backup" in low or low.endswith((".json",".txt",".db")):
                    decoded=data.decode("utf-8",errors="ignore")
                    urls=[clean_url(x) for x in URL_RE.findall(decoded)]
                    stats["backup_urls_found"]+=len(urls)
                    playlist_urls.update(u for u in urls if PLAYLIST_RE.search(u))
    else:
        stats["archive_missing"]=1

    # Fetch all known source playlists, plus playlist URLs discovered in screenshots/backups.
    remote=list(SOURCES)+[("Archive-discovered",u) for u in sorted(playlist_urls)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        futures=[pool.submit(fetch_playlist,n,u) for n,u in remote]
        for (name,url),f in zip(remote,futures):
            entries,final_url,status=f.result()
            stats["remote_sources_loaded" if status=="ok" else "remote_source_errors"]+=1
            if entries:
                # Preserve the source identity for dedicated adult feeds.
                if name in {"Xteen18+TV","Sexture18+TV","Adultip18+TV"}:
                    entries=[(b,u,name) for b,u,_ in entries]
                all_entries.extend(entries)

    # Keep every positively identified adult item; include live streams and VOD.
    unique={}
    adult_candidates=0
    for block,url,source in all_entries:
        if not url.startswith(("http://","https://")): continue
        if not adult_match(block,url,source): continue
        adult_candidates += 1
        first=block[0] if block else ""
        name=first.rsplit(",",1)[-1].strip() if "," in first else urlparse(url).netloc
        group=attr(first,"group-title")
        meta=" ".join([name,group,first,url,source])
        path=urlparse(url).path.lower()
        is_vod=bool(VOD_RE.search(meta)) or Path(path).suffix in MEDIA_EXT
        new_group=genre_group(meta,is_vod)
        block=block[:] if block else [f'#EXTINF:-1,{name or "18+ stream"}']
        block[0]=set_group(block[0],new_group)
        # Keep the first occurrence; avoid duplicating exact stream URLs.
        unique.setdefault(url,(block,url,source,new_group))
    entries=list(unique.values())
    if not entries:
        raise SystemExit("No adult entries identified; refusing to publish an empty playlist.")

    lines=["#EXTM3U"]
    for block,url,source,group in entries:
        lines.extend(block); lines.append(url)
    OUT.write_text("\n".join(lines)+"\n",encoding="utf-8")

    groups=Counter(x[3] for x in entries)
    sources=Counter(x[2] for x in entries)
    REPORT.parent.mkdir(parents=True,exist_ok=True)
    REPORT.write_text(
        "# Nur-TV Premium 18+ — отчёт сборки\n\n"
        f"- Уникальных отобранных ссылок: {len(entries)}\n"
        f"- Плейлистов в репозитории прочитано: {stats['repository_playlists_scanned']}\n"
        f"- Плейлистов в архиве прочитано: {stats['archive_playlists_scanned']}\n"
        f"- Удалённых дублей URL: {max(0, adult_candidates-len(unique))}\n"
        f"- Ссылок из OCR изображений: {stats['ocr_urls_found']}\n"
        f"- Ссылок из backup: {stats['backup_urls_found']}\n"
        f"- Удалённых по явной классификации не-18+: не включались в подборку\n\n"
        "## Группы\n\n"+ "\n".join(f"- {k}: {v}" for k,v in groups.most_common())+
        "\n\n## Источники\n\n"+ "\n".join(f"- {k}: {v}" for k,v in sources.most_common())+
        "\n\n**Важно:** это первичная сборка по признакам названий, групп и источников. "
        "Доступность потоков ещё не подтверждена проверкой с российского VPS; её проведём отдельно. "
        "Ссылки из скриншотов учитываются, если OCR смог распознать адрес плейлиста.\n",
        encoding="utf-8")
    print(REPORT.read_text(encoding="utf-8"))
    if not lines[0].startswith("#EXTM3U"): raise SystemExit("Invalid M3U")
    if sum(1 for x in lines if x.startswith("#EXTINF:")) != len(entries): raise SystemExit("Entry count mismatch")

if __name__=="__main__":
    main()
