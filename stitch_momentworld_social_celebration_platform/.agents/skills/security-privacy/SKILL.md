---
name: security-privacy
description: Threat-model MomentWorld identity, owner controls, guest submissions, secret wishes, and Cloudflare data exposure.
---
# Security & Privacy
## 适用场景
任何身份、会话、日历权限、祝福读写、分享、日志、缓存、上传或数据保留变更。
## 工作原则
把访客和公开链接视为不可信；按最小权限设计；秘密祝福在房主获准揭晓前属于敏感数据。
## 必须遵守的约束
房主凭证高熵、服务端验证、HttpOnly/Secure/SameSite cookie；访客身份由服务端签发。服务端校验房主归属、门所属日历、揭晓日期、三门限制。公开响应不得含未揭晓正文；对 cookie 写操作防 CSRF；秘密正文不进日志、分析、OG、缓存或错误信息。Turnstile 只能作为反滥用辅助，不能替代授权。
## 禁止事项
禁止凭 publicId 授予房主权力、把秘密放 HTML 初始状态/客户端缓存、信任客户端身份或时钟、日志打印 token/正文、将公开缓存用于用户特定响应。
## 执行流程
列资产与威胁 → 检查身份和授权边界 → 检查读写/并发/泄漏面 → 添加拒绝路径及数据隔离测试 → 复查 Cookie/CORS/缓存/日志。
## 验收标准
访客不能读他人或未揭晓正文；房主不能打开未到日期的门；伪造身份失败；并发限额成立；敏感响应 no-store；日志和分享素材无秘密。
## 协作关系
与 `backend-engineering` 共同审 API/数据库；`frontend-engineering` 只实现服务端授权后的呈现；公开抓取边界和 `seo-optimization` 协作，最终由 `qa-testing` 验证。
