(() => {
  const video = document.querySelector('video');
  const playback = document.querySelector('.playback');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const film = document.querySelector('.cinema');
  let automatic = !motion.matches;
  let inView = true;

  function updateControl() {
    const playing = !video.paused;
    const text = playing ? 'Pause film' : 'Play film';
    playback.classList.toggle('is-playing', playing);
    playback.setAttribute('aria-label', text);
    playback.querySelector('.control-name').textContent = text;
  }
  function playFilm() {
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    video.muted = true;
    video.play().catch(updateControl);
  }
  function syncFilm() {
    if (automatic && inView && !document.hidden) playFilm();
    else video.pause();
  }
  ['play','pause','ended'].forEach(name => video.addEventListener(name,updateControl));
  video.addEventListener('error',()=>{playback.hidden=true; video.removeAttribute('src'); video.load();});
  playback.addEventListener('click',()=>{
    automatic = video.paused;
    syncFilm();
  });
  motion.addEventListener('change',()=>{automatic=!motion.matches;syncFilm()});
  document.addEventListener('visibilitychange',syncFilm);
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting && entry.intersectionRatio >= 0.15;
    syncFilm();
  },{threshold:[0,0.15]}).observe(film);
  updateControl();

  const dishes=window.menuItems;
  const search=document.querySelector('input[type="search"]');
  const select=document.querySelector('select');
  const dialog=document.querySelector('dialog');
  const element=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text) node.textContent=text;
    return node;
  };
  let opener;
  function showPhoto(dish,button){
    opener=button;
    dialog.querySelector('img').src=dish.photo;
    dialog.querySelector('img').alt=dish.name;
    dialog.querySelector('h2').textContent=dish.name;
    dialog.querySelector('.price').textContent=dish.price;
    dialog.querySelector('.note').textContent=dish.note||'';
    dialog.showModal();
    dialog.querySelector('button').focus();
  }
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  const featured = document.querySelector('.menu-photos');
  for (const id of ['033', '054', '003']) {
    const dish = dishes.find(item => item.id === id);
    if (!dish?.photo) continue;
    const card = element('button', 'photo-choice');
    card.type = 'button';
    const photo = element('img');
    photo.src = dish.photo;
    photo.alt = '';
    photo.loading = 'lazy';
    const caption = element('span', 'caption');
    caption.append(element('span', '', dish.name), element('span', 'amount', dish.price));
    card.append(photo, caption);
    card.addEventListener('click', () => showPhoto(dish, card));
    featured.append(card);
  }
  const groups=new Map();
  const rows=[];
  const normalize=value=>value.toLowerCase().replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  select.add(new Option('All categories',''));
  for(const dish of dishes) {
    if (!groups.has(dish.category)) {
      const group=element('section','menu-group');
      const list=element('div','rows');
      group.append(element('h3','',dish.category),list);
      document.querySelector('.groups').append(group);
      select.add(new Option(dish.category,dish.category));
      groups.set(dish.category,{group,list});
    }
    const row=element(dish.photo?'button':'div','dish');
    const label=element('span','label');
    label.append(element('span','title',dish.name));
    if(dish.note) label.append(element('span','portion',dish.note));
    row.append(label,element('span','cost',dish.price));
    if(dish.photo) {
      row.type='button';
      row.setAttribute('aria-label','View photo of '+dish.name+', '+dish.price);
      const arrow=element('span','view','↗'); arrow.setAttribute('aria-hidden','true');
      row.append(arrow);
      row.addEventListener('click',()=>showPhoto(dish,row));
    }
    groups.get(dish.category).list.append(row);
    rows.push({row,category:dish.category,terms:normalize(dish.name+' '+dish.category)});
  }
  function filter(){
    const words=normalize(search.value).split(' ').filter(Boolean);
    featured.hidden = Boolean(select.value || words.length);
    const visible=new Set();
    let count=0;
    for(const dish of rows){
      const match=(!select.value||dish.category===select.value)&&words.every(word=>dish.terms.includes(word));
      dish.row.hidden=!match;
      if(match){visible.add(dish.category);count++;}
    }
    groups.forEach(({group},category)=>{group.hidden=!visible.has(category)});
    document.querySelector('#count').textContent=count+' '+(count===1?'dish':'dishes');
    document.querySelector('.empty').hidden=count>0;
  }
  select.addEventListener('change',filter);search.addEventListener('input',filter);
  document.querySelector('.empty button').addEventListener('click',()=>{select.value='';search.value='';filter();search.focus()});
  filter();
})();
