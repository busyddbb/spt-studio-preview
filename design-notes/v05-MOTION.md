# SPT Studio v05 首页滚动复刻记录

基于 Chromatica 首页 2026-12-02 的公开页面及运行时，在 v04 的独立副本制作。范围为首页、首页打开的控件和从这些控件进入既有页面的入口。原创中文文案、概念习作和既有详情页继续使用。生产入口为 /v05/，原版用于比对。

## 技能搭配与使用方法

主流程选 JCodesMore 的 clone-website（14085f8），配合 Jakub Krehel 的 better-motion（672ae44）及 Ben 现有的 make-interfaces-feel-better。前两项只安装在 Ben/.agents/skills。帖中其余项目按以下用途筛选。

|候选|这次的取舍|
|---|---|
|clone-website|用其检查指南按桌面和手机采集区块、状态和真实输入，分别核对滚动联动、首次入场、悬停和点击。|
|Jakub 的界面技能|better-motion 负责频率、时长、中断和静态反馈；Ben 本地 make-interfaces-feel-better 负责键盘、点击状态、十分之一速检查。|
|Scroll World|适合将滚动进度映射为连续的虚拟摄像机穿越。本页有可逆擦除、一次性显影和独立循环三种时钟，采用各自的触发机制。|
|UI UX Pro Max、Taste Skill、Hallmark|面向方案生成和风格设计。既定参考已明确，本轮用实测几何和时间参数决定视觉。|
|Archify、Diagram Design、Frontend Slides、Stitch Skills|分别服务于图解、图解风格、幻灯片和 Stitch 工作流。当前交付是可运行的静态官网。|

[技能清单原帖](https://x.com/BenjaminUIX/status/2127296828081357196) · [Clone Website](https://github.com/JCodesMore/ai-website-cloner-template/tree/14085f8ba2a15b5e7f509c78dfc4017dbbfced6d/.agents/skills/clone-website) · [Better Motion](https://github.com/jakubkrehel/skills/tree/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/better-motion) · [Scroll World](https://github.com/oso95/scroll-world)

## 区块与交互对照

|参考元素与依据|v04 的差异|v05 实现与可见结果|
|---|---|---|
|首页 section 顺序，hero → wall → works → service → voice → about → contact → footer|放映室截断首屏与文字墙|恢复对应区块顺序；放映室在作品区的展开控件内，原有切片切换功能仍可用。|
|桌面滚轮的时间插值（Lenis）；脚本实际实例设置 lerp 0.1，精细指针且支持悬停时启用|各端均直接滚动|使用同版本 1.3.27，精细指针动态载入。本地保留 MIT 许可。弹窗内暂停，触屏和关闭动效时走原生滚动。|
|页头对滚动方向的滞回响应|只变更背景色|向下累计超过 12 px 收起，回滚超过 12 px 或回到顶部时显示。键盘返回导航会显示页头。|
|文字墙的 wipe/wiper 跟随视窗进度；读到一半停下时遮罩保持原位|整墙静止|按词组划分，交替裁切；CSS View Timeline 从入场 5% 到覆盖 34%。桌面、手机版分别排版。反向滚动可退回，点击词条可翻阅。|
|seam 的两条彩带分别约 –2.5° 和 +2°，反向铺开、有先后次序|单条水平跑马灯|两条斜带反向入场，第二条延后 120 ms；内部文字反向循环，离开视区暂停。|
|works 的交错卡片、分类、deal 与 dotin|等宽静态卡片，首页缺少筛选|首页筛选与实时件数；交替宽窄卡片，左下角为旋转原点；卡片入场 1.35 s，图像用 22 px 点阵在 1.08 s 内扩散显影。|
|service/voice 的行级反馈与反白色块|只有下划线|制作方向与访谈采用独立入场、指针或焦点触发的横向铺色。访谈加圆形预览图。|
|about 的椭圆蒙版、反向印样带、单图放大|单张摄影机插画|三行原创印样交错循环，在椭圆内裁切；鼠标指向可预览、点击固定、触摸点击可开合，Escape 可关闭。|
|contact 的分批贴纸落位|贴纸静止|两枚可操作贴纸依次压入画面，间隔 160 ms；仍直达简报和作品目录。|
|footer 的 sticky 揭幕、深色遮罩与缩放|普通文档流页脚|前景联系区移开时露出满屏页脚；曝光、品牌字缩放跟随滚动进度；矮屏和关闭动效时回到正常文档流。|

参考依据：[首页](https://chromatica-design.com/) · [首页样式](https://chromatica-design.com/styles/top.css) · [站点动效样式](https://chromatica-design.com/styles/site.css) · [当次公开运行脚本](https://chromatica-design.com/_astro/Layout.astro_astro_type_script_index_0_lang.8itYIzBG.js)

## 文件与复验

- 首页结构由 制作/build.mjs 输出至 site/index.html，首页独立样式与行为在 site/scroll.css、site/scroll.js，桌面滚动模块在 site/vendor。其余路由复用 v04 静态文件。
- 验证/参考滚动.mjs 按 1440 × 900 和 390 × 844 采集参考站状态。验证/滚动验收.mjs 在相同区块视窗占比下采集新版，实际注入滚轮、触摸和 Escape，另查 1920 px 溢出。验证/站点验收.mjs 检查原有 44 页两个宽度、导航、详情链接与放映室等功能。
- 交付/双屏滚动对照.html 可直接打开，含两站五个滚动位置、两种尺寸的 20 张截图。参考滚动采样 JSON 记录每段早期与稳定时的样式值。新版滚动验收 JSON 保存插值、擦除和显影数据。
- 在新版桌面单次 350 px 滚轮输入中，早期为 193 px，稳定于 349 px；手机模拟触摸移动了 255 px。两端页脚揭幕均测得 0.500 → 1.000。十分之一速抽查作品点阵，最终半径达到 18 px。模拟手机限速冷加载三次 LCP 为 316、332、328 ms，CLS 均为 0。

## 已知差异与证据边界

文字使用 SPT 文案，字宽与换行随之变化。参考站四枚联系贴纸和互动球面纹理在本版分别使用两个实际入口和静态网点。原站部分动效在无头浏览器的个别采样帧处于暂停状态；对这类效果以公开关键帧、触发程序和截图交叉核对。新版已实测 Chrome 桌面和模拟触摸，尚无 iOS Safari 真机验收。参考站字体在本次采样中出现回退。这里的验收说明交互和时序的复现范围，不代表逐像素一致。
