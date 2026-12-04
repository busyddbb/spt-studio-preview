# 网站复刻 SOP

两个技能，各管一段：

- [$spt-site-replica](../.agents/skills/spt-site-replica/SKILL.md)：从参考网站或视频 1:1 复刻，到「像不像」过关。挑参考、采样、先用原内容复刻、像不像打分和动效对照、诊断返修。
- [$ben-site-template](../.agents/skills/ben-site-template/SKILL.md)：把过关的网站抽成能换图、换字、换内容、换搭配的模板，模板检查、登记入库、调用起新项目、发布预览。格式见 [模板格式.md](../.agents/skills/ben-site-template/模板格式.md)。

第一次调用可以直接复制一句：

> 用 $spt-site-replica 对照这个网址 1:1 复刻首页，桌面和手机都要，动效先记成清单，像不像过关后抽成模板。
>
> 用 $ben-site-template 调用 spt-format-sample-v01 新建「山海官网_v01」，品牌改成「山海影像」，换成纸本搭配。
>
> 用 $ben-site-template 把这个已经过关的网站登记成新模板，带动效清单，模板检查全过后试建一次。

## 记录

[v04 动效记录](../design-notes/v04-MOTION.md) · [v05 逐项记录](../design-notes/v05-MOTION.md)：v04 把放映室插在主视觉和文字墙之间，第一次下滑就进了参考站没有的章节；v05 先恢复章节顺序，再分别处理滚动擦除、进场网点、循环印样带和焦点交互。经验：先对齐进入下一段的方式，再打磨单个动画。

## 旧格式模板怎么用

v2 之前的模板入口各不同，以各自 template.json 的 usage 为准。最常用的 **spt-editorial-v05**（杂志式工作室，44 页，[已发布样例](https://busyddbb.github.io/spt-studio-preview/v05/)）：

```sh
node .agents/skills/ben-site-template/scripts/catalog.mjs create spt-editorial-v05 新官网_v01
node 新官网_v01/制作/生成网站.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory 新官网_v01/site
```

| 要改什么 | 在新项目里改 |
|---|---|
| 页签品牌、字标、首页开场文字和主标题 | `制作/品牌.json`，再跑 `node 新官网_v01/制作/生成网站.mjs` |
| 作品、服务、访谈、章节顺序、生成的插画 | `制作/build.mjs` 里的内容数组和绘图函数 |
| 颜色、字、滚动和交互 | `site/style.css`、`site/scroll.css`、`site/app.js`、`site/scroll.js` |
| 验收 | `node 新官网_v01/验证/站点验收.mjs`、`node 新官网_v01/验证/滚动验收.mjs`（要本机 Chrome） |

用已换好全站图文的黑底影像工作室版时，调用 `spt-editorial-grid-v02`。

## 发布

技能、模板和预览发布在本仓库的 GitHub Pages。新模板验收后，用 `node scripts/prepare-preview.mjs <模板ID> <风格ID>` 生成独立预览、更新推荐目录并把固定首页指向它；手机视窗打开首页、作品页和资源都核对过才写「已发布」。推荐目录每个风格只留一个当前版本，旧版本留在完整模板库。品牌、命名和去掉参考作者信息的规矩见 [AGENTS.md](../AGENTS.md)。
