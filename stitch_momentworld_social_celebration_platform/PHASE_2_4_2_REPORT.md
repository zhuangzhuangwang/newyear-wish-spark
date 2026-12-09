# MomentWorld Phase 2.4.2 — Calendar Creation Experience

## 完成情况

创建页已改为 Magical Midnight 风格的响应式创建体验。桌面端采用表单和实时预览左右分栏；平板和手机纵向排列。主题选择、名称和日期变化会立即反映在 12 扇门预览中。预览只由客户端数据组成，不请求 Worker、不创建 Guest Session 或数据库记录，也不包含祝福正文。

## 修改文件

- `app/pages/CreateCalendarPage.tsx`：受控创建表单、校验与状态反馈、四主题单选卡片、Turnstile 加载失败/令牌失效后的重试流程；创建仍调用原有 Worker API 并跳转 Owner 页面。
- `app/components/calendar/CalendarLivePreview.tsx`：纯客户端 12 Doors 预览组件。
- `app/config/calendar-themes.ts`：四种后端支持主题的统一配置与 Theme ID 类型。
- `app/lib/calendar-preview.ts`：date-only 日期解析、UTC 日期递增/显示、IANA 时区校验和时区当地日期工具。
- `app/style.css`：表单、主题卡片、实时预览、响应式门网格、键盘焦点与 reduced-motion 样式。
- `tests/calendar-preview.test.ts`：日期、跨年、时区和主题配置单元测试。
- `e2e/create-calendar.spec.ts`：新增创建页面 E2E 与实际页面截图生成。
- `e2e/momentworld.spec.ts`：将既有创建辅助流程从原生 Select 改为新主题 Radio 控件，保留 Phase 2.3 业务回归覆盖。
- `e2e/artifacts/phase-2-4/create-desktop-1440.png`
- `e2e/artifacts/phase-2-4/create-tablet-768.png`
- `e2e/artifacts/phase-2-4/create-mobile-390.png`
- `e2e/artifacts/phase-2-4/create-mobile-320.png`
- `e2e/artifacts/phase-2-4/theme-selection.png`
- `e2e/artifacts/phase-2-4/live-preview.png`
- `e2e/artifacts/phase-2-4/validation-error.png`

## 主题与预览

`CALENDAR_THEMES` 统一维护 `ny`、`house`、`valentine`、`graduation` 四种主题的名称、介绍、背景、门色、装饰色和装饰类型。提交前会校验 Theme ID，未添加 Worker 未支持的主题。

预览组件接收日历名、主题、首日和时区，渲染恰好 12 扇门及日期。门网格桌面端为 4×3，窄屏为 3×4。祝福数据和 API 不在组件内。

日期以 `YYYY-MM-DD` date-only 字符串处理；先严格验证日期，再使用 UTC 字段累加自然日，并以 UTC 格式化标签。因此浏览器处于 UTC-8、UTC 或 UTC+8 时，同一日历日期不会偏移；跨年日期连续。时区用 `Intl.DateTimeFormat` 能否构造 formatter 校验，而不是只接受浏览器返回的字符串。

首日最小值仍是客户端当前日历时区的今天。Worker 的日期规则本阶段未变，仍只执行既有格式/有效性验证；是否也拒绝过去日期留作产品规则待确认项。

## API、隐私与 Turnstile

创建请求仍为 `POST /api/calendars`，字段保持 `ownerName`、`title`、`themeId`、`timezone`、`startDate`、`turnstileToken`。Worker、D1 Schema、迁移、Cookie 和身份逻辑均未修改。失败时保留表单内容；并发提交会被客户端锁阻止；创建成功后仍进入现有 Owner 页面。

未配置生产 Site Key 时，生产创建按钮不可用。页面说明中明确标示本地开发使用 Worker 的 development Turnstile 测试路径。Playwright 使用独立本地 Wrangler Worker/D1 与 `APP_ENV=development`，未调用 Cloudflare 生产 Siteverify，也未将生产验证描述为已验证。E2E 的拒绝响应测试只验证失败提示、内容保留及重试仍被拒绝；现有 Worker 单元测试以 Siteverify 的 `timeout-or-duplicate` 响应验证服务端 fail-closed；真实创建另由本地 Worker/D1 流程验证。生产 Turnstile Siteverify 尚未在本阶段执行。

## 实际验证结果

- `npm run typecheck`：通过。
- `npm test`：通过，8 个测试文件、21 项测试。
- `npm run lint`：通过，无错误；保留 9 条既有 `no-explicit-any` 警告，位于 `tests/turnstile.test.ts` 和未修改的 `workers/app.ts`。
- `npm run build`：通过。
- `npm run build:worker`：通过，Wrangler deploy dry-run 成功。
- `npm run test:integration`：通过，使用 Wrangler `--local` D1；包含创建校验、12 门初始化、访客身份、房主授权、并发额度/抢门、秘密内容揭晓前隔离及揭晓流程。
- `npm run test:e2e`：通过，26 项测试。13 项新创建体验测试与 13 项现有首页、好友、房主和 Phase 2.3 揭晓回归均通过。创建成功由本地 Worker/D1 返回真实结果，并核对 12 门、Owner HttpOnly Cookie 和 Owner API 权限。
- 页面宽度：1440、768、390、320px；E2E 检查无横向溢出，并生成本报告列出的截图。已目视检查桌面、平板和两种手机截图。

## 遗留事项

- 生产 Turnstile Siteverify 未调用或验证；生产部署配置与真实 Site Key/Secret 仍需在对应环境单独验证。
- Worker 当前接受格式有效的过去日期；本阶段遵守要求，没有改变其业务规则。
- ESLint 的 9 条 `any` 警告来自既有测试和 Worker 代码，未在本次 UI 阶段扩大修改范围。

本阶段未修改 Worker API、数据库结构或迁移；未推送、建 PR、合并或部署生产；未开始 Phase 2.4.3。
