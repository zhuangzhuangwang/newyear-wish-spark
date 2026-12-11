# WishSpark 项目规范

## 项目定位
WishSpark 是面向朋友的免费新年祝福日历：房主创建 12 扇门的日历，邀请朋友异步填写秘密祝福，再按日期揭晓并分享。品牌描述为 “A Free New Year Wishes Calendar for Friends.”，Slogan 为 “Make Every Celebration a Little More Magical.”。Stitch 导出稿是视觉参考，不是业务实现或真实数据源。

## 当前架构与目录
- React、React Router、Vite、TypeScript：`app/` 客户端；`app/main.tsx` 是入口，`app/style.css` 是当前样式。
- Cloudflare Worker：`workers/app.ts` 提供 API；D1 持久化；Drizzle schema 位于 `app/db/schema.ts`，SQL 迁移位于 `drizzle/`。
- Worker 使用 D1/Drizzle 持久化；代码保留 Turnstile 服务端验证和媒体扩展类型，但当前 Production 的 Turnstile 临时关闭，R2 媒体上传未实现/未绑定。`wrangler.toml` 定义 local/staging/production 配置。
- Stitch HTML 和 `momentworld_design_system.md` 是设计参考；`.agents/skills/` 是领域规范。不得把当前未完成的页面、支付、媒体上传或部署占位描述为已交付。

## 通用交付规则
- 保留既有技术架构；修改前先读相关实现与迁移。业务数据只经服务端 API 和 D1，禁止用 localStorage 作权威持久化。
- 视觉沿用 Magical Midnight：午夜蓝、酒红门、香槟金、羊皮纸；优先复用 Stitch 的有效布局，并保持桌面/移动共用业务模型。
- 未揭晓祝福正文由服务端按身份和日期授权后返回。公开 API、HTML、日志、缓存和分享素材不得泄露秘密。
- 用户可见文本应为可翻译资源；营销内容诚实、可索引页面有独立 metadata，私人日历默认 noindex。
- 正式用户可见品牌使用 WishSpark 和正式域名 `https://newyear.wishspark.party/`；保留 `mw-` CSS、Cookie、数据库及 Cloudflare 内部资源标识，品牌迁移不得破坏既有会话。
- SEO/GEO 仅描述已实现功能；公开 HTML 提供可抓取的真实产品说明，首页 canonical/OG/Twitter/JSON-LD 与 sitemap 使用正式域名，私人路径由 Worker 响应头 noindex。
- 移动端优先检查 320px 宽度、触控目标、减少动态效果、图片体积和 Core Web Vitals。缓存仅用于公开且非敏感资源。
- 功能交付需运行适用的类型检查、自动化测试和构建；涉及 UI/API/权限时覆盖关键状态和拒绝路径。测试未运行或失败必须如实报告。
- D1 schema 变化必须有向前迁移；local、staging、production 使用隔离资源，秘钥用 Wrangler secrets，不提交真实凭据。
- 完成前核实：成功/空/错误/加载状态，权限边界，响应式与无障碍，测试结果，迁移和部署影响；不得以视觉稿、构建成功或模拟数据代替产品验收。

## 专业 Skills
按需读取 `.agents/skills/<name>/SKILL.md`，不为简单任务加载全部规范：UI 任务必须读 `ui-ux-design`；响应式任务读 `responsive-design`；SEO/GEO 任务分别读 `seo-optimization`/`geo-ai-search`；身份、权限、秘密数据读 `security-privacy`；数据库/API 读 `backend-engineering`；Cloudflare 发布读 `cloudflare-deployment`；功能交付读 `qa-testing`。可组合 Skills；增长、性能、无障碍、国际化按任务需要加入。
