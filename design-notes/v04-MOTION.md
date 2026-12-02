# SPT Studio v04 动效制作记录

此次从 v03 首页制作独立版本。摄影机及三幅概念习作沿用站内插画。放映室以胶片齿孔、横向片窗和帧号建立观看顺序。

|镜头|实现与节奏|
|---|---|
|摄影机显影|六片水平遮罩（shutter bands）裁在摄影机轮廓内，奇偶片向相反方向退出。每片 340 ms，逐片错峰（stagger）35 ms，515 ms 全开，仅在进入首页时播放一次。|
|放映室换幅|手动翻页。六片依次闭合，每片 300 ms，错峰 30 ms。遮罩合拢且下一图解码后同步切图、改标题与详情链接，再用 450 ms 打开。整次约 900 ms，素材解码可能增加等待。|
|动态偏好|默认读取系统的减少动态效果设置。站内开关可覆盖系统设置。关闭时取消正在执行的遮罩动画，直接落到最后选定的画面。|
|交互与加载|原生按钮支持键盘操作，礼貌播报新画面。关闭脚本时仍可查看首幅和进入详情。摄影机优先加载，放映室插画延迟加载。|

以 OpenMotion 的 Shutter Bands 和 Reference Reveal 为编排参考，使用浏览器 Web Animations API 实现。切换的仅为遮罩 transform，首页无需引入动效库、视频或额外字体。

- [OpenMotion 分带快门设计稿](https://github.com/nexu-io/openmotion/blob/76f0952688b083a8809f85073d4460c3622238f1/library/skills/openmotion-shutter-bands/SKILL.md)
- [Reference Reveal 分镜节奏](https://github.com/nexu-io/openmotion/blob/76f0952688b083a8809f85073d4460c3622238f1/examples/reference-reveal/MOTION.md)

本地验收覆盖 44 个页面，每页检查 1440 px 和 390 px 两种宽度。移动视窗 Chrome 冷加载模拟条件为 80 ms 延迟、200,000 字节/秒下行、系统减少动态效果开启。三次 LCP 为 272、260、284 ms，三次 CLS 均为 0。实测数据详见同版本交付目录。
