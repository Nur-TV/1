#!/usr/bin/env python3
"""Strictly validate every URL in the generated Live18 M3U before publication."""
from __future__ import annotations
import concurrent.futures
import json
import os
import re
import subprocess
import threading
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

import requests

SOURCE = Path("/tmp/live18.m3u")
OUTPUT = Path("/tmp/live18.validated.m3u")
REPORT = Path("reports/live18-validation.md")
WORKERS = int(os.environ.get("LIVE18_CHECK_WORKERS", "96"))
HTTP_TIMEOUT = (4, 6)
PROBE_TIMEOUT = 10
HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; NurTV-Stream-Validator/1.0)",
    "Range": "bytes=0-4095",
}
PAYWALL = re.compile(
    r"(payment required|subscribe to continue|subscription required|"
    r"paywall|access denied|buy access|purchase access|"
    r"оплат(ите|а|ить)|подписк(а|у|и)|платн(ый|ая|ое|о)|"
    r"купить доступ|требуется оплата|авторизуйтесь|войдите в аккаунт)",
    re.I,
)
IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp", "image/avif"}
IMAGE_MAGIC = (
    b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n", b"GIF87a", b"GIF89a",
    b"RIFF", b"BM",
)
STATIC_CODECS = {"mjpeg", "png", "bmp", "gif", "webp", "jpeg2000"}

def parse_entries(text: str):
    block = []
    for raw in text.replace("\ufeff", "").splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("#EXTINF:"):
            block = [line]
        elif line.startswith("#"):
            if block:
                block.append(line)
        elif line.lower().startswith(("http://", "https://")):
            if block:
                yield block[:], line
            block = []

def reject_reason(url: str):
    try:
        with requests.get(url, headers=HEADERS, timeout=HTTP_TIMEOUT,
                          stream=True, allow_redirects=True) as response:
            status = response.status_code
            if status in (401, 402, 403, 407, 451):
                return "blocked_or_payment_http"
            if status in (404, 410):
                return "dead_http"
            if status >= 400:
                return "http_error"
            ctype = (response.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
            if ctype in IMAGE_TYPES or ctype.startswith("image/"):
                return "static_image"
            sample = next(response.iter_content(4096), b"")
            if any(sample.startswith(sig) for sig in IMAGE_MAGIC):
                if sample.startswith(b"RIFF") and sample[8:12] == b"WEBP":
                    return "static_image"
                if sample.startswith(b"RIFF"):
                    pass
                else:
                    return "static_image"
            lead = sample.lstrip()[:512].lower()
            if ctype == "text/html" or lead.startswith((b"<!doctype html", b"<html", b"<head", b"<body")):
                if PAYWALL.search(sample.decode("utf-8", "ignore")):
                    return "paywall_page"
                return "html_page_not_stream"
            return None
    except requests.exceptions.Timeout:
        return "http_timeout"
    except requests.exceptions.RequestException:
        return "http_connection_error"
    except Exception:
        return "http_probe_error"

def check_one(item):
    index, block, url = item
    reason = reject_reason(url)
    if reason:
        return index, None, reason
    try:
        cmd = [
            "ffprobe", "-v", "error", "-rw_timeout", "8000000",
            "-probesize", "1000000", "-analyzeduration", "3000000",
            "-show_entries", "stream=codec_type,codec_name",
            "-of", "json", url,
        ]
        p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                           text=True, timeout=PROBE_TIMEOUT, check=False)
        if p.returncode != 0:
            return index, None, "ffprobe_failed"
        payload = json.loads(p.stdout or "{}")
        streams = payload.get("streams") or []
        media = [s for s in streams if s.get("codec_type") in ("video", "audio")]
        if not media:
            return index, None, "no_audio_video_stream"
        if all(s.get("codec_type") == "video" and s.get("codec_name", "").lower() in STATIC_CODECS
               for s in media):
            return index, None, "static_image_codec"
        return index, (block, url), "ok"
    except subprocess.TimeoutExpired:
        return index, None, "ffprobe_timeout"
    except Exception:
        return index, None, "probe_error"

def main():
    if not SOURCE.is_file() or SOURCE.stat().st_size == 0:
        raise SystemExit("Generated playlist is missing or empty.")
    raw = SOURCE.read_text(encoding="utf-8-sig", errors="replace")
    if not raw.startswith("#EXTM3U"):
        raise SystemExit("Generated playlist has no #EXTM3U header.")
    entries = list(parse_entries(raw))
    if not entries:
        raise SystemExit("No entries to validate.")
    print(f"Validating {len(entries)} unique URLs with {WORKERS} workers", flush=True)
    stats = Counter()
    kept = [None] * len(entries)
    items = ((i, block, url) for i, (block, url) in enumerate(entries))
    done = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = [pool.submit(check_one, item) for item in items]
        for future in concurrent.futures.as_completed(futures):
            i, result, reason = future.result()
            stats[reason] += 1
            if result:
                kept[i] = result
            done += 1
            if done % 1000 == 0:
                print(f"Checked {done}/{len(entries)}; playable={stats['ok']}; rejected={done-stats['ok']}", flush=True)
    valid = [x for x in kept if x]
    if not valid:
        raise SystemExit("No verified playable streams; refusing to publish.")
    lines = ["#EXTM3U"]
    for block, url in valid:
        lines.extend(block)
        lines.append(url)
    OUTPUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    OUTPUT.replace(SOURCE)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    summary = [
        "# Live18 — отчёт проверки потоков", "",
        f"- Всего проверено URL: {len(entries)}",
        f"- Подтверждено ffprobe как аудио/видео: {len(valid)}",
        f"- Отсечено всего: {len(entries)-len(valid)}", "",
        "## Причины исключения", "",
    ]
    summary.extend(f"- {reason}: {count}" for reason, count in sorted(stats.items()) if reason != "ok")
    summary += [
        "", "Проверка выполнялась с HTTP-запросом и FFprobe. Отсекаются HTTP-ошибки/блокировки, "
        "HTML-страницы и страницы оплаты, изображения, а также URL без аудио- или видеопотока.",
        "Проверка с GitHub-hosted runner не гарантирует доступность из российского региона; "
        "геоблокировка и ограничения конкретного провайдера могут отличаться.", ""
    ]
    REPORT.write_text("\n".join(summary), encoding="utf-8")
    print("\n".join(summary), flush=True)
    print(f"Verified playlist entries: {len(valid)}", flush=True)

if __name__ == "__main__":
    main()
