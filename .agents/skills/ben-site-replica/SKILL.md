---
name: ben-site-replica
description: 在 Ben 项目中从参考网址复刻网站，或诊断已有复刻与原站在滚动、响应式布局和交互上的差异，并交付对照证据。已知模板 ID 的新建任务用 ben-site-template。
---

读 [网站复刻 SOP](../../../网站复刻工作台/网站复刻SOP.md)。先判断用户要复用已知模板、参考新站，还是修正一段已有交互。复用已知模板时转到 [ben-site-template](../ben-site-template/SKILL.md)。

参考新站时读 [clone-website](../clone-website/SKILL.md) 和它的检查指南。根据用户明确的范围取样，保留其素材替换要求。对于“首屏像，滚动不像”，先从第一处行为分歧开始，对齐前后两个章节、进入位置、输入方式和回滚状态，再决定需要怎样改代码。

把观察分成滚动进度、入场阈值、时间循环和用户输入四类。原站存在交互动画时，按需读 [better-motion](../better-motion/SKILL.md)；检查中断、焦点、触屏和减弱动态时读 [make-interfaces-feel-better](../make-interfaces-feel-better/SKILL.md)。有可测的原站参数时记录实值、单位和观察条件。某次采样暂停或字体回退时保留该事实。

在 Ben 的独立版本里实现。比较同视窗、同章节位置的截图，再走一次真实输入和主操作。交付实际结果、差异与证据位置。用户要沉淀好案例时，用模板技能登记可重建的快照并独立试建。

品牌默认遵循 [Ben 项目规则](../../../AGENTS.md) 的「SPT Studio 网站复刻」。从旧模板创建时也须替换页面、图片及下载内容，按该规则逐页验收。
