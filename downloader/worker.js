const cors = {
  "Access-Control-Allow-Origin": "https://nur-tv.github.io",
  "Access-Control-Allow-Methods": "GET,HEAD,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range",
  "Vary": "Origin"
};
const json = (obj, status=200) => new Response(JSON.stringify(obj), {
  status, headers: {...cors, "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"no-store"}
});
async function sign(payload, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    {name:"HMAC",hash:"SHA-256"}, false, ["sign","verify"]);
  const data = new TextEncoder().encode(payload);
  const sig = await crypto.subtle.sign("HMAC", key, data);
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function valid(token, env) {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig || await sign(payload, env.TOKEN_SECRET) !== sig) return false;
    const obj = JSON.parse(atob(payload.replace(/-/g,"+").replace(/_/g,"/")));
    return obj.exp > Math.floor(Date.now()/1000);
  } catch { return false; }
}
export default {
 async fetch(request, env) {
  if (request.method === "OPTIONS") return new Response(null,{headers:cors});
  const u = new URL(request.url);
  if (u.pathname === "/api/login" && request.method === "POST") {
    let body; try { body = await request.json(); } catch { return json({error:"Некорректный запрос"},400); }
    if (String(body.code || "") !== env.ACCESS_CODE) return json({error:"Неверный код"},401);
    const payload = btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600}))
      .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    return json({token:payload+"."+await sign(payload,env.TOKEN_SECRET)});
  }
  if (u.pathname === "/api/file" && (request.method === "GET" || request.method === "HEAD")) {
    if (!await valid(u.searchParams.get("token")||"",env)) return json({error:"Сеанс истёк. Введите код снова."},401);
    const name = u.searchParams.get("name");
    const allowed = new Set(["dTelevizo.apk","zutelevizo.backup","playlist.m3u"]);
    if (!allowed.has(name)) return json({error:"Файл не найден"},404);

    // Ask Yandex for a temporary source URL, but never redirect the user's browser there.
    const publicKey = env.YANDEX_PUBLIC_LINK;
    const api = "https://cloud-api.yandex.net/v1/disk/public/resources/download?public_key="+encodeURIComponent(publicKey)+"&path="+encodeURIComponent("/"+name);
    const y = await fetch(api);
    if (!y.ok) return json({error:"Не удалось получить файл из хранилища"},502);
    const info = await y.json();

    // Proxy the response through this Worker. Preserve byte ranges for mobile
    // browsers and Android Download Manager, which may request partial content.
    const range = request.headers.get("Range");
    const upstreamHeaders = range ? {Range:range} : {};
    const file = await fetch(info.href, {
      method: request.method,
      headers: upstreamHeaders
    });
    if (!file.ok && file.status !== 206) {
      return json({error:"Хранилище не смогло передать файл",status:file.status},502);
    }

    const headers = new Headers(cors);
    headers.set("Content-Type", file.headers.get("Content-Type") || "application/octet-stream");
    headers.set("Content-Disposition", 'attachment; filename="'+name+'"');
    headers.set("Cache-Control", "no-store, no-transform");
    headers.set("Accept-Ranges", file.headers.get("Accept-Ranges") || "bytes");
    headers.set("Access-Control-Expose-Headers", "Content-Disposition, Content-Length, Content-Range, Accept-Ranges");
    for (const h of ["Content-Length","Content-Range"]) {
      const v = file.headers.get(h);
      if (v) headers.set(h, v);
    }
    // HEAD is used by some mobile download managers to inspect the file first.
    return new Response(request.method === "HEAD" ? null : file.body, {status:file.status, headers});
  }
  return json({error:"Not found"},404);
 }
};