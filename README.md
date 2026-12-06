# SPT Studio · 网站复刻技能与模板

**[手机打开最新官网](https://busyddbb.github.io/spt-studio-preview/)**。固定入口目前指向「暗场片墙 · 字里放片的 AI 影像官网」。

## 独立模块 · 光盘影像库

[![打开光盘影像库，浏览 SPT Studio 的八部影片](previews/film-library-cover.webp)](https://busyddbb.github.io/spt-studio-preview/film-library/)

八部已发布影片装进可翻转、开盖的 3D 光盘盒。可切换斜列、波浪、书架和弧形四种陈列。

**[打开光盘影像库](https://busyddbb.github.io/spt-studio-preview/film-library/)** · [看手机操作演示](https://busyddbb.github.io/spt-studio-preview/previews/spt-jewel-film-library-v01.mp4) · [查看可编辑快照](网站复刻工作台/模板库/spt-jewel-film-library-v01)

## 当前推荐模板

<!-- curated:start -->
| 模板 | 在线预览 | 可编辑快照 |
| --- | --- | --- |
| 暗场片墙 · 字里放片的 AI 影像官网 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/spt-dark-film-wall-v01/) | [spt-dark-film-wall-v01](网站复刻工作台/模板库/spt-dark-film-wall-v01) |
| 逐帧放映 · 蓝底大字 | [查看](https://busyddbb.github.io/spt-studio-preview/v05/) | [spt-editorial-v05](网站复刻工作台/模板库/spt-editorial-v05) |
| 光盘影像库 | [查看](https://busyddbb.github.io/spt-studio-preview/film-library/) | [spt-jewel-film-library-v01](网站复刻工作台/模板库/spt-jewel-film-library-v01) |
| 片单放映 · 点片换场的 AI 影像官网 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/spt-film-list-v01/) | [spt-film-list-v01](网站复刻工作台/模板库/spt-film-list-v01) |
| 开灯试色 · 美业上妆对比网页 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/beauty-tryon-v01/) | [beauty-tryon-v01](网站复刻工作台/模板库/beauty-tryon-v01) |
<!-- curated:end -->

[完整模板库](网站复刻工作台/模板库) · [推荐目录](推荐模板.json)

旧模板保留光盘影像库和逐帧放映，新模板一律照[模板格式](.agents/skills/ben-site-template/模板格式.md)做。首页的手机收藏地址保持固定。

## 本地使用

下载或克隆完整仓库，在该目录打开 Codex 或 Claude。`$spt-site-replica` 管从参考站 1:1 复刻到「像不像」过关；`$ben-site-template` 管把网站做成能换图、换字、换内容、换搭配的模板，列库、新建项目、模板检查和入库。`$design-patterns` 给版面已对、细节普通的页面补字、色、质感和动效，也管海报和封面。已有 Node.js 时也可直接执行以下命令。

```sh
node .agents/skills/ben-site-template/scripts/catalog.mjs list
node .agents/skills/ben-site-template/scripts/catalog.mjs create spt-format-sample-v01 my-site
node .agents/skills/ben-site-template/scripts/模板检查.mjs my-site
```

打开 `my-site/site/index.html` 查看，改 `my-site/site/内容.js` 换字、换图、换搭配。新模板的格式见[模板格式](.agents/skills/ben-site-template/模板格式.md)；旧模板的入口和用法在各自 template.json 的 usage 里。维护新版本时，先用 catalog.mjs add 登记新配方并独立试建，再用 `node scripts/prepare-preview.mjs <模板ID> <风格ID>` 生成版本预览并切换根入口。将审核过的更改提交到 main，同步至 Pages 发布分支 gh-pages，确认根入口和详情页上线。

[复刻 SOP](网站复刻工作台/网站复刻SOP.md) · [项目技能](.agents/skills) · [第三方许可](licenses)

第三方代码和技能的许可文本在 [licenses](licenses) 和对应模板的 vendor 目录；参考站和素材出处只记在本机，不进本仓库。
