import fs from 'node:fs';
const dir=new URL('./site/',import.meta.url);
const write=(name,text)=>fs.writeFileSync(new URL(name,dir),text);
const works=[
 ['margin','Margin Editions','Editorial system','An architecture journal built around the edge of a page.','A wide masthead, a thin rule and generous side notes give plans and photographs a common rhythm.'],
 ['open-house','Open House','Campaign design','A public invitation scaled from street signs to a city façade.','An oversized wordmark carries the invitation across the street. Pale blue makes the signs legible against concrete.'],
 ['index','Index Radio','Digital product','A pocket listening guide for a small independent station.','Six channels share a vertical dial. The interface keeps the title, programme and current selection visible together.'],
 ['fieldwork','Fieldwork Annual','Publication','A field guide to sounds gathered on the road.','Each line on the cover follows a different phase of the same wave. The interior repeats that structure for its chapter openings.'],
 ['tide','Tide Archive','Art direction','A coastal recording archive measured in tides.','A low horizon leaves space for the type. Warm paper tones carry through the listening notes and sleeve.'],
 ['relay','Relay Sound','Digital identity','A visual rhythm for a portable sound player.','An electric blue field and a chartreuse arc turn a small display into a recognisable cover.']
];
const steps=[
 ['Listen & map','Before the first sketch we collect the material, identify the audience and agree what the finished piece has to do.',['One working brief','Audience and format map','A shared visual vocabulary']],
 ['Concept & form','A small set of directions is developed at real scale. The strongest idea is tested against its most difficult use.',['Typography and composition','Image and colour studies','Working prototypes']],
 ['Build & handover','The chosen direction becomes a set of usable files, printed proofs and a practical guide to the next edition.',['Output and production checks','Editable source files','A guided handover']]
];
const services=[
 ['Interface design','A reading experience shaped around real content and the gestures people use to move through it.','index','Flow studies · prototypes · interaction'],
 ['Graphic design','Posters, books and print systems that hold their character at every size.','fieldwork','Print studies · grids · production'],
 ['Web design','Editorial websites with direct navigation and movement tied to the material.','relay','Page design · responsive build · testing'],
 ['Brand design','A compact visual language for a name, a place or a collection.','open-house','Wordmark · colour · applications']
];
const questions=[
 ['What kinds of projects fit this practice?','Editorial identities, digital portfolios, printed matter and compact brand systems.'],
 ['What should I prepare for a first conversation?','Bring a short description, the audience, any existing material and the intended launch date.'],
 ['How do we review the visual direction?','We look at a small number of directions with your actual content and record the chosen approach.'],
 ['Can a project combine print and digital?','Yes. Both formats can share the same typographic system, image treatment and language.'],
 ['Which files are included in a handover?','The agreed editable files, exports and a concise guide to using them.'],
 ['How can I prepare a project enquiry?','Use the brief button below to save your project outline as a text file.']
];
const notes=[
 ['On reading','A page changes pace when the margin becomes part of the composition.','EDITORIAL DESK'],
 ['On identity','Look for a shape that still reads at the size of a ticket stub.','FIELD NOTES'],
 ['On sound','The simplest sleeve often leaves the most room for the record.','LISTENING ROOM'],
 ['On scale','A street sign has a different reader at ten metres and at two.','STUDIO JOURNAL']
];
const num=i=>String(i+1).padStart(2,'0');
const image=(id,alt,cls='')=>`<img class="${cls}" src="media/${id}.webp" alt="${alt}" decoding="async" loading="lazy">`;
const btn=(href,label)=>`<a class="roll" href="${href}"><span>${label}</span></a>`;
const tag=text=>`<span class="tag"><i></i>${text}</span>`;
const heading=text=>`<h2 data-rise>${text}</h2>`;
function page(title,body){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000"><title>${title} · Arden Vale</title><link rel="icon" href="data:,"><link rel="stylesheet" href="style.css"><script src="app.js" defer></script></head><body><a class="skip" href="#main">Skip to content</a>${body}</body></html>`}
function nav(home=''){return `<header><a class="brand" href="${home||'#top'}">Arden Vale<sup>®</sup></a><div class="location">London, UK / <time>Studio time</time></div><nav>${btn(home+'#about','( About )')}${btn(home+'#services','( Services )')}</nav><a class="whitebtn" href="${home}#contact">Contact now</a></header>`}
const footer=`<footer><div><a href="#top">Back to top ↑</a><span>Independent portfolio study</span><a href="#work">Selected work ↗</a></div><strong>ARDEN<span>®</span></strong></footer>`;
const panorama=(id,alt)=>`<figure class="panorama" data-parallax>${image(id,alt)}</figure>`;
function entries(rows){return '<div class="experience-list">'+rows.map(([mark,title,role,desc,date],i)=>`<article data-rise><span class="glyph g${i}">${mark}</span><div><h3>${title}</h3><small>${role}</small><p>${desc}</p></div><small>[ ${date} ]</small></article>`).join('')+'</div>'}
function quotes(list){return '<div class="quote-strip"><div class="quote-track">'+[false,true].map(clone=>'<div class="quote-cycle"'+(clone?' aria-hidden="true"':'')+'>'+list.map(([k,t,a])=>`<figure><div><b>${k}</b><small>[ Studio notes ]</small></div><blockquote>${t}</blockquote><figcaption>◉ &nbsp; ${a}</figcaption></figure>`).join('')+'</div>').join('')+'</div></div>'}
const casePath=id=>(id==='index'?'index-radio':id)+'.html';
const cards=works.map(([id,name,kind,desc],i)=>`<a class="project" href="${casePath(id)}" data-rise><div class="project-img">${image(id,desc)}<b>View project ↗</b></div><div class="caption"><span>Concept / Design<br><b>${name}</b></span><span>[ ${kind} ]</span><span>[ ${num(i)} ]</span></div></a>`).join('');
const home=`<div id="top"></div>${nav()}<main id="main">
<section class="hero pad"><div class="hero-title"><small><i class="dot"></i> Independent creative practice</small><h1><span>Visual<span class="rings" aria-hidden="true"></span></span><span>Designer</span></h1><i class="orb" aria-hidden="true"></i></div>
<div class="hero-aside"><div class="mini-reel" aria-hidden="true">${['margin','index','relay'].map(id=>image(id,'')).join('')}</div><p>Arden® is an independent design practice working across printed matter, image systems and the spaces between screens.</p></div><a class="hero-link" href="#work">See all projects (06)</a></section>
<figure class="lead pad" data-parallax><div><img src="media/lead.webp" alt="Studio portrait in profile, graded in dark petrol blue" fetchpriority="high"></div><figcaption><span>Image studies from an independent design practice.</span><span>Selected edition ©</span></figcaption></figure>
<section class="section pad" id="work"><div class="section-head">${heading('Selected<br>work')}<div>${tag('Explore')}<p>Graphic identities, printed editions and digital objects. Six studies from the working archive.</p></div></div><div class="project-grid">${cards}</div></section>
<section class="section pad" id="about"><div class="section-head">${heading('About Arden')}<a href="#contact" class="tag">Start a conversation ↗</a></div><small>Independent practice / London &amp; elsewhere</small><div class="about-grid">${image('portrait','Profile portrait of the studio’s visual narrator')}<div><small>[ Profile ]</small><p class="large-copy">A practice at the meeting point of type, photography and moving image. The work starts with the material and takes its shape from the people who use it.</p><div class="lines">${['Editorial systems','Image direction','Independent publishing','Digital experiences'].map((s,i)=>'<div>'+s+'<span>[ 0'+(i+1)+' ]</span></div>').join('')}</div><a class="whitebtn" href="profile.txt" download>Download profile ↓</a></div></div></section>
<div class="marks pad" aria-label="Selected project wordmarks"><b>Margin.</b><b>⌁ TIDE</b><b>INDEX®</b><b>Relay</b><b>FIELDWORK</b></div>
<section class="section pad method"><div class="center"><small>[ Inside the practice ]</small>${heading('Discover my work method')}<small>A visual system from the first note to the final handover</small></div><div class="method-grid"><div class="sticky-print">${steps.map((s,i)=>image(['margin','fieldwork','record'][i],s[0]+' concept print',i?'':'show')).join('')}</div><div>${steps.map(([name,desc,list],i)=>`<article class="step"><small>[ ${num(i)} ]</small><h3>${name}<i aria-hidden="true">✳</i></h3><p>${desc}</p><ul>${list.map(l=>'<li>'+l+'</li>').join('')}</ul></article>`).join('')}</div></div></section>
${panorama('type','Red and cream letterpress specimen')}
<section class="section pad motivation"><div>${heading('Motivation')}<small>The language of printed matter</small></div><div><strong class="signature">Arden V.</strong><p>Design begins with noticing. A faded sign, a record sleeve or a line in the margin can be enough to build a whole visual world.</p><p>Each project asks for its own pace. Some need a quiet grid. Others need the loudest word on the page.</p><small>[ Studio mission ]</small><blockquote>Give each idea a form that people can recognise and use.</blockquote></div></section>
<section class="section pad" id="services"><div class="section-head">${heading('Services')}${tag('Practice')}</div><div class="service-list">${services.map(([name,desc,id,more],i)=>`<details name="services" ${i===0?'open':''}><summary><span>✳ &nbsp; ${name}</span></summary><div class="service-body"><div><p>${desc}</p><small>[ Deliverables ]</small><p>${more}</p><a class="whitebtn" href="#contact">Project brief ↗</a></div>${image(id,name+' concept sample')}</div></details>`).join('')}</div><div class="stats">${[['06','Selected projects'],['03','Process stages'],['04','Design services'],['01','Independent studio']].map(([n,t])=>'<div><b>'+n+'</b><small>[ '+t+' ]</small></div>').join('')}</div></section>
${panorama('city','Neon city after dark')}
<section class="section pad"><div class="section-head">${heading('Experience')}<small>[ Practice timeline ]</small></div>${entries([['A','Atelier practice','Independent design','A self-directed practice in print, motion and interactive work.','Current'],['✳','Field editions','Art direction','An ongoing collection of experimental layouts and printed objects.','Edition III'],['◒','Moving form','Visual research','Studies in how a still image becomes a sequence.','Edition II'],['▥','Paper room','Studio beginnings','The first notebooks, rough proofs and typographic experiments.','Edition I']])}</section>
<section class="section pad"><div class="section-head">${heading('Favourite<br>stack')}<small>[ Working tools ]</small></div>${entries([['F','Figma','Interface','Components, reading grids and early interaction studies.','Layout'],['✷','Framer','Prototyping','Spatial experiments and transitions in the browser.','Motion'],['W','Web tools','Development','Lightweight, accessible pages in HTML, CSS and JavaScript.','Build'],['N','Notebooks','Research','A physical archive of ideas and conversations.','Notes'],['◉','Camera','Image making','Texture, light and everyday details for visual studies.','Image']])}</section>
<section class="quotes section"><div class="center"><small>Studio perspectives</small>${heading('Notes from the studio')}<small>[ Observations behind the working archive ]</small></div>${quotes(notes)}${quotes([...notes].reverse())}</section>
${panorama('record','Red record sleeve paired with an amber vinyl pressing')}
<section class="section pad" id="faq"><div class="section-head">${heading('Frequently<br>asked questions')}${tag('Before a project')}</div><div class="faq-list">${questions.map(([q,a],i)=>`<details name="faq" ${i===0?'open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<section class="contact section pad" id="contact"><div class="center">${heading('Let’s make your<br>next edition')}<small>Put the first idea down on paper.</small><button class="whitebtn" id="brief-open">Prepare a brief ↗</button></div>${image('portrait','Studio portrait on the contact page')}</section></main>${footer}
<dialog aria-labelledby="brief-title"><form><button class="close" type="button" aria-label="Close">×</button><small>Project enquiry</small><h3 id="brief-title">Your brief</h3><label>Project name<input name="project" required maxlength="100"></label><label>What do you have in mind?<textarea name="idea" required maxlength="4000"></textarea></label><button class="whitebtn">Save brief (.txt) ↓</button><p role="status"></p></form></dialog>`;
write('index.html',page('Visual designer',home));
works.forEach(([id,name,kind,desc,story],i)=>{const next=works[(i+1)%works.length];write(casePath(id),page(name,`<div id="top"></div>${nav('index.html')}<main id="main" class="case pad"><a href="index.html#work">← Selected work</a><small>[ Case ${num(i)} · ${kind} ]</small><h1>${name}</h1><p>${desc}</p>${image(id,name+' project artwork')}<div><h2>Design notes</h2><p>${story}</p></div><a class="whitebtn" href="${casePath(next[0])}">Next / ${next[1]} →</a></main>`))});
write('profile.txt','ARDEN VALE — STUDIO PROFILE\n\nIndependent portfolio concept.\nDiscipline: editorial systems, visual identity, digital interfaces and image direction.\nSelected work: Margin Editions, Open House, Index Radio, Fieldwork Annual, Tide Archive and Relay Sound.\n');