# Phase 2.4.4 — Theme Frame & Calendar Layout Integration

## 实施结果

创建页预览现在使用一个共享 stage 坐标系和三个图层：主题场景背景、React 日历内容、装饰框。主题框配置按素材原始画布比例绘制；内容区以归一化坐标定位，门格由 CSS Grid 排列。六套新主题的 `ornament-01.webp` 中央像素不透明，因此装饰框放在内容后层；透明边缘保留，内容不再被框图遮盖。Cozy House 和 Graduation 没有独立框图素材，使用分别设计的 CSS 框饰，不将场景图或门图冒充框架。

## 逐主题素材与适配参数

内容区数值是相对框架完整画布的百分比；Grid 桌面为 4×3、手机为 3×4。六张 `ornament-01.webp` 的 RGBA 外缘带透明像素，但中心 alpha 为 255，属于不透明内腔。

| 主题 / ID | 场景素材（原始尺寸） | 独立框素材（原始尺寸） | 门素材（原始尺寸） | 框比例 | 内容区 x/y/w/h | 内腔与图层 |
|---|---|---|---|---:|---:|---|
| Cozy House / `house` | `cozy-house-roof.jpg` 1376×768 | 无；CSS 木框 | `cozy-house-drawer.jpg` 1024×1024 | 1.34（CSS stage） | 7.5/7.5/85/85% | 无 PNG 内腔；CSS 框在内容后 |
| Graduation / `graduation` | 无主题 scene；使用应用全局背景 | 无；CSS 紫金框 | `graduation-door.jpg` 896×1200 | 1.42（CSS stage） | 8.5/9/83/82% | 无 PNG 内腔；CSS 框在内容后 |
| Midnight Gold Fireworks / `midnight-gold-fireworks` | `scene-01.webp` 1376×768 | `ornament-01.webp` 1200×896 | `available.webp` 896×1200 | 1.339 | 13.5/16/73/70% | 中央不透明；框图置于内容后 |
| Snow Crystal Wishes / `snow-crystal-wishes` | `scene-01.webp` 1376×768 | `ornament-01.webp` 1264×848 | `available.webp` 896×1200 | 1.491 | 13.5/27.5/73/49% | 中央不透明；框图置于内容后 |
| Red Envelope Festival / `red-envelope-festival` | `scene-01.webp` 1376×768 | `ornament-01.webp` 1200×896 | `available.webp` 896×1200 | 1.339 | 13.5/24.5/73/55% | 中央不透明；框图置于内容后 |
| Wish Lantern Garden / `wish-lantern-garden` | `scene-01.webp` 1376×768 | `ornament-01.webp` 1200×896 | `available.webp` 896×1200 | 1.339 | 13/23.5/74/57% | 中央不透明；框图置于内容后 |
| Golden Celebration / `golden-celebration` | `scene-01.webp` 1376×768 | `ornament-01.webp` 1200×896 | `available.webp` 896×1200 | 1.339 | 13/22/74/59% | 中央不透明；框图置于内容后 |
| Cozy Cabin Winter / `cozy-cabin-winter` | `scene-01.webp` 1376×768 | `ornament-01.webp` 1200×896 | `available.webp` 896×1200 | 1.339 | 15/19/70/61% | 中央不透明；框图置于内容后 |

场景、装饰框与门图相互独立：六套新主题的 `scene-01.webp` 是环境背景，不作为框；`ornament-01.webp` 是独立框饰；`available.webp` 是网格门图。所有现有主题的 door image 和 frame assets 均从项目本地 `/assets/` 路径读取。

## 修改文件

- `app/config/calendar-themes.ts`：新增每个主题独立的 frame asset、stage 比例、归一化 contentArea、Grid 列数、间距和卡片比例。House、Graduation 明确配置为 CSS 框饰。
- `app/components/calendar/ThemeCalendarFrame.tsx`：新增三层 stage、12 门 Grid、标题/日期/时区信息与仅开发环境可用的调试边界。
- `app/components/calendar/CalendarLivePreview.tsx`：接入新主题框架组件，保留预览标题和主题切换接口。
- `app/style.css`：添加共用 stage 布局、主题 CSS 框、桌面/手机网格和调试可视化。
- `e2e/theme-frame.spec.ts`：验证八个主题、五种视口、框素材宽高比、内腔范围、Grid 数量/列行、门间无重叠、标题与 Footer 边界和横向溢出；生成截图。

## 截图

桌面 1440×900 与手机 390px 全主题截图位于 `e2e/artifacts/phase-2-4/`：

- `frame-house-1440.png` / `frame-house-390.png`
- `frame-graduation-1440.png` / `frame-graduation-390.png`
- `frame-midnight-gold-fireworks-1440.png` / `frame-midnight-gold-fireworks-390.png`
- `frame-snow-crystal-wishes-1440.png` / `frame-snow-crystal-wishes-390.png`
- `frame-red-envelope-festival-1440.png` / `frame-red-envelope-festival-390.png`
- `frame-wish-lantern-garden-1440.png` / `frame-wish-lantern-garden-390.png`
- `frame-golden-celebration-1440.png` / `frame-golden-celebration-390.png`
- `frame-cozy-cabin-winter-1440.png` / `frame-cozy-cabin-winter-390.png`
- `frame-debug-midnight.png`：开发调试边界示例。

## Frame Debug Mode

运行 `npm run dev` 后打开 `/?frameDebug=1`。青色边界标记 stage 画布，紫色标记 contentArea，黄色标记门网格，红色标记每个门的占用范围；左上角显示主题 ID 和 contentArea 百分比。组件通过 `import.meta.env.DEV` 控制，生产构建不渲染调试层。已在本地 Vite 开发服务器实际核验，包含 12 门和两项配置标注。

## 测试与验证

- `npm run typecheck`：通过（由最终 `npm run build` 执行）。
- `npm test`：通过，9 个测试文件、30 个测试。
- `npm run lint`：0 errors；9 条现存 `no-explicit-any` warnings，位于 `workers/app.ts` 和 `tests/turnstile.test.ts`。
- `npm run build`：通过。
- `npm run build:worker`：通过 Wrangler dry-run，使用本地开发绑定。
- `npm run test:integration`：通过，使用本地 D1，涵盖现有 API 集成检查。
- `npm run test:e2e`：通过，36 项；新增主题框架用例覆盖 1440、1024、768、390、320px，并产出 16 张主题截图。
- `git diff --check`：通过。

## 遗留素材与限制

- Cozy House 与 Graduation 没有独立装饰框素材，因此当前由 CSS 绘制框饰；如需完全匹配原设计，还需对应主题的独立 frame PNG/WebP。
- 当前八套主题均没有单独的手机竖版框素材。移动端保留框图原始比例且不裁掉边缘，在同一内腔中采用 3×4 网格；由于六张新框图本身为横向画布，手机端内容相对桌面更紧凑。后续如需手机上更大的门图，建议提供同主题竖版 ornament frame。
- 本阶段没有修改 API、Worker、D1、Cookie 或创建业务流程。
