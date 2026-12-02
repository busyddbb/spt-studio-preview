import fs from 'node:fs';
const dir=new URL('./site/',import.meta.url);
const write=(name,text)=>fs.writeFileSync(new URL(name,dir),text);
const works=[
  [
    "tide",
    "退潮之前",
    "影像构图",
    "把海平线压低，给天光留出半幅画面。",
    "以横向浪线连接近景与远景，保留竖版裁切的视觉重心。"
  ],
  [
    "signal",
    "调频时刻",
    "动态图形",
    "用刻度、旋钮与数字组成一张声音海报。",
    "按固定间距重复刻度，用标记位置形成节奏变化。"
  ],
  [
    "axis",
    "转角采光",
    "空间分镜",
    "沿建筑转角寻找明暗分界线。",
    "沿外墙转折组织明暗层次，将视线引向画面深处。"
  ],
  [
    "ridge",
    "山线之间",
    "视觉开发",
    "用五层色阶画出峰线的前后距离。",
    "由远及近逐层加深色阶，使山脊在小画幅中仍可辨识。"
  ],
  [
    "night",
    "夜班街口",
    "色彩研究",
    "观察街灯在湿路面留下的第二道光。",
    "保留湿地反光的纵深，避开高亮区域排布字幕。"
  ],
  [
    "phase",
    "偏心唱针",
    "平面编排",
    "把唱片沟槽、圆心与标题放在同一组轴线上。",
    "以橙色圆标稳定重心，用偏轴标题打破唱片的对称构图。"
  ]
];
const steps = [
  ['创意简报', '确认受众、传播目标与主画幅。'],
  ['分镜预演', '用关键帧校准景别、视线与剪辑节奏。'],
  ['成片审校', '逐版核对声画同步、字幕安全区与输出规格。']
];
const services = [
  ['视觉开发', '以色彩脚本和关键画面确定视觉方向。', 'tide'],
  ['分镜设计', '用分镜表明确机位、景别与镜头衔接。', 'ridge'],
  ['动态图形', '为图形和文字设计动作曲线与节拍。', 'signal'],
  ['画幅适配', '按发布渠道调整裁切、字幕位置与片长。', 'night']
];
const questions = [
  ['简报内容', '请列明受众、用途、核心信息和预期档期。'],
  ['参考素材', '请在参考图旁标注要保留的光线、构图或运动方式。'],
  ['画幅规格', '分镜阶段确定主画幅，同时预留横竖版裁切空间。'],
  ['修改反馈', '以时间码标记镜头，并写明具体调整。']
];
const notes = [
  ['画面构图', '用主体与边框的距离控制视觉重心。'],
  ['光比控制', '用明暗反差引导观众视线。'],
  ['动作衔接', '沿用上一镜的运动方向，让剪切更自然。'],
  ['色彩分级', '为主体保留最高的局部明度。']
];
const num=i=>String(i+1).padStart(2,'0');
const image=(id,alt,cls='')=>`<img class="${cls}" src="media/${id}.webp" alt="${alt}" decoding="async" loading="lazy">`;
const btn=(href,label)=>`<a class="roll" href="${href}"><span>${label}</span></a>`;
const heading=text=>`<h2 data-rise>${text}</h2>`;
function page(title,body){return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000"><title>${title} · SPT Studio</title><link rel="icon" href="data:,"><link rel="stylesheet" href="style.css"><script src="vendor/lenis.min.js" defer></script><script src="app.js" defer></script></head><body><a class="skip" href="#main">跳至正文</a>${body}</body></html>`}
function nav(home=''){return `<header><a class="brand" href="${home||'#top'}">SPT Studio</a><div class="location">北京时间 / <time>UTC+8</time></div><nav>${btn(home+'#about','工作室')}${btn(home+'#services','制作服务')}</nav><a class="whitebtn" href="${home}#contact">合作简报</a></header>`}
const footer=`<footer><div><a href="#top">回到顶部 ↑</a><span>SPT Studio · 视觉制作</span><a href="#work">视觉习作 ↗</a></div><strong>SPT<span> STUDIO</span></strong></footer>`;
const panorama=(id,alt)=>`<figure class="panorama" data-parallax>${image(id,alt)}</figure>`;
function notesStrip(items) {
  const cycle = hidden => '<div class="quote-cycle"' + (hidden ? ' aria-hidden="true"' : '') + '>' +
    items.map(([title, text]) => '<figure><h3>'+title+'</h3><blockquote>'+text+'</blockquote></figure>').join('') + '</div>';
  return '<div class="quote-strip"><div class="quote-track">'+cycle(false)+cycle(true)+'</div></div>';
}
const casePath=id=>(id==='index'?'index-radio':id)+'.html';
const cards=works.map(([id,name,kind,desc])=>`<a class="project" href="${casePath(id)}"><div class="project-img">${image(id,desc)}<b>查看习作 ↗</b></div><div class="caption"><b>${name}</b><span>${kind}</span></div></a>`).join('');
const home=`<div id="top"></div>${nav()}<main id="main">
<section class="cut-sequence" aria-label="剪辑序列">
<div class="cut-screen">
<div class="cut-images" aria-hidden="true">
<img src="media/lead.webp" fetchpriority="high" alt="">
<img class="cut-two" src="media/architecture.webp" alt="">
<img class="cut-three" src="media/city.webp" alt="">
</div>
<div class="cut-shade"></div>
<div class="cut-type">
<p>影像制作 <i></i> 分镜设计 <i></i> 动态图形</p>
<h1>SPT <em>Studio</em></h1>
</div>
<div class="cut-foot"><div class="cut-caption"><span class="cut-count">01 / 03</span><span class="cut-name">夜行街景</span></div><a href="#work">浏览六组习作 <span aria-hidden="true">↘</span></a></div>
<div class="cut-meter" aria-hidden="true"><i></i></div>
</div>
</section>
<section class="section pad" id="work"><div class="section-head">${heading('概念习作')}<small>六组视觉研究</small></div><div class="project-grid">${cards}</div></section>
<section class="section pad" id="about"><div class="about-grid">${image('architecture','建筑外立面的明暗分区')}<div>${heading('工作室')}<p class="large-copy">SPT Studio 以分镜、光色和动态图形开展影像设计。</p><a class="whitebtn" href="profile.txt" download>下载工作室简介 ↓</a></div></div></section>
<section class="section pad method"><div class="center">${heading('制作流程')}</div><div class="method-grid"><div class="sticky-print">${steps.map((s,i)=>image(['tide','ridge','phase'][i],s[0]+' · 概念画面',i?'':'show')).join('')}</div><div>${steps.map(([name,desc],i)=>`<article class="step"><small>${num(i)} / 03</small><h3>${name}</h3><p>${desc}</p></article>`).join('')}</div></div></section>
${panorama('type','红白动感字体编排')}
<section class="section pad" id="services"><div class="section-head">${heading('制作服务')}</div><div class="service-list">${services.map(([name,desc,id],i)=>`<details name="services" ${i===0?'open':''}><summary>${name}</summary><div class="service-body"><p>${desc}</p>${image(id,name+' · 视觉示例')}</div></details>`).join('')}</div></section>
<section class="quotes section"><div class="center">${heading('镜头手记')}</div>${notesStrip(notes)}</section>
<section class="section pad" id="faq"><div class="section-head">${heading('合作须知')}</div><div class="faq-list">${questions.map(([q,a],i)=>`<details name="faq" ${i===0?'open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<section class="contact section pad" id="contact"><div class="center">${heading('项目洽谈')}<p>填写项目目标与交付需求，生成可下载的制作简报。</p><button class="whitebtn" id="brief-open">填写制作简报 ↗</button></div>${image('architecture','建筑转角与侧光')}</section></main>${footer}
<dialog aria-labelledby="brief-title"><form><button class="close" type="button" aria-label="关闭">×</button><h3 id="brief-title">项目简报</h3><label>项目名称<input name="project" required maxlength="100"></label><label>项目目标与受众<textarea name="idea" required maxlength="4000"></textarea></label><button class="whitebtn">下载简报 (.txt) ↓</button><p role="status"></p></form></dialog>`;
write('index.html',page('宽银幕剪辑作品集',home));
works.forEach(([id,name,kind,desc,story],i)=>{const next=works[(i+1)%works.length];write(casePath(id),page(name,`<div id="top"></div>${nav('index.html')}<main id="main" class="case pad"><a href="index.html#work">← 全部习作</a><small>[ 概念习作 ${num(i)} · ${kind} ]</small><h1>${name}</h1><p>${desc}</p>${image(id,name+' · 概念画面')}<div><h2>制作要点</h2><p>${story}</p></div><a class="whitebtn" href="${casePath(next[0])}">下一组习作 / ${next[1]} →</a></main>`))});
write('profile.txt','SPT Studio｜视觉制作工作室\n\n制作服务：视觉开发、分镜设计、动态图形、多画幅交付。\n合作简报可记录受众、发布位置、画幅和档期。\n网站的六组概念习作用于展示构图与镜头方法。\n');