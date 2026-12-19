#!/usr/bin/env python3
"""Build Live2 exclusively from live2-input/source.zip. Never reads or writes live1.m3u."""
from __future__ import annotations
import concurrent.futures, hashlib, io, json, re, subprocess, tempfile, zipfile
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse
import requests
from PIL import Image, ImageChops, ImageStat

ARCHIVE = Path("live2-input/source.zip")
OUT = Path("live2.m3u")
REPORT = Path("reports/live2-report.md")
URL_RE = re.compile(r'https?://[^\s"\'<>]+', re.I)
PAY_RE = re.compile(r'(недостаточно\s+средств|недостаточно\s+денег|оплат(ите|а|ить)|пополн(ите|ить)\s+баланс|баланс\s+недостаточен|подписк(а|у)\s+не\s+актив|subscription\s+required|insufficient\s+funds|payment\s+required|account\s+balance)', re.I)
IMAGE_EXT = (".jpg",".jpeg",".png",".webp",".gif",".bmp")
PLAYLIST_EXT = (".m3u",".m3u8")

def clean_url(u):
    return u.strip().rstrip("),;]}>'\"")

def parse_m3u(text, source, entries, stats):
    pending=[]
    for raw in text.replace("\ufeff","").splitlines():
        line=raw.strip()
        if not line: continue
        if line.startswith("#EXTINF:"):
            pending=[line]
        elif line.startswith("#"):
            if pending: pending.append(line)
        elif line.lower().startswith(("http://","https://")):
            u=clean_url(line)
            if pending:
                entries.append((pending[:],u,source))
            else:
                stats["url_without_extinf"] += 1
            pending=[]

def strings_from_backup(data):
    # Televizo backups may be JSON, compressed or binary; scan decoded strings and URLs.
    for enc in ("utf-8-sig","utf-16","latin-1"):
        try:
            s=data.decode(enc,errors="ignore")
            if s: yield s
        except Exception: pass

def ocr_image(data):
    try:
        p=subprocess.run(["tesseract","stdin","stdout","-l","eng+rus"],input=data,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=12)
        return p.stdout.decode("utf-8","ignore")
    except Exception: return ""

def extract():
    if not ARCHIVE.exists(): raise SystemExit(f"Archive missing: {ARCHIVE}")
    entries=[]; stats=Counter(); ocr_hits=[]
    with zipfile.ZipFile(ARCHIVE) as z:
        for info in z.infolist():
            if info.is_dir(): continue
            name=info.filename; low=name.lower()
            data=z.read(info)
            if low.endswith(PLAYLIST_EXT):
                try: parse_m3u(data.decode("utf-8-sig",errors="replace"),name,entries,stats)
                except Exception as e: stats["playlist_read_error"]+=1
            elif low.endswith(IMAGE_EXT):
                text=ocr_image(data)
                urls=URL_RE.findall(text)
                for u in urls: stats["photo_urls_found"]+=1
                if urls: ocr_hits.append((name,urls))
                # URL text extracted from screenshots is retained as a URL source;
                # a synthetic entry is added only when a plausible playlist URL is found.
                for u in urls:
                    u=clean_url(u)
                    if any(x in u.lower() for x in (".m3u",".m3u8","playlist","iptv")):
                        entries.append((['#EXTINF:-1 group-title="Из архива OCR",'+name],u,"OCR:"+name))
            elif "backup" in low or low.endswith((".json",".txt",".db")):
                for s in strings_from_backup(data):
                    for u in URL_RE.findall(s):
                        u=clean_url(u)
                        if u.lower().endswith(PLAYLIST_EXT) or any(x in u.lower() for x in ("playlist","iptv","m3u")):
                            entries.append((['#EXTINF:-1 group-title="Плейлисты из backup",Источник из '+name],u,"backup:"+name))
    # Fetch discovered playlist URLs from backups/photos, then parse their M3U content.
    seen_fetch=set()
    for _,u,src in list(entries):
        if u in seen_fetch: continue
        seen_fetch.add(u)
        try:
            r=requests.get(u,timeout=(8,18),headers={"User-Agent":"NurTV-Live2-SourceCollector/1"})
            if r.ok and ("#EXTM3U" in r.text[:4096] or "#EXTINF:" in r.text[:4096]):
                parse_m3u(r.text,src+" -> "+u,entries,stats)
                stats["remote_playlists_loaded"]+=1
        except Exception: stats["remote_playlist_fetch_errors"]+=1
    # deduplicate by exact URL, preserving first metadata block
    unique={}; 
    for block,u,src in entries:
        if u.startswith(("http://","https://")): unique.setdefault(u,(block,u,src))
    return list(unique.values()),stats,ocr_hits

