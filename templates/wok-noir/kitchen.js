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
  const chapters = [
    {key:'dim-sum', title:'Dim sum & starters', categories:['Appetizers'], plates:['009','007']},
    {key:'wok', title:'Wok & barbecue', categories:['Chinese B.B.Q','Beef Dishes','Beef/Pork','Poultry'], plates:['037']},
    {key:'seafood', title:'Seafood', categories:['Seafood'], plates:['054']},
    {key:'greens', title:'Greens & tofu', categories:['Vegetables / Tofu Dishes'], plates:['066']},
    {key:'rice', title:'Rice & noodles', categories:['Fried Rice','Noodle Soup','Chow Mein / Chow Fun'], plates:['069']},
    {key:'soup', title:'Soup', categories:['Soup'], plates:['019']}
  ];
  const menu = document.querySelector('#menu');
  const covers = menu.querySelector('.chapter-covers');
  const groups = menu.querySelector('.groups');
  const back = menu.querySelector('.back-menu');
  const heading = document.querySelector('#menu-title');
  const empty = menu.querySelector('.empty');
  const status = menu.querySelector('#count');
  const normalize = text => text.toLowerCase().replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const quantity = n => n + (n === 1 ? ' dish' : ' dishes');
  let currentChapter = null;

  for (const chapter of chapters) {
    const link = element('a','cover cover-' + chapter.key);
    link.href = '#menu/' + chapter.key;
    const text = element('span','cover-text');
    text.append(element('span','cover-name',chapter.title),
      element('span','cover-count',quantity(dishes.filter(item => chapter.categories.includes(item.category)).length)));
    link.append(text);
    chapter.plates.forEach((id,index) => {
      const image = element('img','cover-plate plate-' + (index+1));
      image.src = 'media/menu/plate-' + id + '.webp';
      image.alt = '';
      image.loading = 'lazy';
      link.append(image);
    });
    const arrow = element('span','cover-arrow','↗');
    arrow.setAttribute('aria-hidden','true');
    link.append(arrow);
    covers.append(link);
  }

  function dishCard(dish) {
    const card = element(dish.photo ? 'button' : 'div',dish.photo ? 'dish-card' : 'dish-line');
    if (dish.photo) {
      card.type = 'button';
      card.setAttribute('aria-haspopup','dialog');
      const photo = element('img','dish-image');
      photo.src = dish.photo; photo.alt = ''; photo.loading = 'lazy';
      card.append(photo);
      card.addEventListener('click',() => showPhoto(dish,card));
    }
    const details = element('span','dish-details');
    details.append(element('span','dish-name',dish.name),element('span','cost',dish.price));
    if (dish.note) details.append(element('span','portion',dish.note));
    card.append(details);
    return card;
  }

  function renderGroup(category, items, fold, first, needsTitle) {
    const section = element(fold ? 'details' : 'section','dish-group');
    if (fold) {
      const summary = element('summary','group-toggle');
      summary.append(element('span','',category),element('span','group-total',quantity(items.length)));
      section.append(summary);
      section.open = first;
    } else if (needsTitle) {
      section.append(element('h3','',category));
    }
    const illustrated = element('div','dish-grid');
    const others = element('div','dish-lines');
    for (const item of items) (item.photo ? illustrated : others).append(dishCard(item));
    if (illustrated.childElementCount) section.append(illustrated);
    if (others.childElementCount) section.append(others);
    return section;
  }

  function render() {
    const terms = normalize(search.value).split(' ').filter(Boolean);
    const browsing = !currentChapter && !terms.length;
    heading.textContent = terms.length ? 'Search results' : currentChapter?.title || 'The menu';
    covers.hidden = !browsing;
    back.hidden = browsing;
    groups.replaceChildren();
    empty.hidden = true;
    status.hidden = browsing;
    if (browsing) { status.textContent = ''; return; }

    const matches = dishes.filter(dish => terms.length
      ? terms.every(term => normalize(dish.name + ' ' + dish.category).includes(term))
      : currentChapter.categories.includes(dish.category));
    status.textContent = quantity(matches.length);
    empty.hidden = matches.length > 0;
    const categories = [...new Set(matches.map(dish => dish.category))];
    for (const category of categories) {
      groups.append(renderGroup(category,matches.filter(dish => dish.category === category),
        !terms.length && categories.length > 1, category === categories[0], Boolean(terms.length)));
    }
  }

  function route(moveFocus) {
    const hash = location.hash;
    currentChapter = chapters.find(chapter => hash === '#menu/' + chapter.key) || null;
    search.value = '';
    render();
    if (moveFocus && (hash === '#menu' || hash.startsWith('#menu/'))) {
      menu.scrollIntoView();
      heading.focus({preventScroll:true});
    }
  }
  window.addEventListener('hashchange',() => route(true));
  back.addEventListener('click',() => {
    if (location.hash === '#menu') route(true);
  });
  search.addEventListener('input',render);
  empty.querySelector('button').addEventListener('click',()=>{
    search.value = ''; render(); search.focus();
  });
  route(location.hash.startsWith('#menu/'));
})();
