---
name: cloudflare-deployment
description: Configure, migrate, validate, and deploy MomentWorld Worker, D1, R2, and Turnstile across isolated environments.
---
# Cloudflare Deployment
## 适用场景
Wrangler、Worker bindings、D1 migrations、R2、secrets、staging/production 或发布回滚。
## 工作原则
以当前 `wrangler.toml` 为准，保持 Workers + D1 + Drizzle + R2 架构；先验证目标环境和资源，再执行变更。
## 必须遵守的约束
local/staging/production 的 D1、R2、域名和 secrets 分离；D1 migration 先本地应用，再 staging 验证，再 production；真实密钥只用 Wrangler secrets；核对 Worker compatibility date、静态资产绑定、缓存和 CORS。占位 database_id/域名不得用于部署。
## 禁止事项
禁止把本地数据当生产数据、在仓库提交秘钥、未经核对将 staging 指向生产资源、部署未验证迁移或把部署命令成功视为业务 smoke pass。
## 执行流程
检查配置/差异 → 验证目标 binding 与 secret → 本地构建和迁移 → staging migration/deploy/smoke → 观察日志与权限 → production 发布并记录回滚方案。
## 验收标准
目标环境明确；配置无占位符；迁移成功且资源隔离；健康/API/静态页面 smoke 通过；隐私接口 no-store；回滚步骤可执行。
## 协作关系
与 `backend-engineering` 对齐迁移和 bindings；`security-privacy` 审 secrets/cache；部署前后由 `qa-testing` 验收。
