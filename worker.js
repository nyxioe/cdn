// cdn.nyxel.me — CDN 命中节点查询
// 风格参照 ip.skk.moe/cdn-node-lookup：卡片网格、打开自动探测
// 能拿到节点代码的显示节点，拿不到的显示延迟与连通状态

const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>CDN 命中节点查询 | cdn.nyxel.me</title>
<meta name="description" content="查看访问常见 CDN 服务时所命中的 CDN 边缘节点信息">
<style>
:root{
  --bg:#0a0a0b;--card:#161618;--border:#26262a;--text:#f5f5f4;--muted:#9c9ca3;
  --green:#4ade80;--yellow:#facc15;--red:#f87171;--shadow:0 8px 30px rgba(0,0,0,.35);
}
html.light{
  --bg:#fafaf9;--card:#ffffff;--border:#e7e7e4;--text:#1a1a18;--muted:#8a8a84;
  --green:#16a34a;--yellow:#ca8a04;--red:#dc2626;--shadow:0 8px 30px rgba(0,0,0,.06);
}
*{margin:0;padding:0;box-sizing:border-box}
body{background:var(--bg);color:var(--text);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased;transition:background .3s,color .3s}
.wrap{max-width:880px;margin:0 auto;padding:0 20px 60px}
header{position:sticky;top:14px;z-index:10;display:flex;justify-content:space-between;align-items:center;
  padding:12px 18px;margin:14px 0 8px;border:1px solid transparent;border-radius:999px;transition:all .3s}
header.scrolled{background:var(--card);border-color:var(--border);box-shadow:var(--shadow)}
.logo{font-weight:700;font-size:16px}
.logo span{color:var(--muted);font-weight:400;font-size:13px;margin-left:8px}
.icon-btn{background:none;border:1px solid var(--border);color:var(--text);width:36px;height:36px;
  border-radius:50%;cursor:pointer;font-size:16px;line-height:1}
h1{font-size:34px;font-weight:800;margin:36px 0 8px}
.sub{color:var(--muted);font-size:15px;margin-bottom:30px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}
.card{background:var(--card);border:1px solid var(--border);border-radius:14px;
  box-shadow:var(--shadow);padding:22px 18px;text-align:center}
.vendor{color:var(--muted);font-size:14px;font-weight:600;letter-spacing:.04em}
.divider{height:1px;background:var(--border);margin:16px 0}
.result{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:19px;font-weight:650;
  word-break:break-all;min-height:26px}
.result.fail{color:var(--red);font-size:15px}
.meta{color:var(--muted);font-size:12.5px;margin-top:7px;font-variant-numeric:tabular-nums}
.meta .fast{color:var(--green)} .meta .mid{color:var(--yellow)}
.skel{display:inline-block;width:90px;height:18px;border-radius:6px;background:var(--border);
  animation:pulse 1.2s ease-in-out infinite}
@keyframes pulse{50%{opacity:.4}}
footer{text-align:center;color:var(--muted);font-size:13px;margin-top:40px;line-height:1.9}
footer a{color:var(--muted)}
@media (max-width:560px){h1{font-size:27px}.grid{grid-template-columns:1fr 1fr;gap:12px}.result{font-size:16px}}
</style>
</head>
<body>
<div class="wrap">
  <header id="nav">
    <div class="logo">CDN 命中节点<span>cdn.nyxel.me</span></div>
    <button class="icon-btn" id="theme-btn" title="切换主题" aria-label="切换主题">◐</button>
  </header>
  <h1>CDN 命中节点查询</h1>
  <p class="sub">查看访问常见 CDN 服务时所命中的 CDN 边缘节点信息</p>
  <div class="grid" id="grid"></div>
  <footer>© 2026 cdn.nyxel.me<br>
    <a href="https://ip.nyxel.me">本机 IP 查询</a> · 节点信息来自各 CDN 公开探测接口，仅供参考</footer>
</div>
<script>
const savedTheme = localStorage.getItem("theme");
if (savedTheme === "light" || (!savedTheme && matchMedia("(prefers-color-scheme: light)").matches))
  document.documentElement.classList.add("light");
document.getElementById("theme-btn").onclick = () => {
  const light = document.documentElement.classList.toggle("light");
  localStorage.setItem("theme", light ? "light" : "dark");
};
addEventListener("scroll", () =>
  document.getElementById("nav").classList.toggle("scrolled", scrollY > 24), { passive: true });

