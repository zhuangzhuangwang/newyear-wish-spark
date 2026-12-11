# MomentWorld — Phase 2.4 合并后主分支审查

审查日期：2026-12-10<br>
仓库：`zhuangzhuangwang/newyear-wish-spark`<br>
本地项目目录：`stitch_momentworld_social_celebration_platform/`<br>
分支：`main`<br>
本地 HEAD / `origin/main`：`0180988b3a7612cffed0971f96735b5bf816b4cd`

## 1. 当前 main 架构

- 前端：React 19、React Router、Vite、TypeScript；入口 `app/main.tsx`，路由在 `app/App.tsx`，共享样式在 `app/style.css`。
- 服务端：Cloudflare Worker `workers/app.ts`，同时通过绑定提供构建后的 SPA 静态资源。页面由客户端路由渲染，当前没有 SSR。
- 持久化：Cloudflare D1。Worker 在运行时通过 D1 `prepare/bind/batch` 执行 SQL；`app/db/schema.ts` 是 Drizzle schema，但 Worker 请求路径目前没有使用 Drizzle ORM。
- 迁移：`drizzle/0001_initial.sql`、`drizzle/0002_guest_expiry_and_rate_limit.sql`，由 Wrangler D1 migration 命令应用。`drizzle/meta/_journal.json` 当前 `entries` 为空，和已有 SQL migration 不一致；在生成下一份 Drizzle migration 前应先核对/修复 migration 元数据，避免迁移历史漂移。
- Cloudflare 资源：Wrangler 配置了 D1 `DB`、R2 `MEDIA` 和 SPA assets。R2 目前是预留绑定；当前产品没有媒体上传流程。
- 安全配置：Worker 使用 `SESSION_SECRET` 签名 Owner/Guest Cookie，支持 `TURNSTILE_SECRET` 服务端 Siteverify；前端使用构建变量 `VITE_TURNSTILE_SITE_KEY`。
- 质量保障：Vitest 单元测试、Wrangler 本地 D1 集成测试、Playwright + 本地 Worker/D1 E2E。GitHub Actions 工作流位于仓库根目录 `.github/workflows/ci.yml`，项目 npm 命令在子目录执行。
- 项目规范：`AGENTS.md` 和 13 个领域 Skills 均存在。

## 2. Phase 2.4 完成情况

Phase 2.4 的首页、创建体验和创建后增长闭环均已进入 `main`：

- 首页：品牌 Header、Hero、12 Doors 产品展示、How It Works、CTA 与 Footer，使用 Magical Midnight 设计系统。
- 创建页：桌面表单与实时日历预览并列，移动端纵向排列；四种 Worker 已支持主题以统一配置呈现。表单日期基于时区计算，门日期用 date-only/UTC 算术连续生成。
- 创建成功：真实 Worker 创建响应驱动成功页；仅使用服务端 `shareUrl` 作为好友链接。Owner 路由校验同源和日历路径，并依赖创建时设置的 HttpOnly Cookie。
- 分享与增长：复制链接、手动复制降级、Web Share、WhatsApp、Email；好友提交成功后显示“Create Your Own Calendar”，不重置 Guest Session 或额度。
- UI 没有伪造祝福内容；预览使用纯客户端数据。
- E2E 截图已随提交存于 `e2e/artifacts/phase-2-4/` 与 `e2e/artifacts/phase-2-4-3/`。
- Phase 2.4 的功能提交、报告和实际截图都包含于本次合并提交历史。

## 3. 尚未解决的技术问题

1. **生产资源仍是占位配置。** `wrangler.toml` 的 D1 ID 包含 `REPLACE_WITH_*_D1_DATABASE_ID`，staging/production 域名仍为 `*.momentworld.example`。目前不能据此执行正式部署。
2. **生产密钥与资源状态未核实。** 仓库只提供 `.dev.vars.example` 和空的前端 Site Key 示例。本次没有访问 Cloudflare 账户核实生产 D1、R2、Worker secrets、域名或 Turnstile Site Key/Secret。
3. **Drizzle 元数据未跟踪现存 migration。** SQL 文件已存在而 `_journal.json` 为空。Wrangler migration 有自己的应用记录，但 Drizzle Kit 后续生成流程需先验证迁移目录状态。
4. **ORM 与运行时代码不一致。** Drizzle schema 已定义，但 Worker 直接写 SQL。继续迭代时应确定 SQL 与 schema 的单一事实来源，并增加 schema/migration 一致性检查。
5. **SPA 客户端元数据限制。** 首页和应用外壳由单一静态 HTML 提供；页面 metadata 主要由客户端设置。若后续要求精确的搜索摘要、分享卡片和可爬取的页面级 metadata，需要为公开页面提供服务端/构建期 metadata 方案。
6. **公开内容面较少。** 当前主要营销页面为首页和创建页，没有教程/FAQ 等内容页面。当前阶段未发现可引用的 GEO 内容体系。

## 4. 生产部署准备情况

**结论：当前不具备直接生产部署条件。**

