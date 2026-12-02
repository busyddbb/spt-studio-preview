---
name: ben-site-template
description: 在 Ben 项目内按 ID 列出、调用或登记可编辑的网站模板，含 SPT v05 杂志式滚动官网。适用于用已有网站起新项目，或把验收过的好网站纳入复用库。
---

模板清单位于 [Ben 模板库](../../../网站复刻工作台/模板库)，每个 ID 对应独立的 template.json 与 payload。用本技能的 [catalog.mjs](scripts/catalog.mjs) 操作；在 Ben 根目录运行下列命令。脚本使用 Node.js 标准库。

```powershell
$tool = '.agents/skills/ben-site-template/scripts/catalog.mjs'
node $tool list
node $tool create spt-editorial-v05 '新官网_v01'
```

按名称或用途选模板时，先列库，再读相应清单的 usage、limits、entry。建立新项目后只改新项目。SPT 模板的品牌入口是 `制作/品牌.json`，构建命令是 `node '新官网_v01/制作/生成网站.mjs'`。作品、页面模块和品牌色的编辑位置见 [SOP 的模板调用章节](../../../网站复刻工作台/网站复刻SOP.md)。用户只要查询模板时，列出候选即可。

登记新模板时，按 [v05 入库配方](../../../网站复刻工作台/配方/spt-editorial-v05.json) 写一份新 JSON。from 从 Ben 根目录计，to 从将来生成的项目根目录计。include 枚举可复用的网站与必要的源码、测试及许可，directories 声明运行时需要的空目录。给修订版新 ID，保留旧版本。执行 `node $tool add '网站复刻工作台/配方/新配方.json'`，再通过 create 在新的目录试建。清单文件哈希只能证明复制一致，另需实际打开页面并测试所承诺的交互；记录实测条件和限制。

品牌默认遵循 [Ben 项目规则](../../../AGENTS.md) 的「SPT Studio 网站复刻」。从旧模板创建时也须替换页面、图片及下载内容，按该规则逐页验收。

## Ben 模板库发布

在 Ben 项目中，用户已指定 busyddbb 的 spt-studio-preview 为模板发布库。每完成并验收一套新模板，主动把该版本快照、清单及必要源码同步到 busyddbb/spt-studio-preview，生成独立在线预览。按风格维护推荐目录，只展示每种风格当前验收通过的推荐版；同风格旧版本保留在历史库。将固定 Pages 根链接切到最新推荐版。发布后打开公网根链接，用手机视窗核对品牌首页、触摸入口和详情页；确认可用后给用户固定网址。草稿或未通过验收的版本继续本地迭代。

## 公开目录与推荐版

公开模板用视觉风格和用途命名，例如「黑底动态影像作品集」。首页标题、模板卡、预览路径、页面元数据、社交分享、页脚、图片与下载文件均使用风格名或 SPT Studio 品牌。检查参考作者姓名、账号、署名、联系方式、原品牌与推广链接。制作记录保留可追溯来源，依许可证保留必要声明；若要求可见署名与本项目要求冲突，选用可替换素材。

有关键滚动效果的模板须附带原参考与复刻的轨迹对照，按 [SPT 复刻技能](../spt-site-replica/SKILL.md) 验收后再推荐。