def probe(item):
    block,url,src=item
    # Never classify a timeout/403/geo restriction as dead; only positive evidence removes.
    try:
        with tempfile.TemporaryDirectory() as td:
            cmd=["ffmpeg","-hide_banner","-loglevel","error","-rw_timeout","12000000","-i",url,"-t","12","-vf","fps=1/3,scale=320:-1","-frames:v","4",str(Path(td)/"f-%02d.jpg")]
            p=subprocess.run(cmd,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=22)
            frames=sorted(Path(td).glob("f-*.jpg"))
            if not frames:
                # Check for audio-only streams before treating as unavailable.
                q=subprocess.run(["ffprobe","-v","error","-rw_timeout","8000000","-show_entries","stream=codec_type","-of","json",url],capture_output=True,text=True,timeout=12)
                types=[x.get("codec_type") for x in json.loads(q.stdout or "{}").get("streams",[])]
                if "audio" in types: return ("keep","audio_verified")
                if p.returncode != 0: return ("uncertain","decode_or_network_error")
                return ("remove","no_decodable_media")
            ocr=[]
            imgs=[]
            for f in frames:
                b=f.read_bytes(); ocr.append(ocr_image(b))
                imgs.append(Image.open(f).convert("L").resize((96,54)))
            text="\n".join(ocr)
            if PAY_RE.search(text): return ("remove","paywall_or_insufficient_funds")
            # Remove only a genuinely frozen frame across all sampled intervals.
            if len(imgs)>=3:
                diffs=[]
                for a,b in zip(imgs,imgs[1:]):
                    diffs.append(ImageStat.Stat(ImageChops.difference(a,b)).mean[0])
                if max(diffs)<0.08: return ("remove","identical_static_placeholder")
            return ("keep","video_decoded")
    except subprocess.TimeoutExpired: return ("uncertain","probe_timeout")
    except Exception: return ("uncertain","probe_error")

def main():
    entries,stats,ocr_hits=extract()
    if not entries: raise SystemExit("No playlist entries found in archive; refusing to publish.")
    results=Counter(); kept=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool:
        for item,(decision,reason) in zip(entries,pool.map(probe,entries)):
            results[reason]+=1
            if decision=="keep" or decision=="uncertain": kept.append(item)
    # Keep uncertain streams; only remove channels with positive evidence of failure/paywall/static content.
    lines=["#EXTM3U"]
    for block,url,src in kept:
        lines.extend(block); lines.append(url)
    OUT.write_text("\n".join(lines)+"\n",encoding="utf-8")
    REPORT.parent.mkdir(parents=True,exist_ok=True)
    REPORT.write_text(
        "# Live2 — отчёт проверки\n\n"
        f"- Уникальных URL из архива и найденных плейлистов: {len(entries)}\n"
        f"- Оставлено (включая неопределённые проверки): {len(kept)}\n"
        f"- Удалено по подтверждённым признакам: {len(entries)-len(kept)}\n"
        f"- URL из OCR изображений: {stats['photo_urls_found']}\n"
        f"- Дополнительных плейлистов загружено: {stats['remote_playlists_loaded']}\n\n"
        "## Результаты\n\n"+ "\n".join(f"- {k}: {v}" for k,v in results.most_common())+
        "\n\nНеопределённые сетевые ошибки и тайм-ауты сохраняются, чтобы не удалять каналы только из-за временной недоступности среды проверки.\n",
        encoding="utf-8")
    print(REPORT.read_text(encoding="utf-8"))
    if not lines[0].startswith("#EXTM3U"): raise SystemExit("Invalid M3U output")
    if len(kept)<1: raise SystemExit("No channels remain; refusing to publish.")

if __name__=="__main__": main()