- 需把示例 D1 ID 和域名替换为实际隔离的 staging/production 资源，确认 R2 bucket 和 Worker 名称绑定正确。
- 需分别配置每个环境的 `SESSION_SECRET`、`TURNSTILE_SECRET` 和构建期 `VITE_TURNSTILE_SITE_KEY`，确认 Turnstile hostname 与正式域名相符。
- 需在独立 staging D1 上应用迁移并做真实域名 smoke test；检查 Cookie 的 Secure 属性、分享链接 host、创建/好友/房主/揭晓闭环和错误路径。
- 已有 `deploy:staging` / `deploy:production` 与 D1 migration 脚本，但脚本存在不等于实际资源/密钥已配置。本次未运行远端迁移或部署。
- 提供的 GitHub Actions run `48468796991` 已通过；其门禁包含 Node 22、npm ci、类型检查、Vitest、ESLint、Vite build、Worker dry-run、本地 D1 migration/integration、Playwright Chromium 和 E2E。它验证构建和本地集成，不验证生产资源或生产 Siteverify。

## 5. SEO / GEO 现状

- `index.html` 只有通用 title 和 theme-color，没有 meta description、canonical、Open Graph/Twitter 卡片、结构化数据、`robots.txt` 或 sitemap。
- Owner、好友和创建成功等页面通过 `usePrivatePage` 在 React 挂载后设置 `noindex,nofollow`。这适用于客户端体验，但没有在最初返回的 SPA HTML/Worker 响应中按路径输出 robots 规则；上线前应确认爬虫初始响应不会把私人路由收录。
- 好友分享使用真实公开 `shareUrl`，Owner URL 不用于 OG/share；这是正确的隐私边界。
- 首页有清楚的产品说明，但没有独立功能页、教程、FAQ 或内容内链集群。尚未提供 `online advent calendar`、`digital advent calendar`、`advent calendar for friends` 等主题的可引用内容、实体/FAQ 数据或 GEO 技术配置。不要编写虚构评价或数据。
- 建议先建立公开/私人路由的 metadata 策略：营销页可索引且有独立 canonical/OG，用户日历和成功页由服务端明确 noindex；再建立真实 FAQ/教程和内链，最后做结构化数据和 AI crawler 检查。

## 6. 安全与隐私检查

- Worker JSON API 默认 `Cache-Control: no-store, private`。
- Owner Cookie 使用 HttpOnly、SameSite=Lax、HTTPS 时 Secure；签名与数据库 token hash 双重校验，publicId 本身不授予管理权。
- Guest Cookie 签名绑定 calendar 和过期时间，D1 验证 guest/calendar 关系；新访客创建有按 calendar/IP hash 的节流。
- 祝福提交使用 D1 条件写入和唯一门约束实施每 Guest 每 Calendar 三份、每门一份的并发限制。
- 公开日历响应只返回门状态；发送者信息在揭晓前隐藏，祝福正文在揭晓授权后才提供。未揭晓读取、错误响应和公开响应有 no-store。
- 创建接口的生产 Turnstile 在缺少 secret/token 或 Siteverify 失败时拒绝；仅 development 且没有 secret 时走本地测试路径。
- API 对非 GET 请求校验 Origin。仍应在生产 smoke test 覆盖跨站请求和各浏览器 Cookie 行为。
- Guest 限额是浏览器身份级别而非实名用户级别；换浏览器、清 Cookie 或使用其他 IP 可创建另一个访客身份。此限制已在 README 说明，不应宣称是真实个人限额。
- 审查未发现 Phase 2.4 将 Owner token 放入 URL、分享链接或 Web Storage 的实现。

## 7. 下一阶段建议

建议把下一阶段定义为 **Phase 2.4.4 — SEO/GEO 与页面元数据基础**，先明确可索引页面与私人页面边界，再实现可部署、可验证的 metadata/sitemap/robots 内容。正式部署资源配置和生产 smoke test 应独立安排，避免把示例环境误当作上线环境。

## 8. 推荐开发顺序

1. 先记录并修复 `_journal.json` 与 migration 文件历史不一致的问题，建立 schema/migration 验证步骤。
2. 明确 SEO 路由策略：营销页公开索引；`/owner/*`、`/party/*` 和 `/create` 成功状态私人 noindex。确保机器人首次拿到的 HTML/响应也有正确指令。
3. 为首页/创建营销页添加准确的页面 title、description、canonical、OG/Twitter metadata；私人路由不输出私人内容摘要。
4. 增加 sitemap、robots 规则、内部链接与真实 FAQ/教程内容；所有事实、评价和产品能力均可验证。
5. 做 GEO 内容质量与实体一致性审查，检查内容是否可摘录，并验证主流 AI crawler 的抓取策略；不虚构引用或客户数据。
6. 另行准备 staging：配置真实资源与 secrets，应用 migration，验证 Turnstile、Cookie、分享、隐私、性能和可访问性后再讨论生产发布。

## 审查操作记录

- 同步前工作区干净；未 stash、reset 或覆盖修改。
- `main` 从 `f1bc212` 使用 `git pull --ff-only origin main` 快进至 Phase 2.4 merge commit。
- 本地 HEAD 与 `origin/main` 均为 `0180988b3a7612cffed0971f96735b5bf816b4cd`；Phase 2.4 merge commit 是 `main` 的祖先。
- GitHub Actions run `48468796991` 的 `quality-gate` job 及所有步骤均为 success。
- 本次未修改业务代码、Worker API、数据库或部署配置；未运行生产部署。
