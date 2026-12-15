# cdn.nyxel.me CDN 命中节点查询

参照 ip.skk.moe/cdn-node-lookup 风格的单文件 Cloudflare Worker。

- 打开自动探测 16 个 CDN：Cloudflare 两项显示命中节点代码（colo）与出口 IP，
  jsDelivr 显示响应头节点信息，其余显示连通状态与延迟
- 暗/亮主题、悬浮胶囊导航、卡片网格
- 部署：GitHub 仓库连接 Cloudflare，部署命令 npx wrangler deploy，绑 cdn.nyxel.me
