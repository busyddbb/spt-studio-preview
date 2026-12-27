// SPT Studio · photo numbers refer to the studio's original visual archive.
const sections = [
  ['全部', 'All'], ['时尚人像', 'Fashion'], ['生活方式', 'Lifestyle'],
  ['商品与空间', 'Still life'], ['影片', 'Films']
];

const works = [
  {
    id:'bloom', title:['花间疾行','In Full Stride'], type:1, photos:[60,29],
    text:['花田向身后退去。镜头追着一束粉色的花，从迎面的人像切到横向的步伐，留下风吹起裙摆的一瞬。','A bouquet of pink flowers leads the eye from a close portrait to a side view in motion. A field rushes past, and the dress catches the wind.']
  },
  {
    id:'lily', title:['光影与珠宝','Pearl Light'], type:1, photos:[59,24,23],
    text:['百合、珍珠和红唇，在暖光里相遇。视线从颈间细小的反光移向城市上空，唇膏也有了建筑的尺度。','A lily, a string of pearls and a red lip meet in warm light. The scale shifts from a glint at the neckline to a lipstick towering above the city.']
  },
  {
    id:'lawn', title:['草地客厅','Out of Place'], type:2, photos:[72,81,68],
    text:['把红色扶手椅搬进草地，把旅行箱当成沙发。熟悉的物件换个位置，休息也成了一场小小的冒险。','An armchair finds its way to a meadow. A suitcase becomes a sofa. Familiar objects turn a moment of rest into a small adventure.']
  },
  {
    id:'summer', title:['夏日防晒','High Summer'], type:3, photos:[83,92,90],
    text:['从一瓶防晒霜开始，沿着浴巾、墨镜和草帽的影子，走到海边。沙滩和林间的斜光，把夏天留在产品周围。','From a bottle of sunscreen to the water’s edge, shadows from a towel, sunglasses and a straw hat trace the path of a summer day.']
  },
  {
    id:'sound', title:['声音的形状','Form of Sound'], type:1, photos:[28,26,22],
    text:['几何墙面衬出白色耳机的弧线。画面从冷白过渡到深蓝，手势、视线和光线一起指向画面中心。','An angular wall sets off the curves of white headphones. As cool whites give way to deep blues, hand gestures and lines of light draw the eye inward.']
  },
  {
    id:'wild', title:['旷野与白马','The White Horse'], type:1, photos:[30,25], focus:'46% 48%',
    text:['阴云下，一条红裙贴着白马的鬃毛。转进明亮的拱廊，白色从背景走到了人物身上。','A red dress meets a white mane beneath a stormy sky. Inside a sunlit arcade, white moves from the setting to the silhouette.']
  },
  {
    id:'dusk', title:['日落前后','After Hours'], type:2, photos:[75,74,73],
    text:['冰箱门打开，冷光打在脸上。同一间屋子里的日常，由窗边的余晖和厨房的一盏灯交替照亮。','An open fridge casts a cool light on a face. At the kitchen window, the last of the sun gives everyday gestures a different rhythm.']
  },
  {
    id:'jungle', title:['丛林想象','Into the Green'], type:2, photos:[64,67,96], focus:'62% 50%',
    text:['一支唇膏变成林间长椅，一台家电有了房子的高度。人物走进放大的产品世界，给观众一把衡量尺度的尺子。','A lipstick becomes a forest bench. An appliance grows to the height of a house. A figure in each scene gives these oversized objects a human scale.']
  },
  {
    id:'home-light', title:['光落在家里','Room for Light'], type:3, photos:[87,93,88,89],
    text:['阳光落在音箱的网面、锅盖的弧线和餐桌的石纹上。让材质自己说话，也让人看见产品在家里的样子。','Light travels across a speaker grille, the curve of a pot lid and the grain of a stone table. Each surface tells us how an object lives in a home.']
  },
  {
    id:'saturday', title:['星期六街头','Saturday Street'], type:1, photos:[52,49,42],
    text:['粉色套装、复古机车和蓝黄撞色的海报。三个街头造型，三个节奏，从街边闲坐到直面镜头。','A pink ensemble, a vintage motorbike and a poster in blue and yellow. Three street looks move from a quiet pause to a direct gaze.']
  },
  {
    id:'road', title:['夏日旅途','Summer Drive'], type:2, photos:[78,70,69,77],
    text:['花束在后座铺开，树影从车窗掠过。一路经过街头、山野与沙漠，一组关于出发的生活方式影像。','Flowers fill the back seat and shadows pass across the glass. A travel story told through city streets, mountain trails and desert light.']
  },
  {
    id:'wind', title:['风中的轮廓','Silhouettes'], type:1, photos:[35,43,38],
    text:['风掀开黑色长裙，露出一层亮黄。回到影棚，用克制的背景和不同的站姿，看深色衣料如何塑造轮廓。','A black dress opens in the wind to reveal a flash of yellow. Back in the studio, a spare setting lets each pose redraw the silhouette.']
  },
  {
    id:'shenzhen', title:['从渔火到世界之城','From Fishing Village to Global City'], type:4, film:1, still:270, photos:[],
    text:['深圳城市形象片。从海湾里的渔船到港口的集装箱，镜头沿着海岸线，串起一座城市的变迁。','A portrait of Shenzhen told along its coastline, from fishing boats in the bay to the cranes of a modern port.']
  },
  {
    id:'qiao', title:['巧娘 · 上集','Qiaoniang, Part One'], type:4, film:2, still:269, photos:[], focus:'78% 50%',
    text:['改编自《聊斋志异》的国风剧情动画。水墨色的远山和灯笼映红的窗棂，隔开了现实与异境。','An animated adaptation of Strange Tales from a Chinese Studio. Ink-wash mountains and lantern-lit windows draw a boundary between worlds.']
  },
  {
    id:'courtyard', title:['新中式女装','Contemporary Chinese Fashion'], type:4, film:3, still:282, photos:[],
    text:['庭院实景中的服装广告。镜头跟随模特的步伐，透过回廊与门框，看衣料的垂坠和层次。','A fashion film in a traditional courtyard. The camera follows each step through doors and corridors, picking up the movement of layered fabrics.']
  },
  {
    id:'homage', title:['致敬经典名场面','A Nod to the Classics'], type:4, film:4, still:272, photos:[],
    text:['港式喜剧风格的创意广告。两个角色在冷色灯光下交锋，红与黑的造型把对话变成一场视觉对戏。','A commercial with the timing of a Hong Kong comedy. Under cool lights, two characters face off in contrasting red and black.']
  }
];
const dictionary = {
  selected:['精选作品','Selected'], index:['作品索引','Index'], studio:['工作室','Studio'],
  contact:['联系合作','Contact'], subtitle:['广州土司新媒体 · 商业影像与 AI 创意工作室','Commercial imagery & AI direction  ·  Guangzhou, China'],
  drag:['拖动浏览','Drag to explore'], playReel:['播放集锦','Play reel'],
  next:['下一个作品','Next project'],prev:['上一个作品','Previous project'],
  close:['关闭','Close'], open:['查看作品','Open project'], nextPic:['下一张','Next image'],lastPic:['上一张','Previous image'],
  expand:['全屏看图','Expand image'], collapse:['退出全屏看图','Exit expanded view'], preview:['影片片段','Film excerpt'],
  home:['返回首页','Back home'], navigation:['主导航','Main navigation'], show:['图片','Image'], related:['洽谈同类项目','Discuss a similar project'],
  mail:['撰写邮件','Write an email'],copy:['复制邮箱','Copy email'],copied:['邮箱已复制','Email copied'],select:['已选中邮箱，请手动复制','Email selected. Copy to clipboard.'],
  company:['广州土司新媒体有限公司','SPT Studio'], studioTitle:['关于工作室','About SPT Studio'],
  contactTitle:['聊聊你的项目','Let’s talk'], filter:['按类别筛选','Filter by category'],
  reel:['影像集锦','Showreel'], set:['片场与课堂','On set & in class'], top:['回到顶部','Back to top']
};

