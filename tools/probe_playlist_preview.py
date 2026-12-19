import csv
import concurrent.futures
import collections
import re
import subprocess
import time
from pathlib import Path
from urllib.parse import urlparse

import requests

PLAYLIST = Path("playlist-preview.m3u")
REPORT = Path("probe-report.md")
CSV = Path("probe-results.csv")
WORKERS = 10
TIMEOUT = 8
BODY_LIMIT = 256 * 1024
UA = "Mozilla/5.0 NurTV-Stream-Audit/2.0"
PAYWALL = re.compile(
    r"не\s*хватает\s*средств|недостаточно\s*(?:средств|денег)|"
    r"пополните\s+баланс|баланс.{0,50}(?:недостат|нул|оплат)|"
    r"insufficient\s+funds|not\s+enough\s+(?:funds|balance)|"
    r"low\s+balance|payment\s+required|subscription\s+(?:expired|inactive)|"
    r"подписк\w*.{0,40}(?:истек|не\s+актив|оплат)|"
    r"тариф\w*.{0,40}(?:не\s+актив|не\s+оплачен)|"
    r"оплатите\s+(?:подписку|тариф)|доступ\s+не\s+оплачен",
    re.I,
)

def entries_from_m3u(path):
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    current = None
    for line in lines:
        if line.startswith("#EXTINF:"):
            current = line
        elif current is not None and line.strip() and not line.startswith("#"):
            yield current.rsplit(",", 1)[-1].strip(), line.strip()
            current = None

def http_error_page(url):
    """Only inspect failed ffprobe URLs; detect explicit paywalls and HTML/JSON login pages."""
    try:
        with requests.get(
            url,
            headers={"User-Agent": UA, "Range": f"bytes=0-{BODY_LIMIT-1}"},
            timeout=(4, 8),
            allow_redirects=True,
            stream=True,
        ) as response:
            status = response.status_code
            content_type = (response.headers.get("Content-Type") or "").lower()
            chunks = []
            size = 0
            for chunk in response.iter_content(32 * 1024):
                if not chunk:
                    continue
                chunks.append(chunk)
                size += len(chunk)
                if size >= BODY_LIMIT:
                    break
            body = b"".join(chunks)[:BODY_LIMIT]
            sample = body.decode("utf-8", errors="ignore")
            if PAYWALL.search(sample):
                return "paywall_error", f"HTTP {status}; найдено сообщение о балансе/оплате: {sample[:180]}"
            low = sample.lstrip().lower()
            is_html = "text/html" in content_type or low.startswith(("<!doctype html", "<html", "<head"))
            is_json_error = ("json" in content_type and re.search(r'"(?:error|message|status)"\s*:', sample, re.I))
            if status in {401, 404, 410}:
                return f"http_{status}", f"HTTP {status}"
            if is_html or is_json_error:
                return "error_page", f"HTTP {status}; {content_type}; вместо медиапотока получена HTML/JSON-страница"
    except requests.RequestException:
        pass
    return "", ""

def probe(item):
    name, url = item
    cmd = [
        "ffprobe", "-v", "error", "-rw_timeout", "8000000",
        "-user_agent", UA, "-analyzeduration", "1500000", "-probesize", "1500000",
        "-show_entries", "stream=codec_type", "-of", "csv=p=0", "-i", url
    ]
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=TIMEOUT)
        types = sorted(set(x.strip() for x in r.stdout.splitlines() if x.strip()))
        if r.returncode == 0 and any(x in {"video", "audio"} for x in types):
            return (url, name, "ok", "+".join(types), r.stderr[:300])
        err = (r.stderr or "").lower()
        status = ""
        if "404 not found" in err or "server returned 404" in err or "http error 404" in err:
            status = "http_404"
        elif "410 gone" in err or "http error 410" in err:
            status = "http_410"
        elif "401 unauthorized" in err or "http error 401" in err:
            status = "http_401"
        elif "403 forbidden" in err or "http error 403" in err:
            status = "http_403"
        elif "timed out" in err or "timeout" in err:
            status = "timeout"
        if not status or status in {"http_403", "no_media_or_other_error"}:
            body_status, body_error = http_error_page(url)
            if body_status:
                status = body_status
                err = body_error
        if not status:
            status = "no_media_or_other_error"
        return (url, name, status, "", (err or r.stderr)[:300])
    except subprocess.TimeoutExpired:
        return (url, name, "timeout", "", "ffprobe timed out")
    except Exception as exc:
        return (url, name, "probe_error", "", str(exc)[:300])

