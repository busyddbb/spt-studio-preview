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
  const chapters = [
    ["lunch-special-combo","Lunch Special Combo"],
    ["appetizers","Appetizers","007"],
    ["chinese-bbq","Chinese B.B.Q","011"],
    ["soup","Soup","016"],
    ["beef-dishes","Beef Dishes","023"],
    ["beef-pork","Beef/Pork","033"],
    ["poultry","Poultry","037"],
    ["seafood","Seafood","047"],
    ["vegetables-tofu","Vegetables / Tofu Dishes","066"],
    ["fried-rice","Fried Rice","069"],
    ["noodle-soup","Noodle Soup","078"],
    ["chow-mein-chow-fun","Chow Mein / Chow Fun","093"],
    ["beverage","Beverage"],
  ].map(([key,title,cover]) => ({key,title,cover,categories:[title]}));
  const legacy = [
    {key:'dim-sum', title:'Appetizers', categories:['Appetizers']},
    {key:'wok', title:'Wok & barbecue', categories:['Chinese B.B.Q','Beef Dishes','Beef/Pork','Poultry']},
    {key:'greens', title:'Vegetables / Tofu Dishes', categories:['Vegetables / Tofu Dishes']},
    {key:'rice', title:'Rice & noodles', categories:['Fried Rice','Noodle Soup','Chow Mein / Chow Fun']}
  ];
  const allRoutes = new Map([...chapters,...legacy].map(route => [route.key,route]));
  const byTitle = new Map(chapters.map(category => [category.title,category]));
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
  const items = chapters.flatMap(({title}) => {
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

  function directory() {
    const links = make('ul','akm-categories');
    for (const chapter of chapters) {
      const li = make('li');
      const link = make('a','akm-category');
      link.href = '#menu/' + chapter.key;
      const chapterItems = items.filter(dish => dish.category === chapter.title);
      const cover = chapter.cover && chapterItems.find(dish => dish.id === chapter.cover);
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
      matches = items.filter(dish => selected.categories.includes(dish.category));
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
    selected = path.startsWith('#menu/') ? allRoutes.get(path.slice(6)) || null : null;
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
    } else if (isMenu || (!path && (previousChapter || new URLSearchParams(previousHash.split('?')[1]).has('q')))) {
      let target = heading;
      if (!field.value && new URLSearchParams(previousHash.split('?')[1]).has('q')) target = field;
      else if (!selected && !field.value && previousChapter) {
        const category = byTitle.get(previousChapter.categories[0]);
        target = list.querySelector('a[href="#menu/' + category.key + '"]') || heading;
      }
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
      const params = new URLSearchParams(query);
      params.set('q',field.value);
      const hash = base + '?' + params;
      if (hadQuery) history.replaceState(history.state,'',hash);
      else history.pushState({akmSearch:true},'',hash);
    } else if (hadQuery && history.state?.akmSearch) {
      clearingAt = y;
      history.back();
      return;
    } else if (hadQuery) {
      const params = new URLSearchParams(query);
      params.delete('q');
      history.replaceState(null,'',path + (params.toString() ? '?' + params : ''));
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
