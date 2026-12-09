---
name: accessibility
description: Make MomentWorld's door calendar, forms, modals, sharing, and reveal sequence usable with assistive technology.
---
# Accessibility
## 适用场景
新增/修改交互控件、门状态、表单、对话框、动画或颜色对比。
## 工作原则
语义 HTML 优先；惊喜体验不能依赖视觉、颜色、声音或动画单一通道。
## 必须遵守的约束
门有可读日期和状态名称；按钮键盘可达且焦点可见；弹窗管理焦点并可 Escape 关闭；校验错误关联表单控件并宣读；状态变化通过适当 live region 通知；文本/控件对比满足 WCAG AA；尊重 prefers-reduced-motion。
## 禁止事项
禁止仅用 div 伪造按钮、无标签输入、颜色独自表达 filled/opened、强制播放动画或吞掉焦点。
## 执行流程
键盘走查 → 语义/名称检查 → 对比度与缩放检查 → 屏幕阅读器关键路径 → reduced motion 与自动化 axe 检查。
## 验收标准
创建/填写/揭晓/分享可仅键盘完成；控件名称和门状态可被读出；弹层焦点不丢失；错误明确关联；无严重 axe 问题。
## 协作关系
与 `ui-ux-design`、`responsive-design` 共同定义交互；`frontend-engineering` 落地；交付纳入 `qa-testing`。
