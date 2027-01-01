/**
 * Cloudflare Workers — 静态资源托管入口
 * 配合 wrangler.toml 中的 ASSETS binding 使用
 */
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

export default {
	async fetch(request, env) {
		// RSS 内容协商：浏览器打开 /rss.xml 给美化页，阅读器给原始 XML
		if (wantsRssHtml(request)) {
			const res = await env.ASSETS.fetch(new Request(new URL("/rss/", request.url), request));
			const headers = new Headers(res.headers);
			headers.set("Vary", "Accept");
			return new Response(res.body, { status: res.status, headers });
		}
		try {
			const res = await env.ASSETS.fetch(request);
			if (new URL(request.url).pathname === "/rss.xml") {
				const headers = new Headers(res.headers);
				headers.set("Vary", "Accept");
				return new Response(res.body, { status: res.status, headers });
			}
			return res;
		} catch {
			// SPA fallback: 对于 HTML 请求，回退到 index.html
			const accept = request.headers.get("Accept") || "";
			if (accept.includes("text/html")) {
				try {
					return await env.ASSETS.fetch(
						new Request(new URL("/index.html", request.url), request)
					);
				} catch {}
			}
			return new Response("Not Found", { status: 404 });
		}
	},
};
