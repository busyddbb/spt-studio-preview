---
name: ben-site-template
description: 网站模板库：列出、调用模板起新项目，在新项目里换图、换字体、换内容、换搭配（配色+字体组合+动效手感），跑模板检查，把复刻好的网站登记成模板入库、发布预览。用已有模板做新网站、或要把一个网站做成能换内容的模板时用。从参考站复刻用 spt-site-replica。
---

# 网站模板

格式见 [模板格式.md](模板格式.md)，样例是 [spt-format-sample-v01](../../../网站复刻工作台/模板库/spt-format-sample-v01)。工具都在 [scripts/](scripts)，只用 Node 标准库，从仓库根目录跑：

```sh
node .agents/skills/ben-site-template/scripts/catalog.mjs list
node .agents/skills/ben-site-template/scripts/catalog.mjs create spt-format-sample-v01 ~/Desktop/新官网_v01
node .agents/skills/ben-site-template/scripts/模板检查.mjs ~/Desktop/新官网_v01
```

## 步骤

1. **选模板**：`list` 列库，按名称和用途挑；读那份 template.json 的 适用、用法、搭配列表。用户只问有哪些模板时，列候选就停。
2. **建新项目**：`create <模板ID> <新目录>`，新目录写仓库内相对路径或本机绝对路径。之后只改新项目，模板库不动。
3. **换图、换片**：照槽位表的比例、最小宽、主体在哪、给字留哪准备。原站专门拍或生成的大图，换的时候也专门拍或生成（槽位表里有提示词草稿），不拿片子截帧、低清图顶上；截帧只当缩略图。片子用 ffmpeg 剪成静音循环、不超最大 MB：`ffmpeg -ss 9 -t 6 -i 原片.mp4 -an -vf "crop=…" -c:v libx264 -crf 22 -movflags +faststart site/media/首屏片.mp4`。
4. **换字**：只改 `内容.js` 的 字 和 列表，不超槽位表的最多字数和行数。中文大字照下面一节。
5. **换搭配**：改 `内容.js` 的 `搭配`，或地址后加 `?搭配=名字` 先看。要新的一套：在 `搭配.css` 复制一整块改名、改色、改字体、改缓动和时长档，把新字体加进顶部的谷歌字体链接，再把名字加进 template.json 的 搭配列表。
6. **跑模板检查**：错一条一行，照提示改到全过。再开页面看一遍：桌面 1440 宽、手机 390 宽各从头滑到底，悬停、点击、减少动态都试。
7. **登记入库**（把做好的网站变成模板）：先照 [模板格式.md](模板格式.md) 改成 v2，带 `动效清单.json`。在 `网站复刻工作台/配方/` 写一份配方：template.json 的字段加 include（from 从项目根算、to 从模板根算）。项目在仓库外时，用 `--源` 指本机目录，本机路径不写进配方：

   ```sh
   node .agents/skills/ben-site-template/scripts/catalog.mjs add 网站复刻工作台/配方/新模板.json --源 ~/Desktop/新官网_v01
   ```

   add 会自动跑模板检查，不过不收，过了在 template.json 记一条检查记录。site/ 里没被页面用到的文件不收（要带的附件在配方 `附件` 里逐个列出），符号链接不收，include 不能落到根目录的 template.json。改版用新 ID，旧版留着。入库后 `create` 到临时目录试建一次，真换一遍内容和搭配，截 1440 和 390 两宽放进模板的 `验证/`。
8. **发布**：`node scripts/prepare-preview.mjs <模板ID> <风格ID>` 生成预览、更新推荐目录，审过的改动提交到 main，同步 Pages，手机视窗打开固定首页和作品页核对后才算发布。推荐目录每个风格只留一个验收过的版本。

## 中文大字

参考站多是英文窄体巨字，中文压不窄，硬套会糊成一团或撑破版面：

- 拉丁字标或数字撑满一行（标 `data-撑满`），中文标题用中等字号配在下面。
- 真要中文巨字：用粗衬线（如 Noto Serif SC 900）或粗黑（如 Noto Sans SC 900），按字数算字号撑满，只给字数固定的槽（如「一起拍片」四个字）这样做。
- 每个标题槽在槽位表写最多字数，按版面实际放得下的字数写，不按英文原文的长度写。

## 旧格式模板

旧模板只留两个：蓝底大字的 spt-editorial-v05、光盘影像库 spt-jewel-film-library-v01。它们不是 v2：入口各不同，读各自 template.json 的 usage。它们照旧能 `create`，新模板一律 v2。
