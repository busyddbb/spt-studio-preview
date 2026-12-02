import fs from 'node:fs';
const dir=new URL('./site/',import.meta.url);
const write=(name,text)=>fs.writeFileSync(new URL(name,dir),text);
const films=JSON.parse(fs.readFileSync(new URL('./制作/影片.json',import.meta.url),'utf8'));
const works=films.map(f=>['film-'+f.id,f.name,f.kind,f.intro,f.note]);
const steps = [
  ['创意简报', '确认受众、传播目标与主画幅。'],
  ['分镜预演', '用关键帧校准景别、视线与剪辑节奏。'],
  ['成片审校', '逐版核对声画同步、字幕安全区与输出规格。']
];
const services = [
  [
    "城市形象片",
    "从渔村到国际港口，影片用城市面貌的变化讲述深圳的发展。",
    "film-270"
  ],
  [
    "品牌剧情广告",
    "古装人物在生活化的喜剧情境中遇到问题，故事随后转入管道产品展示。",
    "film-271"
  ],
  [
    "服装时尚片",
    "AI 模特穿行于园林和古典建筑之间，依次展示多套新中式服饰。",
    "film-282"
  ],
  [
    "IP 动画",
    "日丰安全卫士化身 Q 版角色，用舞步和多人齐舞呈现品牌 IP。",
    "film-268"
  ]
];
const questions = [
  ['简报内容', '请列明受众、用途、核心信息和预期档期。'],
  ['参考素材', '请在参考图旁标注要保留的光线、构图或运动方式。'],
  ['画幅规格', '分镜阶段确定主画幅，同时预留横竖版裁切空间。'],
  ['修改反馈', '以时间码标记镜头，并写明具体调整。']
];
const notes = films.slice(0,4).map(f=>[f.name,f.note]);
const num=i=>String(i+1).padStart(2,'0');
const image=(id,alt,cls='')=>`<img class="${cls}" src="media/${id}.webp" alt="${alt}" decoding="async" loading="lazy">`;
const btn=(href,label)=>`<a class="roll" href="${href}"><span>${label}</span></a>`;
const heading=text=>`<h2 data-rise>${text}</h2>`;
function page(title,body){return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000"><title>${title} · SPT Studio</title><link rel="icon" href="data:,"><link rel="stylesheet" href="style.css"><script src="vendor/lenis.min.js" defer></script><script src="app.js" defer></script></head><body><a class="skip" href="#main">跳至正文</a>${body}</body></html>`}
function nav(home=''){return `<header><a class="brand" href="${home||'#top'}">SPT Studio</a><div class="location">北京时间 / <time>UTC+8</time></div><nav>${btn(home+'#about','工作室')}${btn(home+'#services','制作服务')}</nav><a class="whitebtn" href="${home}#contact">合作简报</a></header>`}
const footer=`<footer><div><a href="#top">回到顶部 ↑</a><span>SPT Studio · 视觉制作</span><a href="#work">影像作品 ↗</a></div><strong>SPT<span> STUDIO</span></strong></footer>`;
const panorama=(id,alt)=>`<figure class="panorama" data-parallax>${image(id,alt)}</figure>`;
function notesStrip(items) {
  const cycle = hidden => '<div class="quote-cycle"' + (hidden ? ' aria-hidden="true"' : '') + '>' +
    items.map(([title, text]) => '<figure><h3>'+title+'</h3><blockquote>'+text+'</blockquote></figure>').join('') + '</div>';
  return '<div class="quote-strip"><div class="quote-track">'+cycle(false)+cycle(true)+'</div></div>';
}
const casePath=id=>(id==='index'?'index-radio':id)+'.html';
const cards=works.map(([id,name,kind,desc])=>`<a class="project" href="${casePath(id)}"><div class="project-img">${image(id,desc)}<b>观看正片 ↗</b></div><div class="caption"><b>${name}</b><span>${kind}</span></div></a>`).join('');
const home=`<div id="top"></div>${nav()}<main id="main">
<section class="cut-sequence" aria-label="剪辑序列">
<div class="cut-screen">
<div class="cut-images" aria-hidden="true">
<img src="media/film-270.webp" fetchpriority="high" alt="">
<img class="cut-two" src="media/film-269.webp" alt="">
<img class="cut-three" src="media/film-282.webp" alt="">
</div>
<div class="cut-shade"></div>
<div class="cut-type">
<p>影像制作 <i></i> 分镜设计 <i></i> 动态图形</p>
<h1>SPT <em>Studio</em></h1>
</div>
<div class="cut-foot"><div class="cut-caption"><span class="cut-count">01 / 03</span><span class="cut-name">从渔火到世界之城</span></div><a href="#work">浏览八部作品 <span aria-hidden="true">↘</span></a></div>
<div class="cut-meter" aria-hidden="true"><i></i></div>
</div>
</section>
<section class="section pad" id="work"><div class="section-head">${heading('已发布作品')}<small>八部已发布影片</small></div><div class="project-grid">${cards}</div></section>
<section class="section pad" id="about"><div class="about-grid">${image('film-267','卫浴产品广告剧照')}<div>${heading('工作室')}<p class="large-copy">广州土司新媒体有限公司以 SPT Studio 名义制作商业影像与 AIGC 内容。这里收录城市形象片、品牌广告、服装时尚片和国风动画。</p><a class="whitebtn" href="profile.txt" download>下载工作室简介 ↓</a></div></div></section>
<section class="section pad method"><div class="center">${heading('制作流程')}</div><div class="method-grid"><div class="sticky-print">${steps.map((s,i)=>image(['film-269','film-271','film-268'][i],s[0]+' · 影片剧照',i?'':'show')).join('')}</div><div>${steps.map(([name,desc],i)=>`<article class="step"><small>${num(i)} / 03</small><h3>${name}</h3><p>${desc}</p></article>`).join('')}</div></div></section>
${panorama('film-343','《巧娘》下集剧照')}
<section class="section pad" id="services"><div class="section-head">${heading('制作服务')}</div><div class="service-list">${services.map(([name,desc,id],i)=>`<details name="services" ${i===0?'open':''}><summary>${name}</summary><div class="service-body"><p>${desc}</p>${image(id,name+' · 视觉示例')}</div></details>`).join('')}</div></section>
<section class="quotes section"><div class="center">${heading('镜头手记')}</div>${notesStrip(notes)}</section>
<section class="section pad" id="faq"><div class="section-head">${heading('合作须知')}</div><div class="faq-list">${questions.map(([q,a],i)=>`<details name="faq" ${i===0?'open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<section class="contact section pad" id="contact"><div class="center">${heading('项目洽谈')}<p>填写项目目标与交付需求，生成可下载的制作简报。</p><button class="whitebtn" id="brief-open">填写制作简报 ↗</button></div>${image('film-282','新中式女装剧照')}</section></main>${footer}
<dialog aria-labelledby="brief-title"><form><button class="close" type="button" aria-label="关闭">×</button><h3 id="brief-title">项目简报</h3><label>项目名称<input name="project" required maxlength="100"></label><label>项目目标与受众<textarea name="idea" required maxlength="4000"></textarea></label><button class="whitebtn">下载简报 (.txt) ↓</button><p role="status"></p></form></dialog>`;
write('index.html',page('宽银幕剪辑作品集',home));
works.forEach(([id,name,kind,desc,story],i)=>{const next=works[(i+1)%works.length];write(casePath(id),page(name,`<div id="top"></div>${nav('index.html')}<main id="main" class="case pad"><a href="index.html#work">← 全部作品</a><small>[ 公开作品 ${num(i)} · ${kind} ]</small><h1>${name}</h1><p>${desc}</p><video controls playsinline preload="none" poster="media/${id}.webp" src="${films[i].video}" aria-label="${name} 正片"></video><div><h2>影片看点</h2><p>${story}</p><a class="whitebtn" href="${films[i].source}">原发布页 ↗</a></div><a class="whitebtn" href="${casePath(next[0])}">下一部作品 / ${next[1]} →</a></main>`))});
write('profile.txt','SPT Studio｜广州土司新媒体有限公司\n\n城市形象片、品牌剧情广告、新中式服装与国风动画。\n\n'+films.map(f=>f.name+' · '+f.source).join('\n')+'\n');