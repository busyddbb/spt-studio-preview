/* 内容.js：换字、换图、换片、换搭配只改这一个文件。
   搭配：原样（黑白、宽体斜字、快出慢停）、纸本（暖纸、衬线、缓进缓出）、夜蓝（深蓝、方块大字、带回弹）。地址后加 ?搭配=纸本 可临时看别的一套。
   作品：片墙、收尾片条、播放器、首屏字母里的片子都从这里读。每部片：
     标题 / 类型 / 片长（分:秒）
     封面：16:9，收尾片条和播放器定帧用
     片段：16:9、静音、不超过 8 秒的 MP4；播放器里标「7 秒预览」放这一段
     画面：这部片的几张定帧（比例不限），片墙上轮着贴
     竖片：true = 竖屏片（片段是 16:9 两边垫虚化，中间是原画），片墙和播放器只取中间那条
     裁黑边：true = 片段上下带黑边，放大裁掉
     首屏：写了就会在首屏字母里放。序 = 第几条；起 = 从第几秒放；裁 = 用片段里哪一块 [x, y, 宽, 高]（0–1）；
           焦点 / 竖屏焦点 = 横屏、竖屏时画面对准哪 [x, y]；只竖屏 = 只在竖屏手机上放 */
window.内容 = {
  搭配: "原样",
  字: {
    页名: "SPT STUDIO",
    副字标: "STUDIO",
    入口小字: "AI 内容工作室\n12 年影视制作经验\n剪辑 · AI 电影\nAgent 工作流 · 工具",
    滚动提示: "滚动进入",
    滚动提示英: "Scroll",
    上滑提示: "上滑进入",
    上滑提示英: "Swipe",
    服务标题: "服务",
    服务英: "Services · 内容 Content · 搭建 Build",
    类型标题: "类型",
    类型英: "Formats",
    作品标题: "作品",
    作品英: "Works",
    工具标题: "工具",
    工具英: "Tools & Services",
    画布名: "SPT Canvas",
    画布说明: "AI 视频创作画布",
    画布一句: "一张画布，完整工作流",
    画布英: "One canvas, the whole workflow.",
    发布名: "SPT Publish",
    发布说明: "多平台内容发布",
    发布英: "Multi-platform publishing",
    发布平台: "小红书 · 抖音 · Instagram · TikTok",
    会员: "会员",
    会员英: "Membership",
    会员状态: "即将开放",
    会员状态英: "Soon",
    联系标题: "联系",
    联系英: "Contact · Guangzhou",
    收尾名: "SPT STUDIO",
    收尾说明: "按项目报价 · 广州",
    询价: "询价",
    询价英: "Enquire · 按项目报价",
    版权: "© 2026 广州土司新媒体有限公司",
    环字: "SPT STUDIO * AI CONTENT * GUANGZHOU * ",
    称呼: "称呼",
    项目: "想做的项目",
    提交: "提交",
    提交英: "Send",
    提交提示: "联系方式即将开放",
    关闭: "关闭",
    关闭英: "Close",
    目录: "目录 · Menu",
    预览标: "7 秒预览",
    播放出错: "影片暂时无法播放"
  },
  图: {
    字标: { 文件: "media/brand/字标.svg", 说明: "SPT STUDIO" }
  },
  片: {},
  链: {
    首页: "#/enter"
  },
  列表: {
    作品: [
      { 标题: "从渔火到世界之城", 类型: "深圳城市形象片", 片长: "01:54", 封面: "media/covers/film-01.webp", 片段: "media/clips/film-01.mp4", 裁黑边: true,
        画面: ["media/stills/270-1.webp", "media/stills/270-3.webp", "media/stills/270-2.webp", "media/stills/270-4.webp"],
        首屏: { 序: 1, 起: 0, 裁: [0, .135, 1, .655], 焦点: [.5, .5], 竖屏焦点: [.42, .5] } },
      { 标题: "巧娘·上集", 类型: "国风剧情动画", 片长: "02:12", 封面: "media/covers/film-02.webp", 片段: "media/clips/film-02.mp4",
        画面: ["media/stills/269-4.webp", "media/stills/269-1.webp", "media/stills/269-2.webp", "media/stills/269-3.webp"],
        首屏: { 序: 3, 起: .75, 裁: [0, 0, 1, .8], 焦点: [.5, .4], 竖屏焦点: [.47, .4] } },
      { 标题: "新中式女装", 类型: "时尚广告", 片长: "00:28", 封面: "media/covers/film-03.webp", 片段: "media/clips/film-03.mp4", 竖片: true,
        画面: ["media/stills/282-1.webp", "media/stills/282-2.webp", "media/stills/282-3.webp", "media/stills/282-4.webp"],
        首屏: { 序: 5, 起: 2, 裁: [.342, 0, .316, 1], 焦点: [.5, .3], 竖屏焦点: [.5, .3], 只竖屏: true } },
      { 标题: "致敬经典名场面", 类型: "创意广告", 片长: "00:30", 封面: "media/covers/film-04.webp", 片段: "media/clips/film-04.mp4",
        画面: ["media/stills/272-1.webp", "media/stills/272-2.webp", "media/stills/272-3.webp", "media/stills/272-4.webp"],
        首屏: { 序: 2, 起: 1.5, 焦点: [.6, .3], 竖屏焦点: [.56, .3] } },
      { 标题: "管道里的古装喜剧", 类型: "品牌剧情短片", 片长: "01:11", 封面: "media/covers/film-05.webp", 片段: "media/clips/film-05.mp4",
        画面: ["media/stills/271-2.webp", "media/stills/271-3.webp", "media/stills/271-4.webp", "media/stills/271-1.webp"],
        首屏: { 序: 4, 起: 0, 焦点: [.5, .35], 竖屏焦点: [.5, .35] } },
      { 标题: "母女的淋浴时光", 类型: "卫浴产品广告", 片长: "00:57", 封面: "media/covers/film-07.webp", 片段: "media/clips/film-07.mp4",
        画面: ["media/stills/267-1.webp", "media/stills/267-4.webp", "media/stills/267-2.webp"],
        首屏: { 序: 7, 起: 2, 焦点: [.6, .45], 竖屏焦点: [.52, .4] } },
      { 标题: "巧娘·下集", 类型: "国风剧情动画", 片长: "01:48", 封面: "media/covers/film-08.webp", 片段: "media/clips/film-08.mp4",
        画面: ["media/stills/343-3.webp", "media/stills/343-2.webp", "media/stills/343-1.webp", "media/stills/343-4.webp"],
        首屏: { 序: 6, 起: 4.2, 焦点: [.5, .35], 竖屏焦点: [.56, .35] } }
    ],
    服务: [
      { 类: "内容 CONTENT", 词: "剪辑", 英: "Editing", 图: "media/cards/card-1.webp" },
      { 类: "内容 CONTENT", 词: "AI 电影", 英: "AI Film", 图: "media/cards/card-2.webp" },
      { 类: "内容 CONTENT", 词: "AI 数字人口播", 英: "AI Presenter", 图: "media/cards/card-3.webp" },
      { 类: "搭建 BUILD", 词: "Agent 工作流", 英: "Agent Workflows", 图: "media/cards/card-4.webp" },
      { 类: "搭建 BUILD", 词: "自定义工具", 英: "Custom Tools", 图: "media/cards/card-5.webp" }
    ],
    类型: [
      { 中: "TVC 广告", 英: "TVC", 图: "media/rows/row-1.webp" },
      { 中: "企业宣传片", 英: "Corporate Film", 图: "media/rows/row-2.webp" },
      { 中: "品牌广告", 英: "Brand Film", 图: "media/rows/row-3.webp" },
      { 中: "AI 漫剧", 英: "AI Animation Series", 图: "media/rows/row-4.webp" },
      { 中: "AI 真人短剧", 英: "AI Live-action Series", 图: "media/rows/row-5.webp" }
    ],
    流程: [
      { 中: "脚本", 英: "Script", 图: "media/steps/step-1.webp" },
      { 中: "分镜", 英: "Storyboard", 图: "media/steps/step-2.webp" },
      { 中: "生成", 英: "Generate", 图: "media/steps/step-3.webp" },
      { 中: "剪辑", 英: "Edit", 图: "media/steps/step-4.webp" },
      { 中: "发布", 英: "Publish", 图: "media/steps/step-5.webp" }
    ],
    会员: [
      { 中: "工具优先体验", 英: "Early access" },
      { 中: "完整案例库", 英: "Cases" },
      { 中: "会员社区", 英: "Community" },
      { 中: "工作流模板", 英: "Templates" }
    ],
    目录: [
      { 中: "进入", 英: "Enter" },
      { 中: "服务", 英: "Services" },
      { 中: "类型", 英: "Formats" },
      { 中: "作品", 英: "Works" },
      { 中: "工具", 英: "Tools" },
      { 中: "询价", 英: "Enquire" }
    ]
  }
};
