/* 内容.js：换字、换图、换片、换搭配只改这一个文件。
   搭配：原样（黑底、粉色场、紧排无衬线配细斜衬线、利落快切）、胶片（暖纸、橙场、窄体配斜衬线、慢推慢停）、夜绿（墨绿、荧光场、几何体配粗斜衬线、带回弹）。
   地址后加 ?搭配=胶片 可临时看别的一套。
   片单：广告、长片两列，首屏放的是 广告 第一部。每部片：
     标题 / 类型 / 片长（分:秒）
     片段：16:9、静音、6–8 秒的 MP4，桌面整屏放（1280 宽）
     小片段：同一段、854 宽，手机用
     封面：片段第一帧，16:9；换片时先露它，片子出第一帧再换上，不会黑屏
     缩略：片段里一帧，480 宽；信息栏右下「下一部」的小图
     焦点：可不写。竖屏手机只看得到画面中间一条，[x, y]（0–1）指画面对准哪
   类型：滚到这一屏，一类一屏，左边类型名，右边小窗换片。
   大字：工作室那一屏的五行大字，拉丁字母最好看，每行不超过 14 个字母；斜体词放在第四行开头。 */
window.内容 = {
  搭配: "原样",
  字: {
    页名: "SPT STUDIO",
    跳过: "跳过片单",
    所在: "广州",
    所在英: "GZ",
    询价: "询价",
    询价英: "Enquire",
    目录: "目录",
    广告标签: "广告",
    广告英: "Commercials",
    长片标签: "长片",
    长片英: "Long format",
    信息类型: "类型",
    信息时长: "时长",
    信息制作: "制作",
    制作方: "SPT STUDIO",
    上一部: "上一部",
    上一部英: "Back",
    下一部: "下一部",
    下一部英: "Next",
    缩略标: "下一部",
    预览标: "预览",

    工作室标: "工作室",
    工作室英: "Studio",
    介绍一: "AI 内容工作室\n12 年影视制作经验",
    介绍二: "剪辑 · AI 电影 · AI 数字人口播\nAgent 工作流 · 自定义工具",
    介绍小: "TVC 广告 · 企业宣传片 · 品牌广告 · AI 漫剧 · AI 真人短剧",
    条左: "广州 Guangzhou",
    条中: "按项目报价",
    条右: "AI 内容 Content",
    大字1: "®AI FILMS, ADS",
    大字2: "& SERIES, CUT",
    大字3: "WITH TWELVE",
    斜体词: "years",
    大字4: "OF SET",
    大字5: "CRAFT · GZ",
    导航联系: "联系",
    尾句: "剪辑、AI 电影、AI 数字人口播",
    尾句英: "made in Guangzhou",

    类型标题: "类型",
    类型标题英: "Formats",
    主张一: "12 年影视制作经验",
    主张二: "按项目报价",
    主张三: "广州",

    联系大字1: "LET'S MAKE",
    联系大字2: "THE NEXT",
    联系大字3: "ONE",
    联系斜体: "together",
    联系中: "聊聊下一部片",
    所在标: "所在",
    所在值: "广州 Guangzhou",
    报价标: "报价",
    报价值: "按项目报价",
    内容标: "内容",
    内容值: "剪辑 · AI 电影 · AI 数字人口播",
    发起: "发起合作",
    发起英: "Start a project",
    卡名: "SPT STUDIO",
    卡小: "AI 内容工作室 · 广州",
    版权: "© 2026 广州土司新媒体有限公司",
    回顶: "回到片单",
    回顶英: "Top",

    称呼: "称呼",
    项目: "想做的项目",
    提交: "提交",
    提交英: "Send",
    提交提示: "联系方式即将开放",
    关闭: "关闭"
  },
  图: {
    字标: { 文件: "media/brand/wordmark.svg", 说明: "SPT STUDIO" },
    工作室封: "media/posters/studio.webp",
    联系封: "media/posters/contact.webp",
    卡图: "media/posters/studio.webp"
  },
  片: {
    工作室片: "media/clips/studio.mp4",
    联系片: "media/clips/contact.mp4"
  },
  链: {},
  列表: {
    导航: [
      { 中: "片单", 英: "Work", 去: "#work" },
      { 中: "工作室", 英: "Studio", 去: "#studio" },
      { 中: "类型", 英: "Formats", 去: "#formats" },
      { 中: "联系", 英: "Contact", 去: "#contact" }
    ],
    广告: [
      { 标题: "致敬经典名场面", 类型: "创意广告", 片长: "00:30", 片段: "media/clips/film-04.mp4", 小片段: "media/clips/film-04-m.mp4", 封面: "media/posters/film-04.webp", 缩略: "media/thumbs/film-04.webp", 焦点: [.38, .45] },
      { 标题: "新中式女装", 类型: "时尚广告", 片长: "00:28", 片段: "media/clips/film-03.mp4", 小片段: "media/clips/film-03-m.mp4", 封面: "media/posters/film-03.webp", 缩略: "media/thumbs/film-03.webp", 焦点: [.5, .5] },
      { 标题: "管道里的古装喜剧", 类型: "品牌剧情短片", 片长: "01:11", 片段: "media/clips/film-05.mp4", 小片段: "media/clips/film-05-m.mp4", 封面: "media/posters/film-05.webp", 缩略: "media/thumbs/film-05.webp", 焦点: [.5, .4] },
      { 标题: "母女的淋浴时光", 类型: "卫浴产品广告", 片长: "00:57", 片段: "media/clips/film-07.mp4", 小片段: "media/clips/film-07-m.mp4", 封面: "media/posters/film-07.webp", 缩略: "media/thumbs/film-07.webp", 焦点: [.42, .5] }
    ],
    长片: [
      { 标题: "从渔火到世界之城", 类型: "深圳城市形象片", 片长: "01:54", 片段: "media/clips/film-01.mp4", 小片段: "media/clips/film-01-m.mp4", 封面: "media/posters/film-01.webp", 缩略: "media/thumbs/film-01.webp", 焦点: [.4, .5] },
      { 标题: "巧娘·上集", 类型: "国风剧情动画", 片长: "02:12", 片段: "media/clips/film-02.mp4", 小片段: "media/clips/film-02-m.mp4", 封面: "media/posters/film-02.webp", 缩略: "media/thumbs/film-02.webp", 焦点: [.45, .5] },
      { 标题: "巧娘·下集", 类型: "国风剧情动画", 片长: "01:48", 片段: "media/clips/film-08.mp4", 小片段: "media/clips/film-08-m.mp4", 封面: "media/posters/film-08.webp", 缩略: "media/thumbs/film-08.webp", 焦点: [.4, .45] }
    ],
    类型: [
      { 中: "TVC 广告", 英: "TVC", 片段: "media/clips/fmt-1.mp4", 封面: "media/posters/fmt-1.webp" },
      { 中: "企业宣传片", 英: "Corporate", 片段: "media/clips/fmt-2.mp4", 封面: "media/posters/fmt-2.webp" },
      { 中: "品牌广告", 英: "Brand film", 片段: "media/clips/fmt-3.mp4", 封面: "media/posters/fmt-3.webp" },
      { 中: "AI 漫剧", 英: "AI animation", 片段: "media/clips/fmt-4.mp4", 封面: "media/posters/fmt-4.webp" },
      { 中: "AI 真人短剧", 英: "AI live-action", 片段: "media/clips/fmt-5.mp4", 封面: "media/posters/fmt-5.webp" }
    ]
  }
};
