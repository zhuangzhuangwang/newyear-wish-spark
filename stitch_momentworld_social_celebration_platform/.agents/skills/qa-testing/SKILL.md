---
name: qa-testing
description: Verify MomentWorld feature behavior, privacy, concurrency, responsive flows, migrations, and deployment readiness.
---
# QA Testing
## 适用场景
每次功能交付、权限/迁移变化、发布前检查或 bug 修复。
## 工作原则
按用户流程和失败状态验收，不能把截图或构建通过当成业务完成；测试结论注明实际执行范围。
## 必须遵守的约束
覆盖创建 12 空门、桌面/手机共同数据、字段校验、重复抢门、访客第 4 次提交、未揭晓正文隔离、今日/未来日期揭晓、cookie 权限、服务端失败反馈。迁移用本地 D1 实跑；有浏览器流程时验证窄屏、键盘和动画减少偏好。推荐渐进加入 ESLint、TypeScript、Vitest、Playwright、axe、Lighthouse 和 API 安全检查。
## 禁止事项
禁止只测 happy path、以 mock 冒充 D1 并发保障、忽略失败测试、未跑测试却报告通过。
## 执行流程
确定变更风险 → 选单元/集成/浏览器层 → 覆盖拒绝与并发路径 → 跑构建/类型检查/迁移 → 记录命令、结果、未覆盖项。
## 验收标准
关键验收项有可重复用例；权限拒绝与错误反馈断言明确；报告测试范围和限制；发布前遗留项有负责人/后续计划。
## 协作关系
按变更调用所有相关领域 Skill；QA 验证它们的验收条件，不取代 UI、安全、后端或部署设计责任。