def main():
    all_entries = list(entries_from_m3u(PLAYLIST))
    first_name = {}
    for name, url in all_entries:
        first_name.setdefault(url, name)
    urls = list(first_name)
    print(f"Entries including alternatives: {len(all_entries)}")
    print(f"Unique stream URLs to probe once: {len(urls)}")
    results = []
    start = time.time()
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for offset in range(0, len(urls), 1000):
            batch = urls[offset:offset + 1000]
            futures = [pool.submit(probe, (first_name[url], url)) for url in batch]
            done = 0
            for future in concurrent.futures.as_completed(futures):
                results.append(future.result())
                done += 1
                if done % 100 == 0 or done == len(batch):
                    print(f"Probed {offset + done}/{len(urls)} unique URLs", flush=True)
    counts = collections.Counter(x[2] for x in results)
    hosts = collections.defaultdict(collections.Counter)
    for url, name, status, types, err in results:
        hosts[urlparse(url).netloc][status] += 1
    with CSV.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["status", "stream_types", "channel_name", "url", "error"])
        for url, name, status, types, err in sorted(results, key=lambda x: (x[2], x[1].lower())):
            writer.writerow([status, types, name, url, err])
    duration = round(time.time() - start, 1)
    lines = [
        "# Проверка потоков чернового плейлиста", "",
        "Каждый уникальный URL проверен один раз через ffprobe. Если ffprobe не смог открыть поток, дополнительно проверялся ответ сервера на явные сообщения об оплате/балансе и HTML/JSON-страницы ошибок.",
        "Проверка выполнялась из GitHub Actions runner, не из России. HTTP 403 и тайм-ауты не считаются доказательством неработоспособности: возможны геоблокировка и временные сбои.",
        f"- Записей плейлиста: {len(all_entries)}",
        f"- Уникальных URL проверено: {len(urls)}",
        f"- Время проверки: {duration} сек.",
        f"- Найден аудио/видеопоток: {counts.get('ok', 0)}",
        f"- Явные сообщения об оплате/балансе: {counts.get('paywall_error', 0)}",
        f"- HTML/JSON-страницы вместо потока: {counts.get('error_page', 0)}",
        f"- HTTP 404: {counts.get('http_404', 0)}",
        f"- HTTP 410: {counts.get('http_410', 0)}",
        f"- HTTP 401: {counts.get('http_401', 0)}",
        f"- HTTP 403 (не удаляется автоматически): {counts.get('http_403', 0)}",
        f"- Тайм-аут: {counts.get('timeout', 0)}",
        f"- Нет медиапотока/другая ошибка: {counts.get('no_media_or_other_error', 0) + counts.get('probe_error', 0)}",
        "", "## Хосты с наибольшим числом ошибок", ""
    ]
    for host, counter in sorted(hosts.items(), key=lambda x: (-sum(v for k, v in x[1].items() if k != "ok"), x[0]))[:30]:
        failed = sum(v for k, v in counter.items() if k != "ok")
        if failed:
            lines.append(f"- {host}: ошибок {failed}; " + ", ".join(f"{k}={v}" for k, v in counter.items()))
    lines += ["", "## Примеры ошибочных URL", ""]
    for url, name, status, types, err in [x for x in results if x[2] != "ok"][:100]:
        lines.append(f"- [{status}] {name} — {url} — {err[:160].replace(chr(10), ' ')}")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))

if __name__ == "__main__":
    main()
