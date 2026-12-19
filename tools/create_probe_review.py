import collections
import csv
import re
from pathlib import Path

PLAYLIST = Path("playlist-preview.m3u")
RESULTS = Path("probe-results.csv")
OUT = Path("playlist-review.m3u")
REPORT = Path("probe-cleanup-report.md")
REMOVE_STATUSES = {"http_401", "http_404", "http_410", "paywall_error", "error_page"}

def load_results():
    with RESULTS.open(encoding="utf-8-sig", newline="") as file:
        return {row["url"]: row for row in csv.DictReader(file)}

def parse_playlist(text):
    lines = text.splitlines()
    header = next((line for line in lines if line.startswith("#EXTM3U")), "#EXTM3U")
    entries, pending = [], []
    for line in lines:
        if line.startswith("#EXTINF:"):
            if pending:
                entries.append((pending, None))
            pending = [line]
        elif pending:
            if line.startswith("#"):
                pending.append(line)
            elif line.strip():
                entries.append((pending, line.strip()))
                pending = []
    if pending:
        entries.append((pending, None))
    return header, entries

def group_of(block):
    match = re.search(r'group-title="([^"]*)"', block[0], re.I)
    return match.group(1) if match else "Без категории"

def name_of(block):
    return block[0].rsplit(",", 1)[-1].strip() if "," in block[0] else "(без названия)"

def main():
    results = load_results()
    header, entries = parse_playlist(PLAYLIST.read_text(encoding="utf-8-sig"))
    kept_lines = [header]
    removed = collections.Counter()
    removed_groups = collections.Counter()
    removed_names = collections.Counter()
    total = 0
    for block, url in entries:
        if url is None:
            kept_lines.extend(block)
            continue
        total += 1
        row = results.get(url)
        status = row["status"] if row else "not_probed"
        name, group = name_of(block), group_of(block)
        if status in REMOVE_STATUSES:
            removed[status] += 1
            removed_groups[group] += 1
            removed_names[(name, status)] += 1
            continue
        kept_lines.extend(block)
        kept_lines.append(url)
    OUT.write_text("\n".join(kept_lines) + "\n", encoding="utf-8")
    counts = collections.Counter(row["status"] for row in results.values())
    lines = [
        "# Очистка черновика по фактической проверке", "",
        "Создан отдельный файл playlist-review.m3u. Действующий live1.m3u не изменяется.",
        "Автоматически удаляются только подтверждённые HTTP 401/404/410, страницы с явными сообщениями о нехватке средств/оплате и HTML/JSON-страницы вместо медиапотока.",
        "HTTP 403, тайм-ауты, 5xx, DNS/соединение и неопределённые ошибки оставлены: проверка проходит вне России и эти результаты могут быть вызваны геоблокировкой или временным сбоем.",
        f"- Записей в черновике: {total}",
        f"- Удалено записей: {sum(removed.values())}",
        f"- Осталось записей: {total - sum(removed.values())}",
        f"- Успешно обнаружен аудио/видеопоток: {counts.get('ok', 0)}",
        f"- Удалено paywall: {removed.get('paywall_error', 0)}",
        f"- Удалено error pages: {removed.get('error_page', 0)}",
        f"- Удалено HTTP 401/404/410: {removed.get('http_401', 0) + removed.get('http_404', 0) + removed.get('http_410', 0)}",
        f"- Оставлено на дополнительную проверку (403/timeout/прочее): {counts.get('http_403', 0) + counts.get('timeout', 0) + counts.get('no_media_or_other_error', 0) + counts.get('probe_error', 0)}",
        "", "## Удалено по группам", ""
    ]
    lines += [f"- {group}: {count}" for group, count in removed_groups.most_common()]
    lines += ["", "## Примеры удалённых записей", ""]
    for (name, status), count in removed_names.most_common(60):
        lines.append(f"- [{status}] {name} — записей: {count}")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))

if __name__ == "__main__":
    main()
