# MomentWorld Phase 1 Report

**状态：**核心业务后端与主流程已实现并通过本地 D1 集成验证。未执行生产迁移或部署。

## 已修复

- Guest session 创建接口现在验证并复用有效的 HttpOnly Cookie；签名绑定 guest ID、calendar ID 和 90 天到期时间，且每次操作都会查询 D1 中仍有效的 guest 记录。
- 过期/伪造 Cookie 的状态读取返回 `401 invalid_guest`；用户显式重新初始化时签发新 session。新身份创建使用 D1 原子 upsert 限制为每日每 IP/日历 20 次。
- 房主 Cookie 使用 256-bit 随机令牌；只保存令牌 SHA-256，签名覆盖令牌和一年有效期。每个房主接口均验证签名、时效及对应 calendar 的 token hash，不依赖 publicId 授权。
- Cookie 写接口校验请求 Origin；Cookie 设置 HttpOnly、SameSite=Lax，HTTPS 请求加 Secure。API 响应统一为 `{ data }` 或 `{ error: { code, message } }`，并统一设置 `Cache-Control: no-store, private`。
- 祝福由单条 D1 `INSERT ... SELECT` 在服务端同时验证有效 guest、日历归属、门是否空闲和现有祝福数 `< 3`。Door 唯一约束防重复；竞争失败返回 `409`，失败不会新增 wish 或消耗额度。
- 揭晓时间由 Worker 使用日历时区计算，不使用浏览器时钟或 SQLite UTC 日期。已揭晓祝福可幂等重复读取；公开日历始终不返回祝福正文。
- 创建日历的开始日期可由用户选择；服务端验证真实日期和 IANA 时区，并以日历日期逐日生成 12 个门，支持跨年和夏令时日期边界。

## API

- `POST /api/calendars`：创建日历、12 扇门及房主 Cookie。
- `GET /api/calendars/:publicId`：公开元数据、日期、占用状态及发送者，不含正文。
- `POST /api/calendars/:publicId/guest-session`：复用有效身份或创建新身份。
- `GET /api/calendars/:publicId/guest-status`：当前 guest 已提交数及剩余额度。
- `POST /api/calendars/:publicId/wishes`：验证并发安全提交，返回当前 quota。
- `GET/PATCH /api/calendars/:publicId/owner`：房主详情与标题/主题修改；正文只对已揭晓门返回。
- `GET /api/calendars/:publicId/share`：房主分享信息。
- `POST /api/calendars/:publicId/doors/:doorId/reveal`：房主揭晓指定门。

## Turnstile

创建页面已集成显式 Turnstile widget、token 提交、token 过期清除及错误提示。公开 Site Key 使用 `VITE_TURNSTILE_SITE_KEY`，Worker Secret 使用 `TURNSTILE_SECRET`。生产构建缺少 Site Key 时禁用创建；Worker 在生产缺少 Secret/token、Siteverify 失败或 hostname 不匹配时拒绝请求。开发环境仅在未配置 Secret 时绕过校验。

**生产配置未验证：**当前环境没有项目生产 Turnstile Site Key/Secret，因此没有声称生产验证已经生效；真实生产 Siteverify 成功路径需在配置实际 widget 后验证。

## 数据库迁移

新增 `drizzle/0002_guest_expiry_and_rate_limit.sql`：

- 为 `guests` 添加 `expires_at` 并为旧行回填 90 天到期时间。
- 新建 `guest_session_limits`，以 `(calendar_id, ip_hash)` 主键原子记录 24 小时创建窗口。
- `app/db/schema.ts` 已同步新字段与表。

通过 `npm run db:local` 使用 Wrangler 将 0002 应用到本地 D1；重复执行显示无待应用迁移。未连接或修改远程数据库。

## 身份与隐私说明

Cookie 身份是浏览器级身份，不是已验证的真实用户。更换浏览器、清除 Cookie 或更换 IP 仍可能重新获得 guest 配额；IP/日历每日 20 次的身份创建限制只能抬高绕过成本，不能提供跨设备的用户级限额。当前未引入账号或强制注册。

房主页面 `/owner/:id` 已连接服务端详情、状态网格、揭晓确认、已揭晓内容、标题编辑和分享复制。朋友页面 `/party/:id` 已连接日历、Guest 恢复、门状态、贴纸/匿名提交、额度显示及就地成功/失败反馈，没有 `location.reload()`，不缓存未授权秘密正文。Owner/Party 路由设置 `noindex,nofollow`。

## 修改文件

- `workers/app.ts`
- `workers/date.ts`
- `app/main.tsx`
- `app/style.css`
- `eslint.config.js`
- `app/db/schema.ts`
- `drizzle/0002_guest_expiry_and_rate_limit.sql`
- `tests/worker.test.ts`
- `tests/turnstile.test.ts`
- `tests/database.test.ts`
- `scripts/test-d1-integration.mjs`
- `package.json`、`package-lock.json`
- `.env.example`
- `README.md`
- `PHASE_1_REPORT.md`

## 测试及实际结果

| 检查 | 命令 | 结果 |
|---|---|---|
| TypeScript | `npm run typecheck` | 通过 |
| Vitest | `npm test` | 4 个测试文件、8 项测试通过 |
| ESLint | `npm run lint` | 0 errors；9 条 `no-explicit-any` warnings |
| Wrangler 本地 D1 集成 | `npm run test:integration` | 通过：无效请求、12 门初始化、guest 刷新复用/到期恢复/跨日历拒绝、身份创建限流、房主授权/伪造拒绝、同门并发、三份并发额度、失败不消耗配额、秘密脱敏、提前/到期/重复揭晓 |
| Vite Production Build | `npm run build` | 通过 |
| Worker Bundle | `npm run build:worker` | Wrangler dry-run 通过，绑定可解析 |
| Drizzle 配置 | `npx drizzle-kit check` | 通过 |
| D1 migration | `npm run db:local` | 0002 已本地应用；无远程操作 |

Playwright 配置保留，但本轮未执行浏览器测试：Playwright Chromium 未安装且此前浏览器下载未完成。因此响应式布局和实际浏览器 Turnstile widget 尚未完成自动化浏览器验收。

## 未完成事项

- 浏览器 Playwright E2E 和真实 Turnstile Siteverify 成功路径尚未验证。
- lint 的 9 条 `any` 警告待清理。
- 房主凭证丢失后的恢复、日历/祝福删除和内容审核不在本阶段实现范围。
- Guest Cookie 之外的真实用户级身份/跨设备配额仍未提供。
- staging/production 的 D1 ID、域名与 Turnstile 凭据仍需部署环境配置；未执行部署。

## Phase 2 准入

核心多人创建、访客提交、房主读取/揭晓、权限隔离、时区边界及本地 D1 并发配额已有可运行实现和集成验证，可进入后续阶段。进入前建议先完成 Chromium E2E 和 staging Turnstile 配置验证；本报告不代表已具备生产发布条件。
