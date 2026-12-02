import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync} from 'node:zlib';
const root=fileURLToPath(new URL('../site/',import.meta.url));
const write=(p,v)=>{const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v)};
const names=['潮汐之前','蓝调收音机','温室日记','山脊来信','夜航码头','柑橘唱片','港口慢拍','频率之间','叶片标本','分水岭','月下放映','酸橙电台','白昼海图','空白磁带','兰房札记','远山回声','灯塔以南','桃色频谱','暗潮拂晓','调频星期天','野花坐标','谷口晨雾','桥上夜风','红釉唱针','礁石之眼','便携声场','无人花园','雪线以外','末班渡轮','日落果园'];
const themes=[
 ['海报','海平面','把水平线压低，让天空的面积决定画面呼吸。用三层浪线试验前景与远景的间距。'],
 ['物件','模拟电台','刻度的疏密决定读数速度。圆形旋钮和直线标尺共用一条水平轴。'],
 ['海报','植物标本','沿一条主茎排叶，叶片只改变角度和比例，让生长感来自重复中的差异。'],
 ['影像','山线','从近景的暗坡到远处的冷山，靠遮挡和色差分开三个空间层次。'],
 ['影像','港区建筑','把港口的窗灯拆成节拍。远处的塔比近景更平静，视线最后停在屋顶。'],
 ['物件','唱片标签','用果实横截面构成唱片圆标，转动的意象来自偏心排列的细线。']
];
const studies=names.map((name,i)=>({name,id:String(i+1).padStart(2,'0'),i,theme:themes[i%6],set:Math.floor(i/6)}));
const notes=[
 ['画幅','在两条黑边之间调整主体位置，让边缘也参与叙事。'],['留白','先定空白的形状，再放入主体。'],['Soft Light','用大面积的侧光拉开明暗之间的距离。'],['转场','让前后两帧共享一个轮廓，切换会更自然。'],['颗粒','把细点压进底色，拉近屏幕与纸面的距离。'],['Frame','先试横幅，再检查竖幅里还剩什么。'],['色温','让高光偏暖、影子偏冷，画面会显得更深。'],['调色台','用中性灰检查两组颜色的相对亮度。'],['Cut','在动作结束之前切开，为想象留一拍。'],['轮廓','缩到指甲大小仍认得出来，轮廓才算成立。'],['重心','偏移半个字宽，就能改变整张图的方向感。'],['折射','用错位色带记录玻璃边缘的光。'],['Focus','让最清晰的那条边只出现一次。'],['声音','把听见的节律译成画面的疏密。'],['硫酸纸','叠加两张半透明纸，寻找第三种颜色。'],['阴影','硬边和软边的交界可以提示距离。'],['Take Two','换一个角度，再拍一次同一件小事。'],['场记','记录每个选择，便于回到上一次构图。'],['显影','分开处理轮廓、纹理与最后的反差。'],['放映','在小屏上重新审视成片的第一秒。']
];
const services=[['视觉构思','把项目整理成一组可以讨论的视觉方向。'],['分镜设计','用镜头次序建立故事的起点、转折与结束。'],['动态图形','将形状、色彩与时间放在同一个节奏里。'],['品牌影像','从物件与人物的关系出发，组织品牌叙事。'],['图形编排','在印刷与屏幕之间建立一致的画面秩序。'],['版本适配','为横屏和竖屏调整裁切、节奏与文字区域。']];
const journal=[['为什么先画海平面？','海平面既是地平线，也是画面的时间轴。先摆好它，天空和浪的空间才有尺度。'],['怎么让静物有声音？','用重复的刻度、旋钮和留白表现节拍，观众会在安静的图形之间读到快慢。'],['叶子的方向从哪里来？','先确定光落下的位置，再让每片叶子朝不同角度承接亮面。'],['两座山怎样分出距离？','让远山降低饱和度，把最近一层的坡面压暗，层次自然分开。'],['港口的夜色怎样组织？','从一个亮窗起笔，用几处克制的暖点把空间连起来。'],['一张唱片怎么画？','由圆心决定尺度，再用偏心的印刷纹路留下微小的不稳定感。'],['如何决定镜头结束？','当观众已经读懂主体，又还没看够时，试着把画面切掉。']];
const palettes=[['#f0ba77','#16434b','#df503b','#f5e9c5'],['#a6bac7','#192e4c','#d98b56','#f7e3bc'],['#d8ddba','#2f513c','#a74639','#f5d6a6'],['#dfb2ad','#333f58','#d85a3f','#f1dbae'],['#b1c5cb','#18324c','#dd9c4d','#f7eac8']];
function graphic(w){
const [bg,ink,accent,paper]=palettes[(w.set+w.i%6)%5];const z=w.set*13,kind=w.i%6;
const shapes=[
'<circle cx="'+(555-z)+'" cy="172" r="94" fill="'+accent+'"/><path fill="'+ink+'" d="M0 379q120-90 248-45t245-28 310-38v252H0z"/>'+Array.from({length:9},(_,i)=>'<path d="M-20 '+(354+i*22)+'q105-45 216 0t213 0 217-5 202-9" stroke="'+paper+'" stroke-width="3" fill="none"/>').join(''),
'<g transform="rotate('+(-9+w.set*4)+' 400 270)"><rect x="105" y="148" width="590" height="252" rx="32" fill="'+ink+'"/><rect x="140" y="183" width="520" height="64" rx="5" fill="'+paper+'"/>'+Array.from({length:42},(_,i)=>'<path d="M'+(149+12*i)+' 195v'+(i%5?15:37)+'" stroke="'+ink+'" stroke-width="2"/>').join('')+'<path d="M'+(252+z*3)+' 182v66" stroke="'+accent+'" stroke-width="9"/><rect x="145" y="278" width="340" height="80" fill="url(#lines)"/><circle cx="579" cy="314" r="43" fill="'+accent+'"/></g>',
'<g transform="rotate('+(-19+w.set*6)+' 405 248)"><path d="M410 530Q359 230 456 35" fill="none" stroke="'+ink+'" stroke-width="10"/>'+Array.from({length:9},(_,i)=>'<ellipse cx="'+(i%2?459:342)+'" cy="'+(75+i*45)+'" rx="78" ry="25" transform="rotate('+(i%2?-32:34)+' '+(i%2?459:342)+' '+(75+i*45)+')" fill="'+(i%3?ink:accent)+'"/>').join('')+'</g>',
'<circle cx="'+(549-z)+'" cy="155" r="68" fill="'+paper+'"/><path d="M0 415l200-202 96 94 172-198 332 300v111H0z" fill="'+accent+'"/><path d="M0 488l268-257 91 108 85-46 356 132v95H0z" fill="'+ink+'"/><path d="M0 471l192-134 92 28 90-31" fill="none" stroke="'+paper+'" stroke-width="3"/>',
'<circle cx="555" cy="129" r="68" fill="'+paper+'"/>'+Array.from({length:9},(_,i)=>{let h=84+(i*77+z*4)%205;return '<rect x="'+(i*96-15)+'" y="'+(475-h)+'" width="'+(66+i%3*12)+'" height="'+h+'" fill="'+ink+'"/><path d="M'+(i*96+1)+' '+(495-h)+'h32m-32 18h25" stroke="'+accent+'" stroke-width="6"/>'}).join('')+'<path d="M0 439h800v81H0z" fill="'+ink+'"/>',
'<g transform="translate('+(390+z)+' 290) rotate(-21)"><circle r="228" fill="'+ink+'"/>'+Array.from({length:14},(_,i)=>'<circle r="'+(215-i*7)+'" fill="none" stroke="'+paper+'" opacity=".44"/>').join('')+'<circle r="98" fill="'+accent+'"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+')" d="M5-14 13-79q21 3 33 17z" fill="'+paper+'"/>').join('')+'<circle r="7" fill="'+ink+'"/></g>'
];return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520"><defs><pattern id="lines" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0v8" stroke="'+paper+'" stroke-width="4"/></pattern></defs><rect width="800" height="520" fill="'+bg+'"/>'+shapes[kind]+'<text x="32" y="50" font-family="Arial,sans-serif" font-size="19" fill="'+ink+'" letter-spacing="4">FRAME STUDY / '+w.id+'</text></svg>'}
function grain(){const n=72,buf=Buffer.alloc((n+1)*n);let seed=131;for(let y=0;y<n;y++)for(let x=1;x<=n;x++){seed=(1664525*seed+1013904223)>>>0;buf[y*(n+1)+x]=97+(seed>>>24)*.245}const chunk=(name,data)=>{const b=Buffer.concat([Buffer.from(name),data]);let crc=-1;for(const c of b){crc^=c;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}const h=Buffer.alloc(4),t=Buffer.alloc(4);h.writeUInt32BE(data.length);t.writeUInt32BE((crc^-1)>>>0);return Buffer.concat([h,b,t])};const ih=Buffer.alloc(13);ih.writeUInt32BE(n);ih.writeUInt32BE(n,4);ih[8]=8;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(buf)),chunk('IEND',Buffer.alloc(0))])}
write('media/grain.png',grain());studies.forEach(w=>write('media/study-'+w.id+'.svg',graphic(w)));

