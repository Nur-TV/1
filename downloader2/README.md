# Nur-TV Downloader 2

Второй Downloader. Первый сайт и его Worker не изменяются.

## Адрес страницы

После публикации GitHub Pages:
https://nur-tv.github.io/1/2/

## Что уже добавлено

- `2/index.html` — отдельная открытая страница со списком 14 файлов.
- `downloader2/worker.js` — отдельный Cloudflare Worker, который скачивает файлы из приватного репозитория `Nur-TV/My-Downloader-Files`.
- Никакой авторизации посетителей, паролей или подтверждений нет.
- GitHub-токен остаётся только в секрете Worker и не попадает в браузер.
- Файлы передаются потоком, без загрузки целиком в память Worker.

## Что нужно сделать один раз в Cloudflare

1. Открой Cloudflare → Workers & Pages → Create → Worker.
2. Назови Worker `nurtv-downloader2`.
3. Открой редактор кода и полностью замени шаблон содержимым файла `downloader2/worker.js`.
4. Нажми Deploy.
5. В настройках Worker открой Settings → Variables and Secrets → Add → Secret.
6. Имя секрета: `GITHUB_TOKEN`.
7. Значение: GitHub Fine-grained Personal Access Token с доступом только к репозиторию `Nur-TV/My-Downloader-Files` и правом Contents: Read-only.
8. Сохрани секрет и повторно опубликуй Worker.

Worker будет доступен по адресу вида `https://nurtv-downloader2.<имя-аккаунта>.workers.dev`. Точный адрес Cloudflare покажет после Deploy.

## Последний шаг подключения страницы

В `2/index.html` найди строку:

```js
const WORKER_URL = "PASTE_WORKER_URL_HERE";
```

Замени значение на точный адрес своего Worker, например `https://nurtv-downloader2.example.workers.dev`, сохрани файл в GitHub. После обновления GitHub Pages кнопки начнут скачивать файлы.

## Проверка

- `GET /api/files` — список разрешённых файлов.
- `GET /download/имя-файла` — скачивание.
- Worker отдаёт только имена из встроенного белого списка.
- Запросы к другим путям/именам отклоняются.

## Важно

Страница публичная, а скачивание открыто для любого посетителя. Приватный репозиторий с файлами остаётся приватным. Не вставляй GitHub-токен в HTML или в публичный репозиторий. Не используй токен с правами записи.
