# MomentWorld Phase 2.3 — Magical Reveal Experience

## 完成情况

在 `phase-2.3-secret-reveal` 实现房主首次揭晓动画，并保留已有 Worker、D1、API、门网格、访客提交流程和身份权限。Phase 2.2.1 已先合并至 `main`：PR #1 合并提交为 `f95b5394544c81d02310b257a45b7d3ae468237e`；本阶段没有修改 `main`、生产数据库或执行部署。

## 动画流程与状态机

新增 `app/lib/reveal-state.ts`，以 reducer 明确管理 `idle → requesting → door-shaking → door-opening → golden-glow → envelope-exiting → wax-seal-opening → card-unfolding → sender-revealing → message-revealing → completed`，并处理 `error` 和 `skipped`。阶段计时合计 1,800ms：180、420、200、300、200、250、100、150ms。`Skip animation` 与系统减少动态效果都会直接显示完整卡片。

门扇使用 CSS perspective 和左侧铰链旋转；金光、信封、蜡封、羊皮纸卡片各自作为独立图层。卡片仅在展开阶段进入布局，信封在飞出后停在门侧，减少空白并保持分离感。动画只作用于当前揭晓门的模态框；其他 11 扇门不动。样式仅使用 CSS transform、opacity、clip-path 和 grid 轨道过渡，没有新增动画依赖、图片素材或 3D 场景。

## 服务端交互与隐私

- 首次揭晓仍通过现有 `POST /api/calendars/:publicId/doors/:doorId/reveal`。只有房主授权、日期验证和 D1 写入成功并返回真实祝福后，界面才进入动画。
- 失败时不播放动画、不改变前端已揭晓状态，错误在确认对话框内显示并允许重试。
- 已揭晓的房主重读使用现有 `GET /api/calendars/:publicId/doors/:doorId/revealed-wish`，不会再次 POST 揭晓。
- 好友只读取已公开的揭晓内容；没有修改 API 契约、数据库迁移、Cookie、Guest Session、额度限制或权限规则。
- 未揭晓祝福仍不进入公开响应；揭晓正文只在获准的服务端响应后进入 DOM。卡片在文字呈现前对辅助技术隐藏，并通过 `aria-live` 播报最终祝福。

## 修改文件

- `app/lib/reveal-state.ts` — 揭晓状态 reducer 与阶段时长。
- `app/components/owner/WishRevealModal.tsx` — 3D 门、独立信封与蜡封、展开卡片、Skip/reduced-motion 和错误反馈。
- `app/pages/OwnerCalendarPage.tsx` — 服务端先行揭晓、重复提交保护、首次动画与已揭晓重读路径。
- `app/style.css` — 动画分层、响应式布局及 CSS 动效。
- `tests/reveal-state.test.ts` — 状态顺序、失败/重试、跳过、终态及 1.8 秒时长测试。
- `e2e/momentworld.spec.ts` — Worker-backed 的揭晓、失败重试、跳过、重读、好友读取、移动端和减弱动态效果 E2E。
- `e2e/artifacts/phase-2-3/` — 桌面动画关键帧和 390px 手机最终状态截图。
- `DESIGN.md`、`.uizze/design.json` — 当前 MomentWorld 视觉系统记录（由项目现有样式和组件提取）。

## 自动化验证

| 检查 | 实际结果 |
| --- | --- |
| `npm run typecheck` | 通过 |
| `npm test` | 7 个测试文件，16 项通过 |
| `npm run lint` | 通过；已有 9 个 `any` 警告，均在既有 `workers/app.ts` 和 `tests/turnstile.test.ts` |
| `npm run build` | 通过 |
| `npm run build:worker` | Wrangler dry-run 通过，未部署 |
| `npm run test:integration` | 本地 D1 集成通过，覆盖权限、隐私、揭晓和并发规则 |
| `npm run test:e2e` | 12 项通过；测试使用本地 Wrangler Worker 和本地 D1 |

新增 E2E 验证 D1 揭晓成功后才动画、整段 1,800ms 阶段顺序、跳过不增加 API 请求、服务端失败不播放且可重试、已揭晓重读不重复揭晓、好友读取及 390px 移动端/减少动态效果行为。未使用生产凭据或生产数据库。

## 截图

所有动画关键帧均为 1440×900；手机最终卡片为 390×844。

- 门关闭：[00 calendar](e2e/artifacts/phase-2-3/00-calendar-door-closed-desktop-1440.png)、[01 door](e2e/artifacts/phase-2-3/01-door-closed-desktop-1440.png)
- 开门与金光：[02 door open](e2e/artifacts/phase-2-3/02-door-open-desktop-1440.png)、[03 golden light](e2e/artifacts/phase-2-3/03-golden-light-desktop-1440.png)
- 信封与蜡封：[04 envelope](e2e/artifacts/phase-2-3/04-envelope-flight-desktop-1440.png)、[05 wax seal](e2e/artifacts/phase-2-3/05-wax-seal-open-desktop-1440.png)
- 卡片与文字：[06 card](e2e/artifacts/phase-2-3/06-card-unfold-desktop-1440.png)、[07 sender](e2e/artifacts/phase-2-3/07-sender-reveal-desktop-1440.png)、[08 message](e2e/artifacts/phase-2-3/08-message-reveal-desktop-1440.png)、[09 final desktop](e2e/artifacts/phase-2-3/09-full-wish-desktop-1440.png)
- 手机：[09 final mobile](e2e/artifacts/phase-2-3/09-full-wish-mobile-390.png)

独立 UI finish review 对“揭晓前卡片留白过大”和“信封压在门上”给出 `fix`。修正后，同一审查者将两项都评为 resolved；Magical Midnight 视觉、授权后再播放、移动端卡片可读均通过检查。UI 检测器发现的 Inter、既有进度条宽度过渡和 CSS 信封三角 flap 均为既有设计或有意的几何形状；未二次运行检测器。

## 遗留事项

- ESLint 仍提示 9 处既有 `any` 警告；没有错误。
- 未新增后端 API、数据库迁移、素材文件或生产配置。
- 未实现 Phase 2.4，未部署生产。

## Git

- 分支：`phase-2.3-secret-reveal`
- 分支链接：[GitHub phase-2.3-secret-reveal](https://github.com/zhuangzhuangwang/newyear-wish-spark/tree/phase-2.3-secret-reveal)
- 功能提交：`f5d4e0350a9f3b2354874c22b3ae52562a9ed0cd`（`feat: add magical secret reveal experience`）。
- GitHub Actions：[run 7 完整通过](https://github.com/zhuangzhuangwang/newyear-wish-spark/actions/runs/48282013865)，对应功能提交 `f5d4e0350a9f3b2354874c22b3ae52562a9ed0cd`。报告的后续文档提交也会触发仓库 CI。
