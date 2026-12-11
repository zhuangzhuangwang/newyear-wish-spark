---
name: ui-ux-design
description: Design or review WishSpark screens, flows, components, and visual states using the established visual system and Stitch references.
---
# UI/UX Design
## 适用场景
新建/修改首页、建历、12 门日历、祝福卡、每日揭晓、分享和好友参与体验。
## 工作原则
以成熟消费级礼物体验为准；保留 Stitch 中可用的视觉语言，先核对 `momentworld_design_system.md`。把门状态、文案、反馈和动作作为一个完整流程设计。
## 必须遵守的约束
使用既定午夜蓝/深紫、酒红木门、香槟金、暖象牙配色；门必须是独立可交互单元。区分空门、已填未揭晓、今日可揭晓、已揭晓、过去空门；秘密文字只在授权揭晓流程中呈现。提交、复制、加载和失败均需真实反馈。
## 禁止事项
禁止将演示祝福作为真实初始数据；禁止静态设计冒充可用功能；禁止用颜色单独表达状态或制造虚假成功提示。
## 执行流程
检查 Stitch 与当前组件 → 梳理用户目标及状态 → 复用设计 token/组件 → 实现桌面和移动共用状态模型 → 核对键盘、焦点、空/错/成功状态。
## 验收标准
12 门状态语义正确；创建、填祝福、揭晓、分享流程没有死按钮；视觉符合 Magical Midnight；秘密内容不提前显示；可键盘操作且状态反馈明确。
## 协作关系
与 `responsive-design`、`accessibility`、`frontend-engineering` 协作；涉及秘密与身份时必须配合 `security-privacy`，交付由 `qa-testing` 验收。