const links=[['archive','Archive'],['practice','Practice'],['studio','Studio'],['journal','Journal'],['brief','Brief']];
const a=(p,t,c='')=>'<a class="'+c+'" href="@'+p+'">'+t+'</a>';
const nav=links.map(([p,t])=>a(p+'/index.html',t)).join('');
const lead=(t,c)=>'<header class="pagehead sky"><h1>'+t+'</h1><p>[ '+c+' ]</p></header>';
const title=(t,c)=>'<div class="title"><h2>'+t+'</h2><small>[ '+c+' ]</small></div>';
const section=(color,body)=>'<section class="chapter '+color+'">'+body+'</section>';
const band='<section class="contactband"><h2 class="bigtype">Start a scene.</h2><div class="stickers">'+a('brief/index.html','写下项目构想 ↗','sticker')+a('archive/index.html','翻阅习作','sticker')+'</div></section>';
function page(route,t,body){const pre='../'.repeat(route.split('/').length-1)||'./';write(route,('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+t+' · SPT Studio</title><link rel="icon" href="data:,"><link rel="stylesheet" href="@style.css"><script defer src="@app.js"></script></head><body id="top" class="'+(route==='index.html'?'home':'inside')+'"><a class="jump" href="#content">跳至正文</a><header class="head">'+a('index.html','SPT <small>Studio</small>','wordmark')+'<button class="toggle" aria-label="切换动效">动效 <b>ON</b></button><button class="hamb" aria-expanded="false" aria-controls="nav" aria-label="导航菜单">☰</button><nav id="nav">'+nav+'</nav></header><main id="content">'+body+'</main><footer class="foot"><nav>'+nav+'</nav><div class="footbrand">SPT Studio.</div><aside>'+a('privacy/index.html','隐私说明')+'<a href="#top">返回顶部 ↑</a></aside></footer></body></html>').replaceAll('="@','="'+pre))}
const cards=ws=>'<div class="cards">'+ws.map(w=>'<a class="card" data-kind="'+w.theme[0]+'" href="@archive/'+w.id+'/index.html"><img loading="lazy" src="@media/study-'+w.id+'.svg" width="800" height="520" alt="'+w.theme[1]+'习作"><h3>'+w.name+'</h3><small>'+w.theme[0]+' / '+w.id+'</small></a>').join('')+'</div>';
const rows=(list,url)=>'<div class="rows">'+list.map(([n,p],i)=>a(url(i),'<strong>'+n+'</strong><span>'+p+'</span><i aria-hidden="true">→</i>')).join('')+'</div>';
const wall='<section class="wall"><div class="wordwall">'+notes.map(([w,p],i)=>'<button data-word="'+i+'" data-copy="'+p+'">'+w+'</button>').join('')+'</div><dialog aria-labelledby="wordtitle"><small id="count"></small><h2 id="wordtitle"></h2><p id="story"></p><div class="modal-actions"><button data-step="-1">← 上一则</button><button data-close>合上</button><button data-step="1">下一则 →</button></div></dialog></section>';
const line=(word,cls,h,size,y)=>'<span class="hero-line '+cls+'"><svg aria-hidden="true" viewBox="0 0 1000 '+h+'"><text y="'+y+'" font-size="'+size+'" textLength="1000" lengthAdjust="spacingAndGlyphs">'+word+'</text></svg></span>';
const rings=Array.from({length:9},(_,i)=>{let d=43+i*56+i*i*3,w=508+d*2,h=756+d*2;return '<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="'+w/2+'" stroke-dasharray="'+(14+i*1.7)+' '+(6+i*.7)+'" vector-effect="non-scaling-stroke"/>'}).join('');
const hero='<section class="hero"><div class="oval"><svg aria-hidden="true" class="orbits" viewBox="-1300 -1300 2600 2600">'+rings+'</svg><img fetchpriority="high" src="@media/camera.svg" width="508" height="756" alt="朱红色底上的双片盘摄影机半调插画"><span class="autograph">Roll the<br>film!</span></div><h1 aria-label="Frame by frame · SPT Studio">'+line('Frame by frame','hello',200,205,158)+line('SPT STUDIO','nameplate',178,222,170)+'</h1></section>';
const ticker='<div class="ticker" aria-hidden="true"><div>'+('<span>分镜 ✦ 光影研究 ✦ 片场笔记 ✦ 海报印刷 ✦ 场景调度 ✦ 影像手记 ✦ </span>').repeat(2)+'</div></div>';
const gallery=section('sky',title('Archive','视觉习作')+cards(studies.slice(0,6))+a('archive/index.html','全部三十件习作 →','more'));
const serviceList=rows(services,i=>'practice/index.html#p'+i);
const articleList=n=>rows(journal.slice(0,n),i=>'journal/'+(i+1)+'/index.html');
const profile=section('night profile','<img src="@media/camera.svg" alt="摄影机插画"><div><h2 class="bigtype">Studio</h2><p>从一件物品开始，寻找它在画面里的位置。</p>'+a('studio/index.html','走进工作室 →','more')+'</div>');
const shutter = '<span aria-hidden="true" class="shutter">' + '<i></i>'.repeat(6) + '</span>';
const scenes = studies.slice(0,3);
const reel = `<section class="film" aria-labelledby="film-title">
  <div class="film-caption"><h2 id="film-title">Screening room</h2><span>习作放映室</span></div>
  <div class="film-grid">
    <div class="gate"><div class="film-screen">
      ${scenes.map((s,i)=>`<img ${i ? 'hidden ' : ''}loading="lazy" decoding="async" src="@media/study-${s.id}.svg" width="800" height="520" alt="${s.theme[1]}图形习作" data-id="${s.id}" data-title="${s.name}" data-note="${s.theme[2]}" data-url="@archive/${s.id}/index.html">`).join('')}
      ${shutter}
    </div></div>
    <div class="film-info"><div aria-live="polite" aria-atomic="true">
      <div class="film-count"><strong>01</strong> / 03</div>
      <h3>${scenes[0].name}</h3><p>${scenes[0].theme[2]}</p></div>
      <a class="film-detail" href="@archive/01/index.html">阅读构图手记 ↗</a>
      <div class="film-controls" hidden><button type="button" aria-label="上一幅">←</button><button type="button" aria-label="下一幅">→</button></div>
    </div>
  </div>
</section>`;
const headlines=['画幅之外','留白有声','Soft Light','让镜头转场','颗粒可见','Frame by frame','冷暖之间','片场调色台','Cut!','看见轮廓','移动重心','穿过折射','Focus','听见画面','两张硫酸纸','阴影有多深','Take Two','写给场记','慢慢显影','开始放映'];
const typelines = Array.from({length:10},(_,pair) => '<div class="type-pair">'+notes.slice(pair*2,pair*2+2).map(([,copy],j)=>{
  const id=pair*2+j, label=headlines[id], width=Math.round([...label].reduce((n,c)=>n+(c.charCodeAt(0)>255?100:55),0));
  return `<button data-word="${id}" data-copy="${copy}" aria-label="${label}"><svg viewBox="0 0 ${width} 112" aria-hidden="true"><text x="0" y="92" textLength="${width}" lengthAdjust="spacingAndGlyphs">${label}</text></svg></button>`;
}).join('')+'</div>').join('');
const scrollWall = wall.replace(/<div class="wordwall">.*?<\/div>/,'<div class="wordwall">'+typelines+'</div>');
const ribbons = ['分镜设计　✳　光影研究　✳　场景调度　✳　','Frame studies　✳　Art direction　✳　SPT Studio　✳　'].map(label =>
  '<div class="ribbon"><div class="ribbon-track">'+('<span>'+label.repeat(3)+'</span>').repeat(2)+'</div></div>').join('');
const archiveFilters = '<div class="home-filters" hidden>'+['全部','海报','物件','影像'].map((k,i)=>`<button data-home-kind="${k}" aria-pressed="${!i}">${k}</button>`).join('')+'<output>6 件</output></div>';
const archive = gallery.replace('<div class="cards">',archiveFilters+'<div class="cards">').replace('</section>','<details class="screening"><summary>打开习作放映室</summary>'+reel+'</details></section>');
const mosaic = '<div class="mosaic"><div class="mosaic-mask"><div class="mosaic-wall">'+Array.from({length:3},(_,row)=>{
  const strip=studies.slice(row*4,row*4+4);
  return '<div class="mosaic-row">'+[...strip,...strip].map((w,i)=>`<button type="button" data-print="${w.id}" aria-label="放大《${w.name}》" ${i>3?'tabindex="-1" aria-hidden="true"':''}><img loading="lazy" src="@media/study-${w.id}.svg" alt="${w.name}" width="800" height="520"></button>`).join('')+'</div>';
}).join('')+'</div></div><button class="print-preview" hidden aria-label="收起放大图"><img alt=""></button></div>';
const about = profile.replace('<img src="@media/camera.svg" alt="摄影机插画">',mosaic);
const journalList = articleList(3).replace(/<a class="" href="@journal\/(\d+)\/index.html">/g,(tag,id)=>tag+`<img class="journal-thumb" loading="lazy" src="@media/study-0${id}.svg" alt="" width="120" height="120">`);
const home = hero.replace('<span class="autograph">',shutter+'<span class="autograph">')+scrollWall+'<div class="ribbons" aria-hidden="true">'+ribbons+'</div>'+archive+section('night services',title('Practice','制作方向')+serviceList)+section('sky voices',title('Journal','创作对话')+journalList)+about+band;
page('index.html','首页',home);
const homeFile=path.join(root,'index.html');
const footSign='<div class="footbrand" aria-label="SPT Studio · Let’s shoot the next scene."><span>Let’s shoot</span><strong>the next</strong><span>scene.</span></div>';
write('index.html',fs.readFileSync(homeFile,'utf8').replace('</head>','<link rel="stylesheet" href="./scroll.css"><script defer src="./scroll.js"></script></head>').replace('<div class="footbrand">SPT Studio.</div>',footSign));
page('archive/index.html','习作目录',lead('Archive','三十件原创视觉习作')+section('night','<div class="chips">'+['全部','海报','物件','影像'].map((k,i)=>'<button class="chip" data-filter="'+k+'" aria-pressed="'+(!i)+'">'+k+'</button>').join('')+'<button class="chip" data-view aria-pressed="false">列表视图</button></div>'+cards(studies)+'<button class="more" data-more>展开更多习作</button>')+band);
for(const w of studies)page('archive/'+w.id+'/index.html',w.name,lead(w.name,w.theme[0]+' / 原创概念习作 '+w.id)+section('night detail','<img width="800" height="520" src="@media/study-'+w.id+'.svg" alt="'+w.name+'"><div class="copy"><h2>构图手记</h2><p>'+w.theme[2]+'</p><p>作品采用第 '+(w.set+1)+' 组套色，以「'+w.theme[1]+'」为观察对象。</p></div>')+section('sky',title('Next frames','继续翻阅')+cards([studies[(w.i+1)%30],studies[(w.i+6)%30]]))+band);
page('practice/index.html','制作方向',lead('Practice','六种制作切入点')+services.map(([n,p],i)=>'<section id="p'+i+'" class="chapter split '+(i%2?'sky':'night')+'"><h2>'+n+'</h2><p>'+p+'</p></section>').join('')+section('acid','<div class="copy"><h2>从想法到画面</h2><p>需求简报 → 视觉方向 → 分镜草案 → 画面制作 → 版本核对</p><details><summary>如何准备参考？</summary><p>挑三张最接近目标的图，标出喜欢的光线、构图或节奏。</p></details><details><summary>如何确定尺寸？</summary><p>在分镜前确定主画幅，同时记录其他发布比例。</p></details></div>')+band);
page('studio/index.html','工作室',lead('Studio','工作台上的观察')+profile+section('acid',title('Principles','创作原则')+'<p>先确定要说什么，再决定怎么拍。让每个视觉选择都有可以指出的位置。</p>')+section('sky',title('Contact sheet','画面图集')+cards(studies.slice(3,7)))+wall+band);
page('journal/index.html','创作对话',lead('Journal','七则原创创作问答')+section('night',articleList(7))+band);
journal.forEach(([n,p],i)=>page('journal/'+(i+1)+'/index.html',n,lead(n,'片场问答 / '+(i+1))+section('night split','<img src="@media/study-'+studies[i].id+'.svg" alt="'+studies[i].name+'"><div class="copy"><h2>工作台上的回答</h2><p>'+p+'</p>'+a('archive/'+studies[i].id+'/index.html','查看相关习作 →','more')+'</div>')+band));
page('brief/index.html','合作简报',lead('Brief','把想法整理成一页简报')+section('night','<form class="form"><p>填写后可核对并下载到本机。</p><label>称呼<input required name="称呼" maxlength="60" autocomplete="name"></label><label>项目类型<input required name="项目类型" maxlength="80"></label><label>创作需求<textarea required name="需求" maxlength="2400"></textarea></label><label>期望档期<input name="档期" maxlength="80"></label><button class="action" type="submit">核对简报 →</button></form><div class="form" data-confirm hidden><h2>核对简报</h2><p class="confirm-data"></p><button class="more" data-edit>返回修改</button> <button class="action" data-save>下载简报</button><p role="status"></p></div>'));
page('privacy/index.html','隐私说明',lead('Privacy','预览站使用说明')+section('night','<div class="copy"><h2>本机处理</h2><p>简报在当前页面生成。刷新页面会清空填写内容。</p><p>动效偏好保存在当前浏览器。站点托管服务可能记录访问请求。</p></div>'));
