// Public API for the Nur-TV Downloader.
// PIN login and short-lived signed tokens remain in this Worker.
// Binary files are delivered directly by GitHub Releases (no Yandex proxying).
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

const FILES = Object.freeze({
  "dTelevizo.apk": "https://github.com/Nur-TV/1/releases/download/downloader-files-v1/dTelevizo.apk",
  "zutelevizo.backup": "https://github.com/Nur-TV/1/releases/download/downloader-files-v1/zutelevizo.backup",
  "playlist.m3u": "https://nur-tv.github.io/1/live1.m3u"
});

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

      if (u.pathname === "/api/ai/login" && request.method === "POST") {
        let body;
        try { body = await request.json(); } catch { return json({ error: "Некорректный запрос" }, 400); }
        const plans = Object.freeze({
          "299": env.AI_PIN_299,
          "499": env.AI_PIN_499,
          "500": env.AI_PIN_500,
          "799": env.AI_PIN_799,
          "999": env.AI_PIN_999
        });
        const plan = String(body.plan || "");
        const supplied = String(body.code || "");
        const expected = plans[plan];
        if (!expected || !supplied || supplied !== expected) {
          return json({ error: "Неверный пароль" }, 401);
        }
        return json({ ok: true, plan });
      }

      if (u.pathname === "/api/file" &&
          (request.method === "GET" || request.method === "HEAD")) {
        if (!await valid(u.searchParams.get("token") || "", env)) {
          return json({ error: "Сеанс истёк. Введите код снова." }, 401);
        }

        const name = u.searchParams.get("name") || "";
        const target = FILES[name];
        if (!target) return json({ error: "Файл не найден" }, 404);

        // Redirect only after authorization. The token is never forwarded to GitHub.
        return new Response(null, {
          status: 302,
          headers: {
            ...cors,
            "Location": target,
            "Cache-Control": "no-store",
            "Content-Disposition": 'attachment; filename="' + name + '"'
          }
        });
      }

      return json({ error: "Not found" }, 404);
    } catch (error) {
      return json({
        error: "Внутренняя ошибка Downloader",
        detail: String(error && error.message ? error.message : error)
      }, 500);
    }
  }
};