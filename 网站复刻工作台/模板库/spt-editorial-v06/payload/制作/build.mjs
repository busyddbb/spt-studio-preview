import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../site/',import.meta.url));
const write=(p,v)=>{const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v)};
const films=JSON.parse(fs.readFileSync(new URL('./影片.json',import.meta.url),'utf8'));
const studies=films.map((f,i)=>({...f,id:String(i+1).padStart(2,'0'),filmId:f.id,i,theme:[f.category,f.name,f.intro]}));
const journal=films.map(f=>[f.name,f.note]);
const services=films.slice(0,6).map(f=>[f.kind,f.intro]);
const notes=films.flatMap(f=>[[f.name,f.intro],[f.kind,f.note]]);
const links=[['archive','Archive'],['practice','Practice'],['studio','Studio'],['journal','Journal'],['brief','Brief']];
const a=(p,t,c='')=>'<a class="'+c+'" href="@'+p+'">'+t+'</a>';
const nav=links.map(([p,t])=>a(p+'/index.html',t)).join('');
const lead=(t,c)=>'<header class="pagehead sky"><h1>'+t+'</h1><p>[ '+c+' ]</p></header>';
const title=(t,c)=>'<div class="title"><h2>'+t+'</h2><small>[ '+c+' ]</small></div>';
const section=(color,body)=>'<section class="chapter '+color+'">'+body+'</section>';
const band='<section class="contactband"><h2 class="bigtype">Start a scene.</h2><div class="stickers">'+a('brief/index.html','写下项目构想 ↗','sticker')+a('archive/index.html','翻阅作品','sticker')+'</div></section>';
function page(route,t,body){const pre='../'.repeat(route.split('/').length-1)||'./';write(route,('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+t+' · SPT Studio</title><link rel="icon" href="data:,"><link rel="stylesheet" href="@style.css"><script defer src="@app.js"></script></head><body id="top" class="'+(route==='index.html'?'home':'inside')+'"><a class="jump" href="#content">跳至正文</a><header class="head">'+a('index.html','SPT <small>Studio</small>','wordmark')+'<button class="toggle" aria-label="切换动效">动效 <b>ON</b></button><button class="hamb" aria-expanded="false" aria-controls="nav" aria-label="导航菜单">☰</button><nav id="nav">'+nav+'</nav></header><main id="content">'+body+'</main><footer class="foot"><nav>'+nav+'</nav><div class="footbrand">SPT Studio.</div><aside>'+a('privacy/index.html','隐私说明')+'<a href="#top">返回顶部 ↑</a></aside></footer></body></html>').replaceAll('="@','="'+pre))}
const cards=ws=>'<div class="cards">'+ws.map(w=>'<a class="card" data-kind="'+w.theme[0]+'" href="@archive/'+w.id+'/index.html"><img loading="lazy" src="@media/film-'+w.filmId+'.webp" width="800" height="520" alt="'+w.theme[1]+'作品"><h3>'+w.name+'</h3><small>'+w.theme[0]+' / '+w.id+'</small></a>').join('')+'</div>';
const rows=(list,url)=>'<div class="rows">'+list.map(([n,p],i)=>a(url(i),'<strong>'+n+'</strong><span>'+p+'</span><i aria-hidden="true">→</i>')).join('')+'</div>';
const wall='<section class="wall"><div class="wordwall">'+notes.map(([w,p],i)=>'<button data-word="'+i+'" data-copy="'+p+'">'+w+'</button>').join('')+'</div><dialog aria-labelledby="wordtitle"><small id="count"></small><h2 id="wordtitle"></h2><p id="story"></p><div class="modal-actions"><button data-step="-1">← 上一则</button><button data-close>合上</button><button data-step="1">下一则 →</button></div></dialog></section>';
const line=(word,cls,h,size,y)=>'<span class="hero-line '+cls+'"><svg aria-hidden="true" viewBox="0 0 1000 '+h+'"><text y="'+y+'" font-size="'+size+'" textLength="1000" lengthAdjust="spacingAndGlyphs">'+word+'</text></svg></span>';
const rings=Array.from({length:9},(_,i)=>{let d=43+i*56+i*i*3,w=508+d*2,h=756+d*2;return '<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="'+w/2+'" stroke-dasharray="'+(14+i*1.7)+' '+(6+i*.7)+'" vector-effect="non-scaling-stroke"/>'}).join('');
const hero='<section class="hero"><div class="oval"><svg aria-hidden="true" class="orbits" viewBox="-1300 -1300 2600 2600">'+rings+'</svg><img fetchpriority="high" src="@media/film-282.webp" width="508" height="756" alt="SPT 新中式女装影片剧照"><span class="autograph">Roll the<br>film!</span></div><h1 aria-label="Frame by frame · SPT Studio">'+line('Frame by frame','hello',200,205,158)+line('SPT STUDIO','nameplate',178,222,170)+'</h1></section>';
const ticker='<div class="ticker" aria-hidden="true"><div>'+('<span>分镜 ✦ 光影研究 ✦ 片场笔记 ✦ 海报印刷 ✦ 场景调度 ✦ 影像手记 ✦ </span>').repeat(2)+'</div></div>';
const gallery=section('sky',title('Archive','已发布影片')+cards(studies)+a('archive/index.html','全部八部正片 →','more'));
const serviceList=rows(services,i=>'practice/index.html#p'+i);
const articleList=n=>rows(journal.slice(0,n),i=>'journal/'+(i+1)+'/index.html');
const profile=section('night profile','<img src="@media/film-270.webp" alt="深圳城市形象片剧照"><div><h2 class="bigtype">Studio</h2><p>SPT Studio 是广州土司新媒体有限公司的创作团队。这里从八部公开发布的影片出发，翻阅城市影像、商业广告与动画。</p>'+a('studio/index.html','走进工作室 →','more')+'</div>');
const shutter = '<span aria-hidden="true" class="shutter">' + '<i></i>'.repeat(6) + '</span>';
const scenes = studies.slice(0,3);
const reel = `<section class="film" aria-labelledby="film-title">
  <div class="film-caption"><h2 id="film-title">Screening room</h2><span>作品放映室</span></div>
  <div class="film-grid">
    <div class="gate"><div class="film-screen">
      ${scenes.map((s,i)=>`<img ${i ? 'hidden ' : ''}loading="lazy" decoding="async" src="@media/film-${s.filmId}.webp" width="800" height="520" alt="${s.theme[1]}剧照" data-id="${s.id}" data-title="${s.name}" data-note="${s.theme[2]}" data-url="@archive/${s.id}/index.html">`).join('')}
      ${shutter}
    </div></div>
    <div class="film-info"><div aria-live="polite" aria-atomic="true">
      <div class="film-count"><strong>01</strong> / 03</div>
      <h3>${scenes[0].name}</h3><p>${scenes[0].theme[2]}</p></div>
      <a class="film-detail" href="@archive/01/index.html">阅读影片介绍 ↗</a>
      <div class="film-controls" hidden><button type="button" aria-label="上一幅">←</button><button type="button" aria-label="下一幅">→</button></div>
    </div>
  </div>
</section>`;
const headlines=notes.map(([name])=>name);
const typelines = Array.from({length:notes.length/2},(_,pair) => '<div class="type-pair">'+notes.slice(pair*2,pair*2+2).map(([,copy],j)=>{
  const id=pair*2+j, label=headlines[id], width=Math.round([...label].reduce((n,c)=>n+(c.charCodeAt(0)>255?100:55),0));
  return `<button data-word="${id}" data-copy="${copy}" aria-label="${label}"><svg viewBox="0 0 ${width} 112" aria-hidden="true"><text x="0" y="92" textLength="${width}" lengthAdjust="spacingAndGlyphs">${label}</text></svg></button>`;
}).join('')+'</div>').join('');
const scrollWall = wall.replace(/<div class="wordwall">.*?<\/div>/,'<div class="wordwall">'+typelines+'</div>');
const ribbons = ['分镜设计　✳　光影研究　✳　场景调度　✳　','Frame studies　✳　Art direction　✳　SPT Studio　✳　'].map(label =>
  '<div class="ribbon"><div class="ribbon-track">'+('<span>'+label.repeat(3)+'</span>').repeat(2)+'</div></div>').join('');
const archiveFilters = '<div class="home-filters" hidden>'+['全部','城市影像','商业广告','动画'].map((k,i)=>`<button data-home-kind="${k}" aria-pressed="${!i}">${k}</button>`).join('')+'<output>8 部</output></div>';
const archive = gallery.replace('<div class="cards">',archiveFilters+'<div class="cards">').replace('</section>','<details class="screening"><summary>打开作品放映室</summary>'+reel+'</details></section>');
const mosaic = '<div class="mosaic"><div class="mosaic-mask"><div class="mosaic-wall">'+Array.from({length:3},(_,row)=>{
  const strip=Array.from({length:4},(_,j)=>studies[(row*3+j)%studies.length]);
  return '<div class="mosaic-row">'+[...strip,...strip].map((w,i)=>`<button type="button" data-print="${w.id}" aria-label="放大《${w.name}》" ${i>3?'tabindex="-1" aria-hidden="true"':''}><img loading="lazy" src="@media/film-${w.filmId}.webp" alt="${w.name}" width="800" height="520"></button>`).join('')+'</div>';
}).join('')+'</div></div><button class="print-preview" hidden aria-label="收起放大图"><img alt=""></button></div>';
const about = profile.replace('<img src="@media/film-270.webp" alt="深圳城市形象片剧照">',mosaic);
const journalList = articleList(3).replace(/<a class="" href="@journal\/(\d+)\/index.html">/g,(tag,id)=>tag+`<img class="journal-thumb" loading="lazy" src="@media/film-${films[Number(id)-1].id}.webp" alt="" width="120" height="120">`);
const home = hero.replace('<span class="autograph">',shutter+'<span class="autograph">')+scrollWall+'<div class="ribbons" aria-hidden="true">'+ribbons+'</div>'+archive+section('night services',title('Practice','制作方向')+serviceList)+section('sky voices',title('Journal','影片导读')+journalList)+about+band;
page('index.html','首页',home);
const homeFile=path.join(root,'index.html');
const footSign='<div class="footbrand" aria-label="SPT Studio · Let’s shoot the next scene."><span>Let’s shoot</span><strong>the next</strong><span>scene.</span></div>';
write('index.html',fs.readFileSync(homeFile,'utf8').replace('</head>','<link rel="stylesheet" href="./scroll.css"><script defer src="./scroll.js"></script></head>').replace('<div class="footbrand">SPT Studio.</div>',footSign));
page('archive/index.html','作品目录',lead('Archive','八部已发布影片')+section('night','<div class="chips">'+['全部','城市影像','商业广告','动画'].map((k,i)=>'<button class="chip" data-filter="'+k+'" aria-pressed="'+(!i)+'">'+k+'</button>').join('')+'<button class="chip" data-view aria-pressed="false">列表视图</button></div>'+cards(studies)+'<button class="more" data-more>展开更多作品</button>')+band);
for(const w of studies)page('archive/'+w.id+'/index.html',w.name,lead(w.name,w.kind)+section('night detail','<video controls playsinline preload="none" poster="@media/film-'+w.filmId+'.webp" src="'+w.video+'" aria-label="'+w.name+' 正片"></video><div class="copy"><h2>影片看点</h2><p>'+w.intro+'</p><p>'+w.note+'</p><a class="more" href="'+w.source+'">查看原发布页 ↗</a></div>')+section('sky',title('Next films','继续放映')+cards([studies[(w.i+1)%studies.length],studies[(w.i+3)%studies.length]]))+band);
page('practice/index.html','制作方向',lead('Practice','六部影片里的制作方向')+services.map(([n,p],i)=>'<section id="p'+i+'" class="chapter split '+(i%2?'sky':'night')+'"><h2>'+n+'</h2><p>'+p+'</p></section>').join('')+section('acid','<div class="copy"><h2>从想法到画面</h2><p>需求简报 → 视觉方向 → 分镜草案 → 画面制作 → 版本核对</p><details><summary>如何准备参考？</summary><p>挑三张最接近目标的图，标出喜欢的光线、构图或节奏。</p></details><details><summary>如何确定尺寸？</summary><p>在分镜前确定主画幅，同时记录其他发布比例。</p></details></div>')+band);
page('studio/index.html','工作室',lead('Studio','工作台上的观察')+profile+section('acid',title('Principles','创作原则')+'<p>先确定要说什么，再决定怎么拍。让每个视觉选择都有可以指出的位置。</p>')+section('sky',title('Contact sheet','画面图集')+cards(studies.slice(3,7)))+wall+band);
page('journal/index.html','影片导读',lead('Journal','八篇作品导读')+section('night',articleList(8))+band);
journal.forEach(([n,p],i)=>page('journal/'+(i+1)+'/index.html',n,lead(n,'作品导读 / '+(i+1))+section('night split','<img src="@media/film-'+studies[i].filmId+'.webp" alt="'+studies[i].name+'"><div class="copy"><h2>从这一镜看起</h2><p>'+p+'</p>'+a('archive/'+studies[i].id+'/index.html','查看相关作品 →','more')+'</div>')+band));
page('brief/index.html','合作简报',lead('Brief','把想法整理成一页简报')+section('night','<form class="form"><p>填写后可核对并下载到本机。</p><label>称呼<input required name="称呼" maxlength="60" autocomplete="name"></label><label>项目类型<input required name="项目类型" maxlength="80"></label><label>创作需求<textarea required name="需求" maxlength="2400"></textarea></label><label>期望档期<input name="档期" maxlength="80"></label><button class="action" type="submit">核对简报 →</button></form><div class="form" data-confirm hidden><h2>核对简报</h2><p class="confirm-data"></p><button class="more" data-edit>返回修改</button> <button class="action" data-save>下载简报</button><p role="status"></p></div>'));
page('privacy/index.html','隐私说明',lead('Privacy','预览站使用说明')+section('night','<div class="copy"><h2>本机处理</h2><p>简报在当前页面生成。刷新页面会清空填写内容。</p><p>动效偏好保存在当前浏览器。站点托管服务可能记录访问请求。</p></div>'));
