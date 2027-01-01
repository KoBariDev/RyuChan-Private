// Vercel Edge Middleware：RSS 内容协商（浏览器给美化页 /rss/，阅读器给原始 XML）
// RSS 内容协商：浏览器 Accept 含 text/html 给美化页 /rss/，阅读器给原始 XML。
// ?format=html / ?format=xml 可强制指定。逻辑在各平台入口各一份（worker/middleware/functions/netlify）。
function wantsRssHtml(request) {
  const url = new URL(request.url);
  if (url.pathname !== "/rss.xml") return false;
  const format = url.searchParams.get("format");
  if (format === "html") return true;
  if (format === "xml") return false;
  const accept = request.headers.get("accept") || "";
  return accept.split(",").some((part) => {
    const [type, ...params] = part.trim().split(";");
    if (type.trim().toLowerCase() !== "text/html") return false;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    return !q || Number.parseFloat(q.slice(2)) > 0;
  });
}

export const config = { matcher: "/rss.xml" };

export default async function middleware(request) {
  if (!wantsRssHtml(request)) return; // 放行静态 rss.xml
  const res = await fetch(new URL("/rss/", request.url), { headers: { accept: "text/html" } });
  const headers = new Headers(res.headers);
  headers.set("Vary", "Accept");
  return new Response(res.body, { status: res.status, headers });
}
