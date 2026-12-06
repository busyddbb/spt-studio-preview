/* 换一套内容的验证：另一家小美妆间（三类产品、四个角度、两套妆、白研搭配；第一支口红改名「换过的色·验证」）。
   用法：把它当 site/内容.js 开页面，看货架、色号表、妆容、角度按钮项数跟着变、没塌；地址后加 ?搭配=刊色 再看一套。 */
window.内容 = {
  搭配: "白研",
  字: {
    页名: "SPT Studio · 小妆间", 跳过: "跳到色号", 字标英: "Make-up Room", 开灯: "开灯", 脸说明: "模特正在试色",
    浓度: "浓淡", 浓度英: "Amount", 对比: "左右比", 对比英: "Split", 存: "收藏", 存英: "Keep", 卸: "清空", 卸英: "Reset",
    最近: "收藏夹", 最近英: "Saved", 素颜: "原样", 当前: "现在",
    色号标题: "色卡", 色号英: "Palette", 妆容标题: "成套", 妆容英: "Sets", 预约标题: "约个时间", 预约英: "Booking",
    称呼: "名字", 项目: "想做", 日期: "哪天", 提交: "提交", 提交英: "Go", 提交提示: "预约即将开放",
    回顶: "回到上面", 回顶英: "Up", 版权: "© 2026 SPT Studio"
  },
  图: { 字标: { 文件: "media/brand/wordmark.svg", 说明: "SPT Studio" } },
  片: {},
  链: { 回顶: "#台" },
  列表: {
    导航: [ { 中: "试色", 英: "Try", 去: "#台" }, { 中: "色卡", 英: "Palette", 去: "#色号" }, { 中: "预约", 英: "Book", 去: "#预约" } ],
    类别: [
      { 中: "唇", 英: "Lips", 形: "管", 浓度: 80, 色: [
        { 名: "换过的色·验证", 色: "#8E2A3A", 质: "缎光" }, { 名: "砖红", 色: "#A2422E", 质: "哑光" }, { 名: "裸粉", 色: "#C4857C", 质: "水光" }, { 名: "李子", 色: "#5E1F33", 质: "哑光" } ] },
      { 中: "颊", 英: "Cheek", 形: "盘", 浓度: 55, 色: [
        { 名: "橘粉", 色: "#F08E6E", 质: "缎光" }, { 名: "藕荷", 色: "#C98AA0", 质: "哑光" }, { 名: "暖杏", 色: "#E2A585", 质: "哑光" } ] },
      { 中: "眼", 英: "Lid", 形: "盘", 浓度: 65, 色: [
        { 名: "铜金", 色: "#B07A45", 质: "珠光" }, { 名: "可可", 色: "#6D4C3D", 质: "哑光" }, { 名: "雾紫", 色: "#7D6378", 质: "缎光" } ] }
    ],
    角度: [
      { 中: "侧", 英: "Side", 横: -2, 纵: 0, 图: "media/model/profile.webp", 小图: "media/model/profile-s.webp", 遮罩A: "media/model/profile-mask-a.webp", 遮罩B: "media/model/profile-mask-b.webp" },
      { 中: "左", 英: "Left", 横: -1, 纵: 0, 图: "media/model/left.webp", 小图: "media/model/left-s.webp", 遮罩A: "media/model/left-mask-a.webp", 遮罩B: "media/model/left-mask-b.webp" },
      { 中: "正", 英: "Front", 横: 0, 纵: 0, 图: "media/model/front.webp", 小图: "media/model/front-s.webp", 遮罩A: "media/model/front-mask-a.webp", 遮罩B: "media/model/front-mask-b.webp" },
      { 中: "右", 英: "Right", 横: 1, 纵: 0, 图: "media/model/right.webp", 小图: "media/model/right-s.webp", 遮罩A: "media/model/right-mask-a.webp", 遮罩B: "media/model/right-mask-b.webp" }
    ],
    妆容: [
      { 名: "通勤", 英: "Office", 配: { 唇: "砖红", 颊: "暖杏", 眼: "可可" } },
      { 名: "约会", 英: "Date", 配: { 唇: "换过的色·验证", 颊: "藕荷", 眼: "雾紫" } }
    ],
    项目: [ { 中: "日常", 英: "Day" }, { 中: "活动", 英: "Event" } ]
  }
};
