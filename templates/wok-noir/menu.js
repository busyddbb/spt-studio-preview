(() => {
  const menu = document.querySelector('.akm-menu');
  const items = window.menuItems;
  if (!menu || !Array.isArray(items)) return;

  const field = menu.querySelector('input[type="search"]');
  const heading = menu.querySelector('#akm-menu-title');
  const list = menu.querySelector('.akm-list');
  const back = menu.querySelector('.akm-back');
  const total = menu.querySelector('.akm-total');
  const empty = menu.querySelector('.akm-empty');
  const visit = document.querySelector('.akm-visit');
  const dialog = document.querySelector('.akm-dialog');
  const chapters = [
    {key:'dim-sum', title:'Dim sum & starters', cover:'007', categories:['Appetizers']},
    {key:'wok', title:'Wok & barbecue', cover:'030', categories:['Chinese B.B.Q','Beef Dishes','Beef/Pork','Poultry']},
    {key:'seafood', title:'Seafood', cover:'047', categories:['Seafood']},
    {key:'greens', title:'Greens & tofu', cover:'066', categories:['Vegetables / Tofu Dishes']},
    {key:'rice', title:'Rice & noodles', cover:'093', categories:['Fried Rice','Noodle Soup','Chow Mein / Chow Fun']},
    {key:'soup', title:'Soup', cover:'016', categories:['Soup']}
  ];
  const chapterForCategory = new Map(chapters.flatMap(chapter => chapter.categories.map(category => [category,chapter])));
  function normalize(text) {
    return text.toLowerCase().replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  }
  const searchable = new Map(items.map(dish => [dish,normalize(dish.name + ' ' + dish.category + ' ' + (chapterForCategory.get(dish.category)?.title || ''))]));
  function make(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value) el.textContent = value;
    return el;
  }
  function image(src, className) {
    const img = make('img',className);
    img.width = 880;
    img.height = 660;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.src = src;
    return img;
  }
  function quantity(n) { return n === 1 ? '1 dish' : n + ' dishes'; }
  let opener;
  function openPhoto(button, dish) {
    opener = button;
    const img = dialog.querySelector('.akm-detail-photo');
    img.src = dish.photo;
    img.alt = dish.name;
    dialog.querySelector('h2').textContent = dish.name;
    dialog.querySelector('.akm-detail-price').textContent = dish.price;
    const note = dialog.querySelector('.akm-detail-note');
    note.textContent = dish.note;
    note.hidden = !dish.note;
    dialog.showModal();
    dialog.querySelector('.akm-close').focus({preventScroll:true});
  }
  dialog.querySelector('.akm-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!dialog.open && document.activeElement === document.body) opener?.focus({preventScroll:true});
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  function directory() {
    const links = make('ul','akm-categories');
    for (const chapter of chapters) {
      const li = make('li');
      const link = make('a','akm-category');
      link.href = '#menu/' + chapter.key;
      const chapterItems = items.filter(dish => chapterForCategory.get(dish.category) === chapter);
      const cover = chapterItems.find(dish => dish.id === chapter.cover);
      const arrow = make('span','akm-cat-arrow','↗');
      arrow.setAttribute('aria-hidden','true');
      link.append(make('span','akm-cat-title',chapter.title), make('span','akm-cat-count',quantity(chapterItems.length)));
      if (cover?.photo) link.append(image(cover.photo,'akm-cat-photo'));
      link.append(arrow);
      li.append(link);
      links.append(li);
    }
    return links;
  }
  function menuRow(dish) {
    const row = make(dish.photo ? 'button' : 'div','akm-row');
    if (dish.photo) {
      row.classList.add('akm-photo-row');
      row.type = 'button';
      row.setAttribute('aria-haspopup','dialog');
      row.setAttribute('aria-label','View ' + dish.name + ', ' + dish.price + (dish.note ? ', ' + dish.note : ''));
      row.append(image(dish.photo));
      row.addEventListener('click', () => openPhoto(row,dish));
    }
    const copy = make('span','akm-row-copy');
    copy.append(make('span','akm-dish-name',dish.name), make('span','akm-cost',dish.price));
    if (dish.note) copy.append(make('span','akm-portion',dish.note));
    row.append(copy);
    return row;
  }
  let selected = null;
  function render() {
    const words = normalize(field.value).split(' ').filter(Boolean);
    const browse = !selected && !words.length;
    menu.dataset.mode = browse ? 'directory' : 'results';
    back.hidden = browse;
    empty.hidden = true;
    if (browse) {
      heading.textContent = 'Menu';
      total.textContent = quantity(items.length);
      list.replaceChildren(directory());
      return;
    }
    let matches;
    if (words.length) {
      const allWords = text => words.every(word => text.includes(word));
      const named = words.length > 1 ? items.filter(dish => allWords(normalize(dish.name))) : [];
      // An explicit dish match takes precedence over a mixed section such as Beef/Pork.
      matches = named.length ? named : items.filter(dish => allWords(searchable.get(dish)));
    } else {
      matches = items.filter(dish => chapterForCategory.get(dish.category) === selected);
    }
    heading.textContent = words.length ? 'Search results' : selected.title;
    total.textContent = quantity(matches.length);
    empty.hidden = matches.length > 0;
    const groups = new Map();
    for (const dish of matches) {
      if (!groups.has(dish.category)) groups.set(dish.category,[]);
      groups.get(dish.category).push(dish);
    }
    const sections = [];
    for (const [category,dishes] of groups) {
      const section = make('section','akm-section');
      if (groups.size > 1 || words.length) section.append(make('h3','',category));
      const rows = make('div','akm-rows');
      rows.append(...dishes.map(menuRow));
      section.append(rows);
      sections.push(section);
    }
    list.replaceChildren(...sections);
  }

  // Preserve the input's viewport position when the directory gives way to results.
  function positionField(y) {
    const rect = field.getBoundingClientRect();
    const first = (window.visualViewport?.offsetTop || 0) + 8;
    const last = first + (window.visualViewport?.height || innerHeight) - rect.height - 16;
    window.scrollBy(0,rect.top - Math.min(Math.max(y,first),last));
  }
  function focusSection(section, target) {
    section.scrollIntoView({block:'start'});
    target.focus({preventScroll:true});
    if (target !== heading && target !== visit?.querySelector('h2')) target.scrollIntoView({block:'nearest'});
  }
  let clearingAt = null;
  let trigger = null;
  let categoryIntent = '';
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target === list ? list.querySelector('.akm-categories') : visit;
      if (motion.matches) target?.classList.add('akm-arrive');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -8% 0px'}) : null;

  // An explicit anchor or search opens immediately. Only natural scroll reveals the directory and street number.
  observer?.observe(list);
  if (visit) observer?.observe(visit);
  menu.addEventListener('click',event => {
    const link = event.target.closest('a.akm-category');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) categoryIntent = link.hash;
  });
  function route(moveFocus, previousHash = '') {
    const [path,query] = location.hash.split('?');
    const previousChapter = selected;
    const isMenu = path === '#menu' || path.startsWith('#menu/') || path === '#dish-index';
    selected = chapters.find(chapter => path === '#menu/' + chapter.key) || null;
    field.value = isMenu ? new URLSearchParams(query).get('q') || '' : '';
    if (isMenu) observer?.unobserve(list);
    if (path === '#visit' && visit) observer?.unobserve(visit);
    render();
    if (selected && categoryIntent === path && motion.matches) list.firstElementChild?.classList.add('akm-arrive');
    categoryIntent = '';
    if (!moveFocus) return;
    if (clearingAt !== null) {
      field.focus({preventScroll:true});
      positionField(clearingAt);
      clearingAt = null;
    } else if (isMenu || (!path && (previousChapter || previousHash.includes('?q=')))) {
      let target = heading;
      if (!field.value && previousHash.includes('?q=')) target = field;
      else if (!selected && !field.value && previousChapter) target = list.querySelector('a[href="#menu/' + previousChapter.key + '"]') || heading;
      focusSection(menu,target);
    } else if (path === '#visit' && visit) {
      focusSection(visit,visit.querySelector('h2'));
    } else if (!path && trigger && ['#menu','#dish-index','#visit'].includes(previousHash)) {
      trigger.focus({preventScroll:true});
    }
  }
  function search() {
    const y = field.getBoundingClientRect().top;
    const mode = menu.dataset.mode;
    const [path,query] = location.hash.split('?');
    const hadQuery = new URLSearchParams(query).has('q');
    if (normalize(field.value)) {
      observer?.unobserve(list);
      const base = selected ? '#menu/' + selected.key : '#menu';
      const hash = base + '?' + new URLSearchParams({q:field.value});
      if (hadQuery) history.replaceState(history.state,'',hash);
      else history.pushState({akmSearch:true},'',hash);
    } else if (hadQuery && history.state?.akmSearch) {
      clearingAt = y;
      history.back();
      return;
    } else if (hadQuery) {
      history.replaceState(null,'',path);
    }
    render();
    if (mode !== menu.dataset.mode) positionField(y);
  }
  field.addEventListener('input',search);
  empty.querySelector('button').addEventListener('click', () => {
    field.value = '';
    field.focus({preventScroll:true});
    search();
  });
  window.addEventListener('hashchange',event => {
    if (dialog.open) dialog.close();
    route(true,new URL(event.oldURL).hash);
  });
  document.addEventListener('click',event => {
    const link = event.target.closest('a[href="#menu"],a[href="#dish-index"],a[href="#visit"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!menu.contains(link) && !visit?.contains(link)) trigger = link;
    if (location.hash === link.hash) {
      event.preventDefault();
      route(true);
    }
  });
  route(Boolean(location.hash));
})();
