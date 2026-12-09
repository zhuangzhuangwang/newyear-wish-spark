---
name: performance-optimization
description: Optimize MomentWorld's mobile experience, Core Web Vitals, assets, animations, and safe Cloudflare caching.
---
# Performance Optimization
## 适用场景
首屏变慢、门网格/揭晓卡卡顿、图片下载过大、Worker/API 延时或 Core Web Vitals 改善。
## 工作原则
先测量关键页面和真实设备，再针对瓶颈优化；优先保障创建、门浏览、提交和揭晓体验。
## 必须遵守的约束
检查 LCP/INP/CLS、首屏字体/图片、响应式图像、动画合成层、移动端 CPU、电量与网络。媒体使用合适尺寸/格式和懒加载；揭晓动画避免布局抖动并支持 reduced motion。仅缓存公开、无个性化数据，私密 API no-store。
## 禁止事项
禁止未经测量引入大型动画库、无限粒子、关键路径第三方脚本、把私密响应缓存到 CDN 或以牺牲可读性/无障碍换指标。
## 执行流程
建立基线 → 定位资源/脚本/API瓶颈 → 采取最小改动 → 对比同设备/视口指标 → 复核视觉与隐私缓存策略。
## 验收标准
指标报告含视口和方法；无新增明显 CLS；手机门交互流畅；减少动态效果有效；缓存规则不含敏感响应。
## 协作关系
配合 `frontend-engineering` 与 `cloudflare-deployment`；动画保持 `ui-ux-design` 意图；测量与回归由 `qa-testing` 完成。
