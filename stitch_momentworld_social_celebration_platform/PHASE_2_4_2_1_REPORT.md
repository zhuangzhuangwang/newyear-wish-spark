# MomentWorld Phase 2.4.2.1 — Creation Form Fixes

## 修改内容

- `app/pages/CreateCalendarPage.tsx`：本地研发提示改为仅在 Vite development 环境渲染。Turnstile Site Key 缺失的非开发构建仍禁用创建，并显示普通用户可理解的暂不可用文案；未修改客户端 token 门禁或 Worker 校验。
- `app/lib/calendar-preview.ts`：新增 `automaticStartDate`，根据有效 IANA 时区取得当地日期；时区切换时可保留更晚日期，避免自动日期倒退。
- `tests/calendar-preview.test.ts`：补充 UTC 日期边界、自动日期不倒退、无效时区与夏令时期间 12 天连续性测试。

## 默认日期与时区行为

初始化默认日期使用浏览器当前有效时区的当地日期。时区输入切换到有效 IANA 时区时，如果日期仍由系统自动设置，则刷新默认日期；日期采用 `YYYY-MM-DD` date-only 字符串。用户操作过日期选择后会标记为手动日期，之后切换时区不会覆盖该日期。无效时区显示字段错误，且不会尝试基于无效时区计算日期。

日期 helper 使用 `Intl.DateTimeFormat(...).formatToParts()` 取指定时区日期，12 扇门继续使用 UTC date-only 算术递增。用户日期切换不可能把系统自动日期向前回退；目标时区当地日期落后时，沿用此前自动日期。

## 前后端日期规则

前端保持“所选日历时区的今天或未来”限制。检查 Worker `/api/calendars` 后确认，Worker 当前仅校验日期格式和真实日期有效性，不拒绝过去日期。本阶段按要求未修改 Worker 规则、API 契约、D1 Schema 或迁移；前后端范围差异保留为既有设计，未扩大或缩小产品端可选日期范围。

## 测试结果

- `npm run typecheck`：通过。
- `npm test`：通过，8 个测试文件、24 项测试。
- `npm run lint`：通过，无错误；9 条既有 `any` 警告仍存在于 `tests/turnstile.test.ts` 和 `workers/app.ts`。
- `npm run build`：通过。生产 bundle 搜索确认不包含本地 Turnstile 研发提示。
- `npm run build:worker`：Wrangler deploy dry-run 通过。
- `npm run test:integration`：真实 Wrangler 本地 D1 集成通过；未访问远端数据库。

## 遗留事项

本阶段未修改 Worker 日期业务规则。生产 Turnstile 缺少 Site Key 时的拒绝路径由生产构建逻辑保持；没有对生产 Siteverify 发起请求。无数据库迁移。

## Git

- Commit：`88c3918aec61df7e5f24318ec9c694d572867870` (`fix(phase-2.4.2.1): hide dev notice and fix timezone default date`)
