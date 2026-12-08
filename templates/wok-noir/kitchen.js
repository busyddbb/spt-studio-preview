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
  function showPhoto(dish,button,source = dish.photo){
    opener=button;
    dialog.querySelector('img').src=source;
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
  const featuredDishes = ['037', '003', '093'].map(id => dishes.find(dish => dish.id === id));
  const feature = document.querySelector('.menu-feature');
  const photoButton = feature.querySelector('.feature-details');
  const featurePhoto = feature.querySelector('.feature-photo');
  const featureName = feature.querySelector('.feature-name');
  const featurePrice = feature.querySelector('.feature-price');
  let selectedDish = 0;

  function selectFeatured(index) {
    selectedDish = (index + featuredDishes.length) % featuredDishes.length;
    const dish = featuredDishes[selectedDish];
    featurePhoto.src = 'media/feature/' + dish.id + '.webp';
    featureName.textContent = dish.name;
    featurePrice.textContent = [dish.price, dish.note].filter(Boolean).join(' · ');
    photoButton.setAttribute('aria-label', 'View ' + dish.name + ' details, ' + featurePrice.textContent);
  }

  feature.querySelector('.feature-prev').addEventListener('click', () => selectFeatured(selectedDish - 1));
  feature.querySelector('.feature-next').addEventListener('click', () => selectFeatured(selectedDish + 1));
  photoButton.addEventListener('click', () => showPhoto(featuredDishes[selectedDish], photoButton, featurePhoto.src));
  selectFeatured(0);

  const chapters = [
    {key:'dim-sum', title:'Dim sum & starters', categories:['Appetizers']},
    {key:'wok', title:'Wok & barbecue', categories:['Chinese B.B.Q','Beef Dishes','Beef/Pork','Poultry']},
    {key:'seafood', title:'Seafood', categories:['Seafood']},
    {key:'greens', title:'Greens & tofu', categories:['Vegetables / Tofu Dishes']},
    {key:'rice', title:'Rice & noodles', categories:['Fried Rice','Noodle Soup','Chow Mein / Chow Fun']},
    {key:'soup', title:'Soup', categories:['Soup']}
  ];
  const menu = document.querySelector('#menu');
  const groups = menu.querySelector('.groups');
  const back = menu.querySelector('.back-menu');
  const heading = document.querySelector('#menu-title');
  const empty = menu.querySelector('.empty');
  const status = menu.querySelector('#count');
  const normalize = text => text.toLowerCase().replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const quantity = n => n + (n === 1 ? ' dish' : ' dishes');
  let currentChapter = null;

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

  function chapterDirectory() {
    const directory = element('ul', 'chapter-directory');
    for (const chapter of chapters) {
      const item = element('li');
      const link = element('a', 'chapter-link');
      link.href = '#menu/' + chapter.key;

      const total = dishes.filter(dish => chapter.categories.includes(dish.category)).length;
      const arrow = element('span', 'chapter-arrow', '→');
      arrow.setAttribute('aria-hidden', 'true');
      link.append(element('span', 'chapter-title', chapter.title),
        element('span', 'chapter-count', quantity(total)), arrow);
      item.append(link);
      directory.append(item);
    }
    return directory;
  }

  function renderGroup(category, items, showTitle) {
    const section = element('section', 'dish-group');
    if (showTitle) section.append(element('h3', '', category));
    const illustrated = element('div', 'dish-grid');
    const others = element('div', 'dish-lines');
    for (const item of items) (item.photo ? illustrated : others).append(dishCard(item));
    if (illustrated.childElementCount) section.append(illustrated);
    if (others.childElementCount) section.append(others);
    return section;
  }

  function render() {
    const terms = normalize(search.value).split(' ').filter(Boolean);
    const browsing = !currentChapter && !terms.length;
    menu.dataset.view = browsing ? 'directory' : 'results';
    back.hidden = browsing;
    empty.hidden = true;
    status.hidden = browsing;
    if (browsing) {
      heading.textContent = 'Menu';
      status.textContent = '';
      groups.replaceChildren(chapterDirectory());
      return;
    }

    heading.textContent = terms.length ? 'Search results' : currentChapter.title;
    const matches = dishes.filter(dish => terms.length
      ? terms.every(term => normalize(dish.name + ' ' + dish.category).includes(term))
      : currentChapter.categories.includes(dish.category));
    status.textContent = quantity(matches.length);
    empty.hidden = matches.length > 0;
    const categories = [...new Set(matches.map(dish => dish.category))];
    groups.replaceChildren(...categories.map(category =>
      renderGroup(category, matches.filter(dish => dish.category === category),
        categories.length > 1 || terms.length > 0)));
  }

  function focusMenu(target = heading) {
    const body = menu.querySelector('.menu-body');
    body.scrollIntoView({block: 'start'});
    target.focus({preventScroll: true});
    if (target !== heading) target.scrollIntoView({block: 'nearest'});
  }

  // Keep the input under the user's finger when the feature photo enters or leaves the layout.
  function keepSearchPosition(oldTop) {
    const field = search.getBoundingClientRect();
    const viewport = window.visualViewport;
    const first = (viewport?.offsetTop || 0) + 8;
    const last = first + (viewport?.height || innerHeight) - field.height - 16;
    const target = Math.min(Math.max(oldTop, first), last);
    window.scrollBy(0, field.top - target);
  }

  let clearingAt = null;
  let menuOpener = null;
  function route(moveFocus, previousHash = '') {
    const [path, query] = location.hash.split('?');
    const previousChapter = currentChapter;
    currentChapter = chapters.find(chapter => path === '#menu/' + chapter.key) || null;
    search.value = path.startsWith('#menu') ? new URLSearchParams(query).get('q') || '' : '';
    render();
    if (!moveFocus) return;
    if (clearingAt !== null) {
      search.focus({preventScroll: true});
      keepSearchPosition(clearingAt);
      clearingAt = null;
    } else if (path === '#visit') {
      document.getElementById('visit').scrollIntoView();
      document.getElementById('visit-heading').focus({preventScroll: true});
    } else if (path.startsWith('#menu') || (!path && (previousChapter || previousHash.includes('?q=')))) {
      const returning = previousChapter && !currentChapter && !search.value;
      const sourceLink = returning && groups.querySelector('a[href="#menu/' + previousChapter.key + '"]');
      focusMenu(sourceLink || heading);
    } else if (!path && previousHash === '#menu' && menuOpener) {
      menuOpener.focus({preventScroll: true});
    }
  }

  function updateSearch() {
    const oldTop = search.getBoundingClientRect().top;
    const oldView = menu.dataset.view;
    const [path, oldQuery] = location.hash.split('?');
    const hadSearch = new URLSearchParams(oldQuery).has('q');
    const base = currentChapter ? '#menu/' + currentChapter.key : '#menu';
    if (normalize(search.value)) {
      const hash = base + '?' + new URLSearchParams({q: search.value});
      if (hadSearch) history.replaceState(history.state, '', hash);
      else history.pushState({fromMenuSearch: true}, '', hash);
    } else if (hadSearch && history.state?.fromMenuSearch) {
      clearingAt = oldTop;
      history.back();
      return;
    } else if (hadSearch) {
      history.replaceState(null, '', path);
    }
    render();
    if (oldView !== menu.dataset.view) keepSearchPosition(oldTop);
  }

  menu.hidden = false;
  window.addEventListener('hashchange', event => route(true, new URL(event.oldURL).hash));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href="#menu"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!menu.contains(link)) menuOpener = link;
    if (location.hash === '#menu') {
      event.preventDefault();
      route(true);
    }
  });
  search.addEventListener('input', updateSearch);
  empty.querySelector('button').addEventListener('click', () => {
    search.value = '';
    search.focus({preventScroll: true});
    updateSearch();
  });
  route(location.hash.startsWith('#menu') || location.hash === '#visit');
})();
