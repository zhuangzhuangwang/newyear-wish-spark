---
name: internationalization
description: Prepare MomentWorld UI, dates, calendars, and content for localization while preserving timezone-correct reveal behavior.
---
# Internationalization
## 适用场景
新增用户可见文案、日期/时间、货币、节日主题或多语言支持。
## 工作原则
将语言与时区分开：语言控制文案格式，日历时区由创建者设置并由服务端揭晓校验。
## 必须遵守的约束
用户可见文本可抽取为消息资源；日期通过 Intl 并指定日历 timezone 格式化；考虑长文本、复数、姓名/匿名和 RTL 扩展；用户输入长度定义明确且前后端一致；初期默认语言需显式记录。
## 禁止事项
禁止拼接难翻译句子、依赖浏览器本地时钟授权揭晓、硬编码月份缩写格式、把翻译当作产品事实改写。
## 执行流程
盘点硬编码文案 → 定消息 key/占位参数 → 校验时区来源 → 走查长文和窄屏 → 核对 API 与 UI 字段限制。
## 验收标准
日期显示符合日历时区；文案可集中翻译；长字符串不破坏布局；昵称/祝福边界一致；翻译不会改变权限规则。
## 协作关系
与 `frontend-engineering`、`responsive-design` 协作；业务时区规则对齐 `backend-engineering`；内容 SEO/GEO 与对应 Skill 对齐。
