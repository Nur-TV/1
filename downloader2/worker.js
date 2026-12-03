const FILES = [
  { name: "AFTvHome.apk", title: "AFTV Launcher" },
  { name: "AFileManager+.apk", title: "AFileManager+" },
  { name: "AmneziaWG.apk", title: "AmneziaWG" },
  { name: "KinoTrend.apk", title: "КиноТренд" },
  { name: "ZonaFree.apk", title: "Zona" },
  { name: "dTelevizo.apk", title: "Televizo" },
  { name: "nTorrServe.apk", title: "TorrServe" },
  { name: "nzzLeanKeyboard.apk", title: "Lean Keyboard" },
  { name: "nzzRuStoreATV.apk", title: "RuStore для Android TV" },
  { name: "tyoutube.tv.apk", title: "YouTube для ТВ" },
  { name: "zAIDA64.apk", title: "AIDA64" },
  { name: "zAPKPure_v3.20.6403_apkpure.com.apk", title: "APKPure" },
  { name: "zuamneziawg-export.zip", title: "Экспорт AmneziaWG" },
  { name: "zutelevizo.backup", title: "Резервная копия Televizo" }
];

const ALLOWED_ORIGIN = "https://nur-tv.github.io";
const API_ROOT = "https://api.github.com/repos/Nur-TV/My-Downloader-Files/contents/";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Range",
    "Access-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
    "Vary": "Origin"
  };
}

function json(data, status, origin, method = "GET") {
  return new Response(method === "HEAD" ? null : JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/api/files" && (request.method === "GET" || request.method === "HEAD")) {
      return json(FILES, 200, origin, request.method);
    }

    if (!["GET", "HEAD"].includes(request.method)) {
      return json({ error: "Method not allowed" }, 405, origin, request.method);
    }

    if (!url.pathname.startsWith("/download/")) {
      return json({ error: "Not found" }, 404, origin, request.method);
    }

    let filename;
    try {
      filename = decodeURIComponent(url.pathname.slice("/download/".length));
    } catch {
      return json({ error: "Invalid filename" }, 400, origin, request.method);
    }

    if (!FILES.some(file => file.name === filename)) {
      return json({ error: "File not found" }, 404, origin, request.method);
    }
    if (!env.GITHUB_TOKEN) {
      return json({ error: "Downloader is not configured" }, 503, origin, request.method);
    }

    const upstreamUrl = API_ROOT + encodeURIComponent(filename);
    const headers = {
      "Accept": "application/vnd.github.raw",
      "Authorization": "Bearer " + env.GITHUB_TOKEN,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Nur-TV-Downloader"
    };
    const range = request.headers.get("Range");
    if (range) headers.Range = range;

    let upstream;
    try {
      upstream = await fetch(upstreamUrl, { method: request.method, headers, redirect: "follow" });
    } catch {
      return json({ error: "Could not reach file storage" }, 502, origin, request.method);
    }

    if (!upstream.ok) {
      const status = upstream.status === 404 ? 404 : 502;
      return json({ error: status === 404 ? "File not found in storage" : "File storage error" }, status, origin, request.method);
    }

    const responseHeaders = new Headers({
      "Content-Type": "application/octet-stream",
      "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(filename),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders(origin)
    });
    for (const key of ["Content-Length", "Content-Range", "Accept-Ranges", "ETag", "Last-Modified"]) {
      const value = upstream.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }

    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      headers: responseHeaders
    });
  }
};