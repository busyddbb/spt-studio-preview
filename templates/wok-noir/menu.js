(() => {
  const menu = document.querySelector('.akm-menu');
  const baseItems = window.menuItems;
  if (!menu || !Array.isArray(baseItems)) return;

  const field = menu.querySelector('input[type="search"]');
  const heading = menu.querySelector('#akm-menu-title');
  const list = menu.querySelector('.akm-list');
  const back = menu.querySelector('.akm-back');
  const total = menu.querySelector('.akm-total');
  const empty = menu.querySelector('.akm-empty');
  const visit = document.querySelector('.akm-visit');
  const dialog = document.querySelector('.akm-dialog');
  const tools = menu.querySelector('.akm-tools');
  const rail = tools.querySelector('.akm-rail');
  const index = document.querySelector('#akm-category-dialog');
  const indexButton = tools.querySelector('.akm-show-index');
  const sourceCategories = [
    ["lunch-special-combo","Lunch Special Combo"],
    ["appetizers","Appetizers"],
    ["chinese-bbq","Chinese B.B.Q"],
    ["soup","Soup"],
    ["beef-dishes","Beef Dishes"],
    ["beef-pork","Beef/Pork"],
    ["poultry","Poultry"],
    ["seafood","Seafood"],
    ["vegetables-tofu","Vegetables / Tofu Dishes"],
    ["fried-rice","Fried Rice"],
    ["noodle-soup","Noodle Soup"],
    ["chow-mein-chow-fun","Chow Mein / Chow Fun"],
    ["beverage","Beverage"],
  ].map(([key,title]) => ({key,title,categories:[title]}));
  const legacy = [
    {key:'dim-sum', title:'Appetizers', categories:['Appetizers']},
    {key:'wok', title:'Wok & barbecue', categories:['Chinese B.B.Q','Beef Dishes','Beef/Pork','Poultry']},
    {key:'greens', title:'Vegetables / Tofu Dishes', categories:['Vegetables / Tofu Dishes']},
    {key:'rice', title:'Rice & noodles', categories:['Fried Rice','Noodle Soup','Chow Mein / Chow Fun']}
  ];
  const allRoutes = new Map([...sourceCategories,...legacy].map(route => [route.key,route]));
  const byTitle = new Map(sourceCategories.map(category => [category.title,category]));
  // The restaurant's pickup catalog (amazingkitchen101.com/menu, December 9, 2026).
  // Its 100 à la carte rows already match menu-data.js. Keep lunch and beverages separate.
  const additional = {
    "Lunch Special Combo": [
      ["Broccoli Beef", "$15.99"],
      ["Garlic Pork Spareribs (L)", "$15.99", "spicy."],
      ["Green Onion & Ginger Beef", "$15.99"],
      ["Salt & Pepper Pork Chop (L)", "$15.99"],
      ["Mongolian Beef", "$15.99"],
      ["Pork W/Garlic Sauce (L)", "$15.99", "spicy."],
      ["Beef With String Beans", "$15.99"],
      ["Sweet & Sour Pork (L)", "$15.99"],
      ["Black Pepper Beef Pan Fried", "$15.99"],
      ["Beef W/Sugar Snap Peas In XO Sauce (L)", "$15.99", "spicy."],
      ["Broccoli Chicken", "$15.99"],
      ["Cumin Beef (L)", "$15.99", "spicy."],
      ["Sweet & Sour Chicken", "$15.99"],
      ["General Chicken", "$15.99"],
      ["Szechuan Style Shredded Pork (L)", "$15.99", "spicy."],
      ["Black Pepper Chicken Pan Fried", "$15.99"],
      ["Salt & Pepper Wings (L)", "$15.99"],
      ["Chicken Black Bean Sauce", "$15.99"],
      ["Green Onion & Ginger chicken (L)", "$15.99"],
      ["Black Pepper Chicken Pan Fried (L)", "$15.99"],
      ["Kung Pao Chicken", "$15.99"],
      ["Green Onion & Ginger Chicken", "$15.99"],
      ["Sweet & Sour Chicken (L)", "$15.99"],
      ["Kung Pao Chicken (L)", "$15.99", "spicy."],
      ["Mixed Vegetable Chicken", "$15.99"],
      ["General Chicken (L)", "$15.99", "spicy."],
      ["Mixed Vegetable Prawns", "$15.99"],
      ["Chicken w/Explosive chili pepper (L)", "$15.99", "spicy."],
      ["Hot & Spicy Ma Po Tofu", "$15.99"],
      ["Chicken With Cashew Nuts (L)", "$15.99"],
      ["Special Lunch Combo", "$17.99"],
      ["Hot & Spicy Chicken W/Mushroom (L)", "$15.99", "spicy."],
      ["Broccoli Chicken (L)", "$15.99"],
      ["Flaming Spicy Chicken (L)", "$15.99", "spicy."],
      ["Prawns With Honey Walnuts (L)", "$16.99"],
      ["Shrimp With Chinese cabbage (L)", "$16.99"],
      ["Spicy Salt Filet Of Sole (L)", "$16.99", "spicy."],
      ["Seafood With Chinese cabbage (L)", "$16.99"],
      ["Spicy Prawns (L)", "$16.99", "spicy."],
      ["Broccoli Prawns (L)", "$16.99"],
      ["Kung Pao Prawns (L)", "$16.99", "spicy."],
      ["Sweet & Sour Prawns (L)", "$16.99"],
      ["Stir Fried Prawns W/Mushrooms (L)", "$16.99"],
      ["Hot Numbing Spicy Squid (L)", "$16.99", "spicy."],
      ["Seafood W/Braised Tofu In Clay Pot (L)", "$16.99"],
      ["Garlic Stir Fry Bok Choy (L)", "$15.99"],
      ["Braised Tofu (L)", "$15.99"],
      ["Flaming Spicy Tofu (L)", "$15.99", "spicy."],
      ["Spicy Dry Braised String Beans (L)", "$15.99", "spicy."],
      ["Garlic Spinach (L)", "$15.99"],
      ["Hot & Spicy Ma Po Tofu (L)", "$15.99", "spicy."],
      ["Stir Fried Chinese Broccoli (L)", "$15.99"],
      ["Stir Fried Broccoli (L)", "$15.99"],
      ["Hot & Spicy Eggplants (L)", "$15.99", "spicy."],
    ],
    "Beverage": [
      ["Chinese Tea", "$2.99"],
      ["Spring Water", "$2.50"],
      ["Sparkling Water", "$3.50"],
      ["Ice Tea", "$3.25"],
      ["Lemonade", "$3.50"],
      ["Cranberry Juice", "$3.50"],
      ["Apple Juice", "$3.50"],
      ["Orange Juice", "$3.50"],
      ["Diet Coke", "$2.99"],
      ["Sprite", "$2.99"],
      ["Coke", "$2.99"],
    ],
  };
  const items = sourceCategories.flatMap(({title}) => {
    if (additional[title]) {
      return additional[title].map(([name,price,note='']) => ({category:title,name,price,note,photo:''}));
    }
    return baseItems.filter(dish => dish.category === title);
  });
  function normalize(text) {
    return text.toLowerCase().replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  }
  const searchable = new Map(items.map(dish => [dish,normalize(dish.name + ' ' + dish.category)]));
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
  function quantity(n) { return n === 1 ? '1 item' : n + ' items'; }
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
  const groupCounts = new Map(sourceCategories.map(group => [group.title,items.filter(dish => dish.category === group.title).length]));
  for (const category of sourceCategories) {
    const hash = '#menu/' + category.key;
    const tab = make('a','akm-category',category.title);
    tab.href = hash;
    tab.dataset.key = category.key;
    rail.append(tab);
    const link = make('a','akm-index-link');
    link.href = hash;
    link.dataset.key = category.key;
    link.append(make('span','',category.title),make('span','akm-cat-count',String(groupCounts.get(category.title))));
    index.querySelector('nav').append(link);
  }
  const tabs = [...rail.children];
  let activeKey = '';
  function markCategory(key) {
    if (key === activeKey) return;
    activeKey = key;
    for (const link of [...tabs,...index.querySelectorAll('a')]) {
      if (link.dataset.key === key) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    const tab = tabs.find(link => link.dataset.key === key);
    if (!tab) return;
    const a = tab.getBoundingClientRect();
    const r = rail.getBoundingClientRect();
    if (a.left < r.left) rail.scrollLeft += a.left - r.left;
    else if (a.right > r.right) rail.scrollLeft += a.right - r.right;
  }
  let selected = null;
  let only = false;
  let sections = [];
  let rendered = null;
  function render() {
    const query = normalize(field.value);
    const scoped = selected && (only || selected.categories.length > 1);
    const token = JSON.stringify([query,scoped ? selected.key : '']);
    if (rendered === token) return;
    rendered = token;
    const browse = !query && !scoped;
    menu.dataset.mode = browse ? 'directory' : 'results';
    back.hidden = browse;
    heading.textContent = query ? 'Search results' : scoped ? selected.title : 'Menu';
    let matches = items;
    if (query) {
      const terms = query.split(' ');
      const allWords = text => terms.every(word => text.includes(word));
      const named = terms.length > 1 ? items.filter(dish => allWords(normalize(dish.name))) : [];
      matches = named.length ? named : items.filter(dish => allWords(searchable.get(dish)));
    } else if (scoped) {
      matches = items.filter(dish => selected.categories.includes(dish.category));
    }
    total.textContent = quantity(matches.length);
    empty.hidden = matches.length > 0;
    sections = [];
    for (const category of sourceCategories) {
      const categoryItems = matches.filter(dish => dish.category === category.title);
      if (!categoryItems.length) continue;
      const section = make('section','akm-section');
      section.dataset.key = category.key;
      const groupHeader = make('header','akm-group-head');
      const title = make('h3');
      const filter = make('a','akm-only-link',category.title);
      filter.href = '#menu/' + category.key + '?only=1';
      filter.setAttribute('aria-label','Show only ' + category.title);
      const arrow = make('span','akm-filter-arrow','↗');
      arrow.setAttribute('aria-hidden','true');
      filter.append(arrow);
      title.append(filter);
      groupHeader.append(title,make('span','akm-group-count',quantity(categoryItems.length)));
      if (!scoped || query || selected.categories.length > 1) section.append(groupHeader);
      section.tabIndex = -1;
      section.setAttribute('aria-label',category.title);
      const rows = make('div','akm-rows');
      rows.append(...categoryItems.map(menuRow));
      section.append(rows);
      sections.push(section);
    }
    list.replaceChildren(...sections);
    markCategory(sections[0]?.dataset.key || '');
  }

  function positionField(y) {
    const rect = field.getBoundingClientRect();
    const first = (window.visualViewport?.offsetTop || 0) + 8;
    const last = first + (window.visualViewport?.height || innerHeight) - rect.height - 16;
    window.scrollBy(0,rect.top - Math.min(Math.max(y,first),last));
  }
  function goTo(element, focus = element) {
    element.scrollIntoView({block:'start'});
    focus.focus({preventScroll:true});
  }
  let clearingAt = null;
  let trigger = null;
  let categoryIntent = '';
  let jumpY = null;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target === tools ? rail : visit;
      if (motion.matches) target?.classList.add('akm-arrive');
      observer.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px -8% 0px'}) : null;
  observer?.observe(tools);
  if (visit) observer?.observe(visit);
  function route(moveFocus, previousHash = '') {
    jumpY = null;
    const [path,query] = location.hash.split('?');
    const params = new URLSearchParams(query);
    const previous = selected;
    const isMenu = path === '#menu' || path.startsWith('#menu/') || path === '#dish-index';
    selected = path.startsWith('#menu/') ? allRoutes.get(path.slice(6)) || null : null;
    only = Boolean(selected && params.get('only') === '1');
    field.value = isMenu ? params.get('q') || '' : '';
    if (isMenu) observer?.unobserve(tools);
    if (path === '#visit' && visit) observer?.unobserve(visit);
    render();
    if (!moveFocus) return;
    const showGroup = selected && !only && selected.categories.length === 1 && !field.value;
    const group = showGroup && sections.find(section => section.dataset.key === byTitle.get(selected.categories[0]).key);
    if (clearingAt !== null) {
      field.focus({preventScroll:true});
      positionField(clearingAt);
      clearingAt = null;
    } else if (group) {
      goTo(group);
      jumpY = window.scrollY;
      markCategory(group.dataset.key);
      if (categoryIntent && motion.matches) {
        group.classList.remove('akm-arrive');
        void group.offsetWidth;
        group.classList.add('akm-arrive');
      }
    } else if (isMenu || (!path && (previous || previousHash.includes('q=')))) {
      const cameFromSearch = new URLSearchParams(previousHash.split('?')[1]).has('q');
      const priorTab = previous && !selected && !field.value && tabs.find(tab => tab.dataset.key === byTitle.get(previous.categories[0]).key);
      goTo(menu,cameFromSearch && !field.value ? field : priorTab || heading);
    } else if (path === '#visit' && visit) {
      goTo(visit,visit.querySelector('h2'));
    } else if (!path && trigger && ['#menu','#dish-index','#visit'].includes(previousHash)) {
      trigger.focus({preventScroll:true});
    }
    categoryIntent = '';
  }
  function search() {
    jumpY = null;
    const y = field.getBoundingClientRect().top;
    const [path,query] = location.hash.split('?');
    const params = new URLSearchParams(query);
    const hadQuery = params.has('q');
    if (normalize(field.value)) {
      observer?.unobserve(tools);
      const base = selected ? '#menu/' + selected.key : '#menu';
      params.set('q',field.value);
      const hash = base + '?' + params;
      if (hadQuery) history.replaceState(history.state,'',hash);
      else history.pushState({akmSearch:true},'',hash);
    } else if (hadQuery && history.state?.akmSearch) {
      clearingAt = y;
      history.back();
      return;
    } else if (hadQuery) {
      params.delete('q');
      history.replaceState(null,'',path + (params.size ? '?' + params : ''));
    }
    render();
    positionField(y);
  }
  field.addEventListener('input',search);
  tools.querySelector('.akm-find').addEventListener('click',() => goTo(menu,field));
  empty.querySelector('button').addEventListener('click',() => {
    field.value = '';
    field.focus({preventScroll:true});
    search();
  });
  indexButton.addEventListener('click',() => {
    index.showModal();
    (index.querySelector('[aria-current]') || index.querySelector('a')).focus({preventScroll:true});
  });
  index.querySelector('button').addEventListener('click',() => index.close());
  index.addEventListener('click',event => {
    if (event.target !== index) return;
    const rect = index.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) index.close();
  });
  window.addEventListener('hashchange',event => {
    if (dialog.open) dialog.close();
    if (index.open) index.close();
    route(true,new URL(event.oldURL).hash);
  });
  document.addEventListener('click',event => {
    const link = event.target.closest('a[href]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute('href');
    if (!href?.startsWith('#menu') && href !== '#dish-index' && href !== '#visit') return;
    if (link.closest('.akm-tools,.akm-index-dialog,.akm-group-head')) categoryIntent = href;
    else if (!menu.contains(link) && !visit?.contains(link)) trigger = link;
    if (index.open) index.close();
    if (location.hash === href) {
      event.preventDefault();
      route(true);
    }
  });
  let frame = 0;
  function syncScroll() {
    frame = 0;
    if (!sections.length || menu.getBoundingClientRect().bottom <= 0) return;
    // A short final section may reach the document's scroll limit before its anchor aligns.
    if (jumpY !== null && Math.abs(window.scrollY - jumpY) < 2) return;
    jumpY = null;
    // Use the same anchor offset as scrollIntoView, tolerating fractional layout pixels.
    const edge = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 2;
    let match = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top > edge) break;
      match = section;
    }
    markCategory(match.dataset.key);
  }
  window.addEventListener('scroll',() => {
    if (!frame) frame = requestAnimationFrame(syncScroll);
  },{passive:true});
  route(Boolean(location.hash));
})();
