// Public API for the Nur-TV Downloader. Authentication is handled by a short-lived
// signed token; the API does not use cookies, so wildcard CORS is appropriate.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range",
  "Access-Control-Expose-Headers": "Content-Disposition, Content-Length, Content-Range, Accept-Ranges",
  "Access-Control-Max-Age": "86400"
};

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: {
    ...cors,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  }
});

async function sign(payload, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const data = new TextEncoder().encode(payload);
  const sig = await crypto.subtle.sign("HMAC", key, data);
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

async function valid(token, env) {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig || await sign(payload, env.TOKEN_SECRET) !== sig) return false;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const obj = JSON.parse(atob(normalized));
    return obj.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      const u = new URL(request.url);

      if (u.pathname === "/api/login" && request.method === "POST") {
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ error: "Некорректный запрос" }, 400);
        }

        if (String(body.code || "") !== env.ACCESS_CODE) {
          return json({ error: "Неверный код" }, 401);
        }

        const payload = btoa(JSON.stringify({
          exp: Math.floor(Date.now() / 1000) + 3600
        }))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replace(/=+$/, "");

        return json({
          token: payload + "." + await sign(payload, env.TOKEN_SECRET)
        });
      }

      if (u.pathname === "/api/file" &&
          (request.method === "GET" || request.method === "HEAD")) {
        if (!await valid(u.searchParams.get("token") || "", env)) {
          return json({ error: "Сеанс истёк. Введите код снова." }, 401);
        }

        const name = u.searchParams.get("name");
        const allowed = new Set([
          "dTelevizo.apk",
          "zutelevizo.backup",
          "playlist.m3u"
        ]);
        if (!allowed.has(name)) return json({ error: "Файл не найден" }, 404);

        // Obtain a temporary Yandex URL, but stream the file through this Worker.
        const publicKey = env.YANDEX_PUBLIC_LINK;
        const api =
          "https://cloud-api.yandex.net/v1/disk/public/resources/download?public_key=" +
          encodeURIComponent(publicKey) + "&path=" + encodeURIComponent("/" + name);

        const y = await fetch(api);
        if (!y.ok) {
          return json({ error: "Не удалось получить файл из хранилища" }, 502);
        }

        const info = await y.json();
        const range = request.headers.get("Range");
        const upstreamHeaders = range ? { Range: range } : {};
        const file = await fetch(info.href, {
          method: request.method,
          headers: upstreamHeaders
        });

        if (!file.ok && file.status !== 206) {
          return json({
            error: "Хранилище не смогло передать файл",
            status: file.status
          }, 502);
        }

        const headers = new Headers(cors);
        headers.set("Content-Type",
          file.headers.get("Content-Type") || "application/octet-stream");
        headers.set("Content-Disposition",
          'attachment; filename="' + name + '"');
        headers.set("Cache-Control", "no-store, no-transform");
        headers.set("Accept-Ranges",
          file.headers.get("Accept-Ranges") || "bytes");

        for (const h of ["Content-Length", "Content-Range"]) {
          const value = file.headers.get(h);
          if (value) headers.set(h, value);
        }

        // Preserve streaming and byte-range responses for mobile download managers.
        return new Response(request.method === "HEAD" ? null : file.body, {
          status: file.status,
          headers
        });
      }

      return json({ error: "Not found" }, 404);
    } catch (error) {
      // Keep CORS headers even for unexpected Worker errors so browsers can
      // display the actual API error instead of the opaque "Failed to fetch".
      return json({
        error: "Внутренняя ошибка Downloader",
        detail: String(error && error.message ? error.message : error)
      }, 500);
    }
  }
};