const descriptions={
  4: ["摄影师在影棚的柔光箱前取景","A photographer frames a shot beside the softboxes in the studio"],
  6: ["绿幕前的摄影机和灯光设备","Cameras and lights set up on a green screen stage"],
  7: ["模特站在扶梯旁，摄影师从扶手一侧取景","A photographer frames a portrait beside an escalator"],
  8: ["草地上布置外景，前景是摄影机监视器","An outdoor scene on grass, seen past the camera monitor"],
  17: ["学员围坐在笔记本电脑旁讨论","Participants gather around a laptop in class"],
  21: ["工作人员在夜景中确认拍摄方向","Crew members checking a shot at night"],
  22: ["圆形空间里的黑红服饰人像，双手形成前景","A model frames her face with her hands against a round backdrop"],
  23: ["红色唇膏与模特置于蓝紫色城市上空","Red lipstick and a model tower over a violet cityscape"],
  24: ["银色项链与透明气泡衬托颈部细节","A silver necklace and clear bubbles at the neckline"],
  25: ["白裙模特在拱形长廊中转身","A figure in white turns in an arched corridor"],
  26: ["蓝紫色科幻场景中手握发光鼠标的模特","A model reaches for an illuminated mouse in a blue sci-fi scene"],
  28: ["戴白色耳机的短发模特与几何墙面","Short-haired model wearing white headphones beside an angular wall"],
  29: ["穿浅绿色长裙的模特手持花束走过花丛","A figure in a pale green dress carries flowers past a moving background"],
  30: ["红裙模特牵着白马站在阴云下","A model in red holds the reins of a white horse under storm clouds"],
  35: ["草坡上的黑色长裙与黄色裙摆","A black dress opens to reveal yellow fabric on a grassy hillside"],
  38: ["手提黑包的长款黑色风衣造型","A long black trench coat and handbag against white"],
  42: ["蓝色外套与明黄色文字的街头时装海报","A fashion poster with a blue jacket and bold yellow lettering"],
  43: ["浅棕影棚背景中的深色长外套与短靴","A dark coat and boots against a warm studio background"],
  49: ["黑白格背景前的复古机车服饰造型","Vintage motorcycle styling in front of a checkered wall"],
  52: ["街景中的粉色长裙与同色外套","A pink dress and matching jacket on a city street"],
  59: ["百合花旁的红唇人像与叠戴项链","Red lipstick and layered necklaces beside white lilies"],
  60: ["暖色花田里手捧花束的绿裙模特","A model in green carries a bouquet through a field of flowers"],
  64: ["绿裙模特坐在雨林中的巨型红色唇膏上","A figure in green sits on a giant red lipstick in a forest"],
  67: ["树木间的巨型家电与人物","A person stands beside a towering appliance among trees"],
  68: ["暖色卧室里抱着棕色玩偶的女孩","A girl holding a large stuffed toy in a warm bedroom"],
  69: ["城市街道上手持蓝色饮品罐的女子","A woman with a blue drink can in a city street"],
  70: ["日落山谷中背着登山包的徒步者","A backpacker in the mountains at sunset"],
  72: ["蓝天下躺在草地红色扶手椅中的人物","A reclining figure on a red armchair in a field under blue skies"],
  73: ["厨房窗台边，戴帽子的女子手捧书本","A woman in a hat reads at the kitchen window"],
  74: ["夕阳照进木质厨房中的黑衣人物","A figure in black against a sunlit wooden kitchen"],
  75: ["冷色冰箱灯下穿条纹上衣的女子","A woman in a striped top illuminated by a refrigerator"],
  77: ["沙漠枯树间的白裙人物与英文海报标题","A woman in white between bare trees on a desert poster"],
  78: ["复古汽车后座的女子与橙色花束","A passenger beside orange flowers in a vintage car"],
  81: ["红色旅行箱内身穿粉紫色服装的模特","A pink outfit inside an open red suitcase"],
  83: ["沙滩上与草帽、太阳镜并置的防晒乳","Sunscreen, straw hat and sunglasses at the beach"],
  87: ["阳光洒在客厅桌面上的复古音箱与书本","Sunlight on a retro speaker and books"],
  88: ["庭院落地窗前的浅色石材餐桌和深色餐椅","A stone dining table by a floor-to-ceiling window"],
  89: ["原木色猫爬架在明亮客厅中的摆放效果","A wooden cat tree inside a bright living room"],
  90: ["林间帐篷旁的折叠露营椅和小桌","Folding chairs and a small table beside a forest tent"],
  92: ["泳池边木桌上的蓝色便携音箱与冷饮","A blue speaker and chilled drink on a poolside table"],
  93: ["窗边厨房里的黑色炖锅、面包和香草","A black cooking pot with bread and herbs"],
  96: ["花园中模特与放大的化妆刷和美妆产品","A woman with oversized makeup brushes in a garden"]
};
