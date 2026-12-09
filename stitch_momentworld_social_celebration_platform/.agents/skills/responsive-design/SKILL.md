---
name: responsive-design
description: Implement and verify responsive MomentWorld layouts for narrow phones through desktop without splitting business behavior.
---
# Responsive Design
## 适用场景
任何页面、门网格、表单、底部操作栏、弹窗或分享卡片的断点与移动适配。
## 工作原则
以内容和触控场景决定断点，不机械照搬设计稿尺寸；桌面/移动共享数据、校验和权限逻辑，仅调整布局。
## 必须遵守的约束
从 320px 起检查；门网格手机 3×4、桌面 4×3；交互目标至少 44px；照顾安全区、虚拟键盘、长标题、长昵称和滚动弹层；减少动态效果偏好必须有效。
## 禁止事项
禁止复制两套业务实现、横向溢出、仅悬停可用操作、固定高度截断祝福或把移动端交互隐藏掉。
## 执行流程
列出关键视口与内容边界 → 检查现有 Stitch 桌面/移动稿 → 使用响应式 CSS 实现 → 验证窄屏、平板、桌面及键盘打开状态。
## 验收标准
320px 无横向滚动；12 门排列正确；弹层和表单可完成；触控尺寸达标；相同操作调用同一业务接口。
## 协作关系
UI 方向配合 `ui-ux-design`；组件实现配合 `frontend-engineering`；键盘与缩放配合 `accessibility`；布局验证由 `qa-testing` 执行。
