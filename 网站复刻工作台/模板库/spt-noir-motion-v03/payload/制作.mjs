import fs from 'node:fs';
const dir=new URL('./site/',import.meta.url);
const write=(name,text)=>fs.writeFileSync(new URL(name,dir),text);
const works=[
  [
    "tide",
    "退潮之前",
    "影像构图",
    "把海平线压低，给天光留出半幅画面。",
    "先选浪线进入画面的方向，再用浅色标题对齐水面。横版讲空间，竖版保留浪尖与岸线的关系。"
  ],
  [
    "signal",
    "调频时刻",
    "动态图形",
    "用刻度、旋钮与数字组成一张声音海报。",
    "把重复刻度当作节拍。设想镜头先扫过短刻度，再停在频点，让没有声音的画面也能读出节奏。"
  ],
  [
    "axis",
    "转角采光",
    "空间分镜",
    "沿建筑转角寻找明暗分界线。",
    "先看外墙的轮廓，再沿斜线切入局部。标记放在留白处，给下一镜保留清楚的视线方向。"
  ],
  [
    "ridge",
    "山线之间",
    "视觉开发",
    "用五层色阶画出峰线的前后距离。",
    "先定最远的一道轮廓，逐层加深近景。相邻山脊错开峰顶，缩小到手机尺寸也能读出层次。"
  ],
  [
    "night",
    "夜班街口",
    "色彩研究",
    "观察街灯在湿路面留下的第二道光。",
    "冷色环境里留下一处暖光作为视线落点。字幕避开反光最密集的区域，让道路仍有纵深。"
  ],
  [
    "phase",
    "偏心唱针",
    "平面编排",
    "把唱片沟槽、圆心与标题放在同一组轴线上。",
    "用微弱的同心线呈现转动感，以橙色圆标确定重心。大标题越出圆盘，让方形封面和圆形物体形成对话。"
  ]
];
const steps=[
  [
    "读简报",
    "先讲清楚希望观众记住什么，再讨论第一张画面。",
    [
      "梳理受众与用途",
      "确认主画幅与发布位置",
      "标出素材和时间限制"
    ]
  ],
  [
    "做分镜",
    "用关键帧验证叙事顺序，先解决视线往哪里走。",
    [
      "试构图与色调",
      "画出镜头衔接",
      "核对字幕与节奏"
    ]
  ],
  [
    "检查交付",
    "把成片放回实际播放尺寸，逐项检查。",
    [
      "检查画面与声音",
      "核对横竖版裁切",
      "记录修改和输出版本"
    ]
  ]
];
const services=[
  [
    "视觉构思",
    "把一个想法拆成可比较的构图、色彩与光线方向。",
    "tide",
    "情绪参考 · 构图草案 · 关键画面"
  ],
  [
    "分镜设计",
    "用镜头顺序明确故事从哪里开始，在哪一帧结束。",
    "ridge",
    "镜头表 · 关键帧 · 段落节奏"
  ],
  [
    "动态图形",
    "让图形和文字在时间轴上按阅读顺序出现。",
    "signal",
    "图形编排 · 动作节拍 · 字幕设计"
  ],
  [
    "影像与版本适配",
    "为不同屏幕调整画面重心、字幕安全区和片段长度。",
    "night",
    "品牌影像 · 画幅适配 · 输出核对"
  ]
];
const questions=[
  [
    "第一份合作简报写什么？",
    "写清受众、用途、主要信息和目标档期。已有素材可以另列清单。"
  ],
  [
    "参考图该怎么选？",
    "选几张真正接近目标的图，并说明喜欢的是光线、构图还是运动节奏。"
  ],
  [
    "横版和竖版何时确定？",
    "在分镜阶段确定主画幅，并检查同一个主体在另一种裁切里是否完整。"
  ],
  [
    "怎样整理修改意见？",
    "按镜头或时间点逐条记录，并说明希望观众看到的改变。"
  ],
  [
    "这里展示的是什么作品？",
    "六张画面是为本官网制作的概念习作，用于讲解构图、色彩与镜头设计。"
  ],
  [
    "如何保存需求？",
    "在页面底部填写简报并下载文本，文件会保存在当前设备。"
  ]
];
const notes=[
  [
    "画幅",
    "先定画面边缘，再决定主体离边缘有多远。",
    "构图笔记"
  ],
  [
    "光线",
    "先看阴影落在哪里，再决定要照亮什么。",
    "灯光笔记"
  ],
  [
    "剪辑",
    "保留上一镜的视线方向，下一镜就能少解释一句。",
    "分镜笔记"
  ],
  [
    "色彩",
    "把最亮的一处留给真正需要被看见的东西。",
    "调色笔记"
  ]
];
const num=i=>String(i+1).padStart(2,'0');
const image=(id,alt,cls='')=>`<img class="${cls}" src="media/${id}.webp" alt="${alt}" decoding="async" loading="lazy">`;
const btn=(href,label)=>`<a class="roll" href="${href}"><span>${label}</span></a>`;
const tag=text=>`<span class="tag"><i></i>${text}</span>`;
const heading=text=>`<h2 data-rise>${text}</h2>`;
function page(title,body){return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000"><title>${title} · SPT Studio</title><link rel="icon" href="data:,"><link rel="stylesheet" href="style.css"><script src="vendor/lenis.min.js" defer></script><script src="app.js" defer></script></head><body><a class="skip" href="#main">跳至正文</a>${body}</body></html>`}
function nav(home=''){return `<header><a class="brand" href="${home||'#top'}">SPT Studio</a><div class="location">北京时间 / <time>UTC+8</time></div><nav>${btn(home+'#about','( 工作室 )')}${btn(home+'#services','( 制作方向 )')}</nav><a class="whitebtn" href="${home}#contact">合作简报</a></header>`}
const footer=`<footer><div><a href="#top">回到顶部 ↑</a><span>SPT Studio · 视觉制作</span><a href="#work">视觉习作 ↗</a></div><strong>SPT<span> STUDIO</span></strong></footer>`;
const panorama=(id,alt)=>`<figure class="panorama" data-parallax>${image(id,alt)}</figure>`;
function entries(rows){return '<div class="experience-list">'+rows.map(([mark,title,role,desc,date],i)=>`<article data-rise><span class="glyph g${i}">${mark}</span><div><h3>${title}</h3><small>${role}</small><p>${desc}</p></div><small>[ ${date} ]</small></article>`).join('')+'</div>'}
function quotes(list){return '<div class="quote-strip"><div class="quote-track">'+[false,true].map(clone=>'<div class="quote-cycle"'+(clone?' aria-hidden="true"':'')+'>'+list.map(([k,t,a])=>`<figure><div><b>${k}</b><small>[ SPT 手记 ]</small></div><blockquote>${t}</blockquote><figcaption>◉ &nbsp; ${a}</figcaption></figure>`).join('')+'</div>').join('')+'</div></div>'}
const casePath=id=>(id==='index'?'index-radio':id)+'.html';
const cards=works.map(([id,name,kind,desc],i)=>`<a class="project" href="${casePath(id)}" data-rise><div class="project-img">${image(id,desc)}<b>查看习作 ↗</b></div><div class="caption"><span>SPT / 概念习作<br><b>${name}</b></span><span>[ ${kind} ]</span><span>[ ${num(i)} ]</span></div></a>`).join('');
const home=`<div id="top"></div>${nav()}<main id="main">
<section class="hero pad"><div class="hero-title"><small><i class="dot"></i> 影像制作 · 分镜 · 动态图形</small><h1><span>SPT<span class="rings" aria-hidden="true"></span></span><span>Studio</span></h1><i class="orb" aria-hidden="true"></i></div>
<div class="hero-aside"><div class="mini-reel" aria-hidden="true">${['axis','signal','phase'].map(id=>image(id,'')).join('')}</div><p>从一张分镜开始，决定光从哪里来、镜头在哪里停。SPT Studio 用画面、文字和运动讲述故事。</p></div><a class="hero-link" href="#work">浏览六组概念习作</a></section>
<figure class="lead pad" data-parallax><div><img src="media/lead.webp" alt="夜色下的街道，冷色灯光沿路面展开" fetchpriority="high"></div><figcaption><span>光线观察 / 夜色中的街道</span><span>SPT Studio · 视觉手记</span></figcaption></figure>
<section class="section pad" id="work"><div class="section-head">${heading('视觉<br>习作')}<div>${tag('概念样片')}<p>六组为本网站制作的概念画面，分别观察空间、节奏、色彩与画幅。</p></div></div><div class="project-grid">${cards}</div></section>
<section class="section pad" id="about"><div class="section-head">${heading('关于 SPT Studio')}<a href="#contact" class="tag">整理合作简报 ↗</a></div><small>视觉构思 / 分镜设计 / 影像制作</small><div class="about-grid">${image('architecture','建筑转角的侧光构图示意')}<div><small>[ 工作室 ]</small><p class="large-copy">在 SPT Studio，一幅画面从几个具体问题开始：观众先看哪里？这个动作要留几拍？缩到手机上，主体还清楚吗？这些选择贯穿视觉构思、分镜和成片适配。</p><div class="lines">${['视觉构思','分镜设计','动态图形','画幅适配'].map((s,i)=>'<div>'+s+'<span>[ 0'+(i+1)+' ]</span></div>').join('')}</div><a class="whitebtn" href="profile.txt" download>下载工作室简介 ↓</a></div></div></section>
<div class="marks pad" aria-label="视觉习作索引"><b>SPT.</b><b>Frame</b><b>Light</b><b>Motion</b><b>Cut</b></div>
<section class="section pad method"><div class="center"><small>[ 幕后 ]</small>${heading('一组镜头的制作过程')}<small>从第一份简报到最后一次画幅检查</small></div><div class="method-grid"><div class="sticky-print">${steps.map((s,i)=>image(['tide','ridge','phase'][i],s[0]+' · 概念画面',i?'':'show')).join('')}</div><div>${steps.map(([name,desc,list],i)=>`<article class="step"><small>[ ${num(i)} ]</small><h3>${name}<i aria-hidden="true">✳</i></h3><p>${desc}</p><ul>${list.map(l=>'<li>'+l+'</li>').join('')}</ul></article>`).join('')}</div></div></section>
${panorama('type','SPT Studio 红白文字编排')}
<section class="section pad motivation"><div>${heading('画面怎么成立')}<small>从镜头里找答案</small></div><div><strong class="signature">SPT Studio</strong><p>在夜景里，灯牌往往先于人物吸引目光。拍之前先确定明暗关系，可以省去剪辑时反复寻找主体的时间。</p><p>当画面需要一句字幕，我们会先把它放进实际画幅，和镜头一起看一遍。</p><small>[ 构图手记 ]</small><blockquote>让观众在第一眼找到主体，在下一镜读懂动作。</blockquote></div></section>
<section class="section pad" id="services"><div class="section-head">${heading('制作方向')}${tag('工作室')}</div><div class="service-list">${services.map(([name,desc,id,more],i)=>`<details name="services" ${i===0?'open':''}><summary><span>✳ &nbsp; ${name}</span></summary><div class="service-body"><div><p>${desc}</p><small>[ 制作要点 ]</small><p>${more}</p><a class="whitebtn" href="#contact">合作简报 ↗</a></div>${image(id,name+' · 概念示意')}</div></details>`).join('')}</div><div class="stats">${[['06','视觉习作'],['03','制作阶段'],['04','制作方向'],['01','合作简报']].map(([n,t])=>'<div><b>'+n+'</b><small>[ '+t+' ]</small></div>').join('')}</div></section>
${panorama('city','城市街区摄影参考')}
<section class="section pad"><div class="section-head">${heading('镜头拆解')}<small>[ 构图练习 ]</small></div>${entries([["A","建立空间","远景","先给出地平线与主体的位置关系。","空间"],["✳","移近主体","中景","把观众的注意力从环境带到人物或物件。","主体"],["◒","观察变化","特写","让光线和表面质感接替叙述。","细节"],["▥","留出下一拍","空镜","在下一组动作前给画面留一点呼吸。","节奏"]])}</section>
<section class="section pad"><div class="section-head">${heading('画面检查表')}<small>[ 输出前 ]</small></div>${entries([["F","构图","Frame","缩小画面，确认第一眼看见的仍是主体。","01"],["L","光线","Light","留住暗部层次，再看高光是否过亮。","02"],["C","色彩","Colour","连续播放相邻镜头，检查色温跳变。","03"],["S","字幕","Subtitles","在手机上复核字号、断句和安全区。","04"]])}</section>
<section class="quotes section"><div class="center"><small>片场观察</small>${heading('SPT 创作手记')}<small>[ 构图、光线与剪辑 ]</small></div>${quotes(notes)}${quotes([...notes].reverse())}</section>
${panorama('phase','橙色圆标与深色唱片的平面构图')}
<section class="section pad" id="faq"><div class="section-head">${heading('合作<br>常见问题')}${tag('准备简报')}</div><div class="faq-list">${questions.map(([q,a],i)=>`<details name="faq" ${i===0?'open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<section class="contact section pad" id="contact"><div class="center">${heading('聊聊你的<br>下一支片')}<small>把想拍的内容、用途和预期档期写下来。</small><button class="whitebtn" id="brief-open">填写项目简报 ↗</button></div>${image('architecture','明暗交界处的建筑细部')}</section></main>${footer}
<dialog aria-labelledby="brief-title"><form><button class="close" type="button" aria-label="关闭">×</button><small>SPT Studio · 合作</small><h3 id="brief-title">项目简报</h3><label>项目名称<input name="project" required maxlength="100"></label><label>想拍什么、给谁看？<textarea name="idea" required maxlength="4000"></textarea></label><button class="whitebtn">保存简报 (.txt) ↓</button><p role="status"></p></form></dialog>`;
write('index.html',page('黑底动态影像作品集',home));
works.forEach(([id,name,kind,desc,story],i)=>{const next=works[(i+1)%works.length];write(casePath(id),page(name,`<div id="top"></div>${nav('index.html')}<main id="main" class="case pad"><a href="index.html#work">← 全部习作</a><small>[ 概念习作 ${num(i)} · ${kind} ]</small><h1>${name}</h1><p>${desc}</p>${image(id,name+' · 概念画面')}<div><h2>制作手记</h2><p>${story}</p></div><a class="whitebtn" href="${casePath(next[0])}">下一幅 / ${next[1]} →</a></main>`))});
write('profile.txt','SPT Studio｜视觉制作工作室\n\n制作方向：视觉构思、分镜设计、动态图形、影像与版本适配。\n合作简报可记录受众、发布位置、画幅和档期。\n网站的六组概念习作用于展示构图与镜头方法。\n');