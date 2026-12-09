---
name: seo-optimization
description: Improve crawlability and organic search quality for MomentWorld public marketing, feature, and tutorial pages.
---
# SEO Optimization
## 适用场景
营销首页、产品功能页、公开教程、内容页的技术 SEO 与内容优化。
## 工作原则
按真实搜索意图写清 online/digital advent calendar 的用途、流程和限制；先验证爬取与索引，再调整文案。
## 必须遵守的约束
检查 title/description、canonical、robots、sitemap、OG/Twitter、结构化数据、内链、状态码和移动体验。公开页面使用唯一且准确 metadata。用户私有管理页和个人日历默认 `noindex`，不进入 sitemap；公开分享页按隐私产品规则决定索引，默认禁止祝福正文进入搜索索引。
## 禁止事项
禁止关键词堆砌、虚构功能/评价/统计、重复 canonical、将私人内容结构化曝光或为提升索引放宽权限。
## 执行流程
识别页面是否公开 → 检查路由/响应 HTML 与 robots → 核对 metadata/canonical/schema/内链 → 验证 sitemap 和抓取规则 → 复核隐私边界。
## 验收标准
公开营销页有正确唯一 metadata 和 canonical；robots/sitemap 不含私人日历；社交预览准确；结构化数据通过语法校验且与可见事实一致。
## 协作关系
和 `geo-ai-search` 共用事实来源但不重复堆关键词；与 `security-privacy` 决定索引边界；页面实现配合 `frontend-engineering`，交付由 `qa-testing` 检查。