// 探测项：trace 类接口能返回节点代码；其余用请求计时测连通与延迟
const TARGETS = [
  { name: "Cloudflare", type: "cf", url: "https://www.cloudflare.com/cdn-cgi/trace" },
  { name: "Cloudflare 中国网络", type: "cf", url: "https://cf-ns.com/cdn-cgi/trace" },
  { name: "Fastly", type: "ping", url: "https://www.fastly.com/favicon.ico" },
  { name: "jsDelivr", type: "header", url: "https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js",
    headers: ["x-served-by", "x-cache"] },
  { name: "AWS CloudFront", type: "ping", url: "https://d1.awsstatic.com/favicon.ico" },
  { name: "Akamai", type: "ping", url: "https://www.akamai.com/favicon.ico" },
  { name: "Bunny CDN", type: "ping", url: "https://bunnycdn.com/favicon.ico" },
  { name: "CDN77", type: "ping", url: "https://www.cdn77.com/favicon.ico" },
  { name: "Tencent EdgeOne", type: "ping", url: "https://cloud.tencent.com/favicon.ico" },
  { name: "字节跳动", type: "ping", url: "https://www.bytedance.com/favicon.ico" },
  { name: "网易", type: "ping", url: "https://www.163.com/favicon.ico" },
  { name: "Zenlayer", type: "ping", url: "https://www.zenlayer.com/favicon.ico" },
  { name: "CacheFly", type: "ping", url: "https://www.cachefly.com/favicon.ico" },
  { name: "Medianova", type: "ping", url: "https://www.medianova.com/favicon.ico" },
  { name: "OVH CDN", type: "ping", url: "https://www.ovhcloud.com/favicon.ico" },
  { name: "Google Cloud CDN", type: "ping", url: "https://www.gstatic.com/favicon.ico" },
  { name: "Melbicom", type: "ping", url: "https://www.melbicom.net/favicon.ico" },
  { name: "Virtuozzo (CDN.net)", type: "ping", url: "https://debug.onappcdn.com/favicon.ico" },
];

const grid = document.getElementById("grid");
grid.innerHTML = TARGETS.map((t, i) => \`<div class="card">
  <div class="vendor">\${t.name}</div>
  <div class="divider"></div>
  <div class="result" id="r-\${i}"><span class="skel"></span></div>
  <div class="meta" id="m-\${i}"></div>
</div>\`).join("");

function show(i, result, ms, fail) {
  const r = document.getElementById("r-" + i);
  const m = document.getElementById("m-" + i);
  r.textContent = result;
  r.classList.toggle("fail", !!fail);
  if (ms != null) {
    const cls = ms < 300 ? "fast" : "mid";
    m.innerHTML = '<span class="' + cls + '">' + ms + ' ms</span>';
  }
}

async function probeCf(t, i) {
  const t0 = performance.now();
  const text = await fetch(t.url, { cache: "no-store" }).then(r => r.text());
  const ms = Math.round(performance.now() - t0);
  const colo = (text.match(/^colo=(.+)$/m) || [])[1];
  const ip = (text.match(/^ip=(.+)$/m) || [])[1];
  if (colo) {
    show(i, colo, ms);
    if (ip) document.getElementById("m-" + i).innerHTML += " · " + ip;
  } else show(i, "获取失败", ms, true);
}

async function probeHeader(t, i) {
  const t0 = performance.now();
  const r = await fetch(t.url, { cache: "no-store" });
  const ms = Math.round(performance.now() - t0);
  const vals = t.headers.map(h => r.headers.get(h)).filter(Boolean);
  show(i, vals.length ? vals.join(" · ") : "已连通", ms);
}

function probePing(t, i) {
  return new Promise(resolve => {
    const img = new Image();
    const t0 = performance.now();
    const done = ok => {
      const ms = Math.round(performance.now() - t0);
      if (ok) show(i, "已连通", ms);
      else show(i, "获取失败", null, true);
      resolve();
    };
    img.onload = () => done(true);
    img.onerror = () => done(performance.now() - t0 < 3000);
    setTimeout(() => done(false), 6000);
    img.src = t.url + "?t=" + Date.now();
  });
}

TARGETS.forEach(async (t, i) => {
  try {
    if (t.type === "cf") await probeCf(t, i);
    else if (t.type === "header") await probeHeader(t, i);
    else await probePing(t, i);
  } catch { show(i, "获取失败", null, true); }
});
</script>
</body>
</html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/") {
      return new Response(HTML, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-cache",
        },
      });
    }
    if (url.pathname === "/api") {
      const cf = request.cf || {};
      return new Response(JSON.stringify({
        colo: cf.colo, country: cf.country, city: cf.city,
        ip: request.headers.get("cf-connecting-ip"),
      }, null, 2), {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "access-control-allow-origin": "*",
          "cache-control": "no-store",
        },
      });
    }
    return new Response("Not Found", { status: 404 });
  },
};
