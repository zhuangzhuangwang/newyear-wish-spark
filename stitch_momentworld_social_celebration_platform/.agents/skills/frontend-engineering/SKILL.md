---
name: frontend-engineering
description: Implement MomentWorld client features in the existing React, React Router, Vite, and TypeScript application.
---
# Frontend Engineering
## 适用场景
修改 `app/` 中页面、路由、状态、API 调用、组件和样式。
## 工作原则
延续现有栈和文件结构；先读 Stitch 参考和当前实现。客户端负责呈现和输入体验，不能成为业务权限或持久化权威。
## 必须遵守的约束
用 TypeScript 明确 API 数据形状、加载/空/失败状态；所有创建、提交、揭晓经 Worker API；移动和桌面共享领域状态；提示成功必须基于服务端响应；秘密正文只在授权响应后放入内存。
## 禁止事项
禁止 localStorage 保存日历/祝福/身份；禁止客户端决定是否可揭晓、门归属或三门限制；禁止占位定时器伪装网络成功、静默吞错和未经确认地引入新框架。
## 执行流程
追踪现有路由和组件 → 定义 API 契约 → 实现可访问交互及状态 → 处理错误/重试 → 核对小屏与减少动态效果 → 运行类型检查和相关测试。
## 验收标准
无编译错误；网络失败有明确反馈；成功状态来自 API；无本地权威业务数据；关键流程桌面/移动可操作。
## 协作关系
UI 任务配合 `ui-ux-design`，断点配合 `responsive-design`，API 配合 `backend-engineering`；隐私检查 `security-privacy`，交付调用 `qa-testing`。
