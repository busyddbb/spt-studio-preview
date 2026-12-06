/* 换一套内容的验证：虚构的另一家小工作室（3 部广告、2 部长片、3 个导航、3 类、夜绿搭配；第一部片改名「换过的片名·验证」）。
   用法：把它当 site/内容.js 开页面，看片单、信息栏、大字、类型屏项数跟着变、没塌；地址后加 ?搭配=胶片 再看一套。 */
window.内容 = {
  搭配: "夜绿",
  字: {
    页名: "北岸影像", 跳过: "跳过片单", 所在: "厦门", 所在英: "XM", 询价: "询价", 询价英: "Enquire", 目录: "目录",
    广告标签: "广告", 广告英: "Ads", 长片标签: "短剧", 长片英: "Series",
    信息类型: "类型", 信息时长: "时长", 信息制作: "制作", 制作方: "NORTH SHORE",
    上一部: "上一部", 上一部英: "Prev", 下一部: "下一部", 下一部英: "Next", 缩略标: "下一部", 预览标: "预览",
    工作室标: "关于", 工作室英: "About", 介绍一: "小型影像工作室\n广告片 · 短剧", 介绍二: "拍摄 · 剪辑 · 调色", 介绍小: "广告 · 短剧 · 纪录",
    条左: "厦门 Xiamen", 条中: "按项目报价", 条右: "Since now",
    大字1: "SMALL CREW,", 大字2: "SHORT FILMS", 大字3: "AND LONG", 斜体词: "nights", 大字4: "ON SET", 大字5: "· XIAMEN",
    导航联系: "联系", 尾句: "小团队，慢慢拍", 尾句英: "by the sea",
    类型标题: "类型", 类型标题英: "Formats", 主张一: "小团队", 主张二: "按项目报价", 主张三: "厦门",
    联系大字1: "SAY", 联系大字2: "HELLO", 联系大字3: "BY THE", 联系斜体: "sea", 联系中: "来聊聊",
    所在标: "所在", 所在值: "厦门 Xiamen", 报价标: "报价", 报价值: "按项目报价", 内容标: "内容", 内容值: "拍摄 · 剪辑 · 调色",
    发起: "发起合作", 发起英: "Start", 卡名: "NORTH SHORE", 卡小: "小型影像工作室",
    版权: "© 2026 北岸影像", 回顶: "回到片单", 回顶英: "Top",
    称呼: "称呼", 项目: "想做的项目", 提交: "提交", 提交英: "Send", 提交提示: "联系方式即将开放", 关闭: "关闭"
  },
  图: {
    字标: { 文件: "media/brand/wordmark.svg", 说明: "北岸影像" },
    工作室封: "media/posters/studio.webp", 联系封: "media/posters/contact.webp", 卡图: "media/posters/studio.webp"
  },
  片: { 工作室片: "media/clips/studio.mp4", 联系片: "media/clips/contact.mp4" },
  链: {},
  列表: {
    导航: [
      { 中: "片单", 英: "Work", 去: "#work" },
      { 中: "关于", 英: "About", 去: "#studio" },
      { 中: "联系", 英: "Contact", 去: "#contact" }
    ],
    广告: [
      { 标题: "换过的片名·验证", 类型: "品牌广告", 片长: "00:45", 片段: "media/clips/film-07.mp4", 小片段: "media/clips/film-07-m.mp4", 封面: "media/posters/film-07.webp", 缩略: "media/thumbs/film-07.webp" },
      { 标题: "工厂里的争吵", 类型: "创意广告", 片长: "00:30", 片段: "media/clips/film-04.mp4", 小片段: "media/clips/film-04-m.mp4", 封面: "media/posters/film-04.webp", 缩略: "media/thumbs/film-04.webp" },
      { 标题: "园林里的外套", 类型: "时尚广告", 片长: "00:28", 片段: "media/clips/film-03.mp4", 小片段: "media/clips/film-03-m.mp4", 封面: "media/posters/film-03.webp", 缩略: "media/thumbs/film-03.webp" }
    ],
    长片: [
      { 标题: "渡口", 类型: "动画短剧", 片长: "02:12", 片段: "media/clips/film-02.mp4", 小片段: "media/clips/film-02-m.mp4", 封面: "media/posters/film-02.webp", 缩略: "media/thumbs/film-02.webp" },
      { 标题: "海边的城", 类型: "城市片", 片长: "01:54", 片段: "media/clips/film-01.mp4", 小片段: "media/clips/film-01-m.mp4", 封面: "media/posters/film-01.webp", 缩略: "media/thumbs/film-01.webp" }
    ],
    类型: [
      { 中: "广告", 英: "Ads", 片段: "media/clips/fmt-1.mp4", 封面: "media/posters/fmt-1.webp" },
      { 中: "短剧", 英: "Series", 片段: "media/clips/fmt-4.mp4", 封面: "media/posters/fmt-4.webp" },
      { 中: "纪录", 英: "Documentary", 片段: "media/clips/fmt-2.mp4", 封面: "media/posters/fmt-2.webp" }
    ]
  }
};
