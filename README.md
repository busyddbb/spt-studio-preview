# SPT Studio · 网站复刻技能与模板

**[手机打开最新官网](https://busyddbb.github.io/spt-studio-preview/)**。根地址指向最新发布的模板版本，适合收藏。

## SPT Studio 官网

浏览工作室的精选影片、制作服务与项目合作入口。[打开官网首页](https://busyddbb.github.io/spt-studio-preview/) · [逐格放映作品库](https://busyddbb.github.io/spt-studio-preview/templates/spt-frame-screen-v01/)

## 独立模块 · 光盘影像库

[![打开光盘影像库，浏览 SPT Studio 的八部影片](previews/film-library-cover.webp)](https://busyddbb.github.io/spt-studio-preview/film-library/)

八部已发布影片装进可翻转、开盖的 3D 光盘盒。可切换斜列、波浪、书架和弧形四种陈列。

**[打开光盘影像库](https://busyddbb.github.io/spt-studio-preview/film-library/)** · [看手机操作演示](https://busyddbb.github.io/spt-studio-preview/previews/spt-jewel-film-library-v01.mp4) · [查看可编辑快照](网站复刻工作台/模板库/spt-jewel-film-library-v01)

## 当前推荐模板

<!-- curated:start -->
| 模板 | 在线预览 | 可编辑快照 |
| --- | --- | --- |
| 影像工作室 · 大字刊头官网 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/spt-studio-masthead-v01/) | [spt-studio-masthead-v01](网站复刻工作台/模板库/spt-studio-masthead-v01) |
| 宽银幕剪辑作品集 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/spt-cinema-cut-v07/) | [spt-cinema-cut-v07](网站复刻工作台/模板库/spt-cinema-cut-v07) |
| SPT Studio 杂志式滚动官网 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/spt-editorial-v06/) | [spt-editorial-v06](网站复刻工作台/模板库/spt-editorial-v06) |
| 光影手记 · 余光 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/spt-afterlight-v01/) | [spt-afterlight-v01](网站复刻工作台/模板库/spt-afterlight-v01) |
| 逐格放映 | [查看](https://busyddbb.github.io/spt-studio-preview/templates/spt-frame-screen-v01/) | [spt-frame-screen-v01](网站复刻工作台/模板库/spt-frame-screen-v01) |
<!-- curated:end -->

[完整模板库（含历史快照）](网站复刻工作台/模板库) · [推荐目录](推荐模板.json)

每个风格只列当前通过验收的推荐版。后续新版本发布后接替同风格的旧链接；首页的手机收藏地址保持固定。

## 本地使用

下载或克隆完整仓库，在该目录打开 Codex。`$spt-site-replica` 统一调用布局采样、滚动动效、交互验收和模板归档工具；`$ben-site-template` 用来保存模板、列库或新建独立项目。`$design-patterns` 给版面已对、细节普通的页面补字、色、质感和动效，也管海报和封面。已有 Node.js 时也可直接执行以下命令。

```sh
node .agents/skills/ben-site-template/scripts/catalog.mjs list
node .agents/skills/ben-site-template/scripts/catalog.mjs create spt-cinema-cut-v07 my-site
node my-site/制作.mjs
```

打开 `my-site/site/index.html` 查看。每个模板的入口、使用方法和 SHA-256 清单都在相应的 template.json 中。维护新版本时，先用 catalog.mjs add 登记新配方并独立试建，再用 `node scripts/prepare-preview.mjs <模板ID> <风格ID>` 生成版本预览并切换根入口。将审核过的更改提交到 main，同步至 Pages 发布分支 gh-pages，确认根入口和详情页上线。

[复刻 SOP](网站复刻工作台/网站复刻SOP.md) · [项目技能](.agents/skills) · [第三方许可](licenses)

复刻工作流整合了 [JCodesMore 的 clone-website](https://github.com/JCodesMore/ai-website-cloner-template) 和 [Jakub Krehel 的界面设计技能](https://github.com/jakubkrehel/skills)。Lenis 许可随对应模板保存。摄影出处见 [影像作品集素材记录](网站复刻工作台/模板库/spt-noir-motion-v03/payload/制作/来源.md)。