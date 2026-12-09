---
name: backend-engineering
description: Build and change MomentWorld Cloudflare Worker APIs, D1 data access, Drizzle schema, and migrations.
---
# Backend Engineering
## 适用场景
任何 Worker API、日历/门/祝福数据、访客会话、揭晓规则、迁移及 R2 操作。
## 工作原则
保留 Cloudflare Workers + D1 + Drizzle；先核对现有 schema、SQL 和 Wrangler binding。客户端输入均不可信，业务结果由服务端产生。
## 必须遵守的约束
验证字段、范围、时区和状态；权限在 API 检查；门抢占与访客 3 份限额须可并发安全地原子执行；门唯一祝福有数据库唯一约束；日期按房主时区服务端判断；所有 schema 变更提供向前迁移及回滚/恢复说明。
## 禁止事项
禁止将 D1 换成未授权存储、依赖前端禁用按钮做限额、返回全部秘密再隐藏、用 publicId 当房主凭证、将支付或演示数据当真实状态。
## 执行流程
审查路由与绑定 → 定义请求/响应及错误 → 设计约束/迁移 → 实现鉴权与原子写入 → 加权限/并发测试 → 本地 D1 验证迁移。
## 验收标准
未授权和越权请求失败；公开响应无未揭晓正文；并发同门只成功一次；访客最多三份；迁移可在本地 D1 应用；日志不记录祝福正文或凭证。
## 协作关系
涉及身份/正文必须与 `security-privacy` 配合；接口消费者对齐 `frontend-engineering`；迁移部署配合 `cloudflare-deployment`；测试交由 `qa-testing`。
