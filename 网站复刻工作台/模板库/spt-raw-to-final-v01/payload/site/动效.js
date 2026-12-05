/* 原片成片 · 渲染线胶片官网 —— 动效。
   只读 window.内容 和 搭配.css 的变量（时长、缓动、渲染线停位、换词间隔…），不写死品牌和文案。
   帧循环都会自己停；系统开了减少动态：渲染线停在停位、片库变横滑列表、换词停第一个、颗粒静止、不自动放片段。 */
(() => {
  'use strict';
  const 内容 = window.内容 || {};
  const 列 = 名 => ((内容.列表 || {})[名] || []);
  const 字 = 名 => ((内容.字 || {})[名] ?? '');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const 根 = document.documentElement;
  const 变量 = n => getComputedStyle(根).getPropertyValue(n).trim();
  const 毫秒 = (n, 缺省) => { const v = 变量(n); if (!v) return 缺省; const x = parseFloat(v); return /ms$/.test(v) ? x : /s$/.test(v) ? x * 1000 : x; };
  const 数 = (n, 缺省) => { const x = parseFloat(变量(n)); return Number.isFinite(x) ? x : 缺省; };
  const 拆 = s => String(s || '').split(/\s*[\/／、|]\s*/).map(x => x.trim()).filter(Boolean);

  /* ───────── 没内容的段整段不出，导航跟着藏 ───────── */
  const 段 = { films: '片库', raw: '对照', services: '服务', tools: '工具' };
  for (const [id, 名] of Object.entries(段)) {
    const 空 = !列(名).length;
    $('#' + id).hidden = 空;
    $$(`a[href="#${id}"]`).forEach(a => a.hidden = 空);
  }
  if (!列('片头').length) $('.credits').hidden = true;
  // 没有联系方式就不出询价入口：顶栏按钮和收尾的「询价」标题都藏，收尾只剩短词和报价
  if (!列('联系').length) {
    $('.bar .ask').hidden = true;
    $('.ask-h').hidden = true;
    $('.ask-links').hidden = true;
    $('#ask').setAttribute('aria-label', 字('收尾英') || 字('收尾上'));
    $('#ask').removeAttribute('aria-labelledby');
  }
  $('#pairs').style.setProperty('--组', Math.min(3, Math.max(1, 列('对照').length)));
  $('#pairs').dataset.组 = Math.min(3, 列('对照').length);
  $('#cards').style.setProperty('--卡', Math.min(3, Math.max(1, 列('工具').length)));
  $$('[data-标签]').forEach(el => { el.textContent = 字(el.dataset.标签); });

  /* ───────── 首屏：渲染线 ───────── */
  const frame = $('#heroFrame');
  const heroRow = $('#heroRow');
  const 件 = v => (v && typeof v === 'object' ? v.文件 : v) || '';
  const 图址 = k => 件((内容.图 || {})[k]);
  if (图址('首屏灰模')) heroRow.style.setProperty('--邻原', `url("${图址('首屏灰模')}")`);
  if (图址('首屏成片')) heroRow.style.setProperty('--邻成', `url("${图址('首屏成片')}")`);
  const hero = { x: 62, v: 0, target: 62, mode: 'rest', t0: 0, raf: 0, w: 1, left: 0, dragging: false, last: 0 };
  let REST = 62;

  function heroMeasure() {
    const r = frame.getBoundingClientRect();
    hero.w = r.width; hero.left = r.left;
    REST = clamp(数('--渲染线停位', 62), 0, 100);
  }
  function heroPaint() {
    frame.style.setProperty('--x', hero.x.toFixed(3) + '%');
    frame.style.setProperty('--xp', (hero.x / 100 * hero.w).toFixed(2) + 'px');
  }
  function heroLoop(now) {
    hero.raf = 0;
    const dt = Math.min(.05, (now - (hero.last || now)) / 1000); hero.last = now;
    if (hero.mode === 'intro') {
      // 0 → 100%（扫线时长的 68%，缓入缓出）→ 停位（其余 32%，缓出）
      const D = 毫秒('--扫线时长', 2200), a = D * .68, t = now - hero.t0;
      if (t < 0) hero.x = 0;
      else if (t < a) hero.x = 100 * easeInOut(t / a);
      else if (t < D) hero.x = 100 - (100 - REST) * easeOut((t - a) / (D - a));
      else { hero.x = REST; hero.mode = 'rest'; }
    } else if (hero.mode === 'follow') {
      hero.x += (hero.target - hero.x) * (1 - Math.exp(-12 * dt));      // 指数阻尼，k=12
      if (Math.abs(hero.target - hero.x) < .05) { hero.x = hero.target; heroPaint(); hero.last = 0; return; }
    } else if (hero.mode === 'spring') {
      hero.v += ((REST - hero.x) * 数('--弹簧刚度', 300) - hero.v * 数('--弹簧阻尼', 13.5)) * dt;
      hero.x += hero.v * dt;
      if (Math.abs(REST - hero.x) < .03 && Math.abs(hero.v) < .05) { hero.x = REST; hero.v = 0; hero.mode = 'rest'; }
    }
    heroPaint();
    if (hero.mode !== 'rest') hero.raf = requestAnimationFrame(heroLoop);
    else hero.last = 0;
  }
  const heroKick = () => { if (!hero.raf) hero.raf = requestAnimationFrame(heroLoop); };
  const toPct = clientX => clamp((clientX - hero.left) / hero.w * 100, 0, 100);
  function heroInit() {
    heroMeasure();
    hero.x = REST; heroPaint();
    if (still.matches) return;
    hero.x = 0; heroPaint();
    hero.mode = 'intro'; hero.t0 = performance.now() + 250;
    heroKick();
  }
  const heroSec = $('.hero');
  heroSec.addEventListener('pointermove', e => {
    if (still.matches || hero.mode === 'intro') return;
    if (e.pointerType !== 'mouse' && !hero.dragging) return;
    hero.target = toPct(e.clientX); hero.mode = 'follow'; heroKick();
  });
  heroSec.addEventListener('pointerleave', e => {
    if (still.matches || e.pointerType !== 'mouse' || hero.mode === 'intro') return;
    hero.mode = 'spring'; heroKick();
  });
  frame.addEventListener('pointerdown', e => {
    if (still.matches || e.pointerType === 'mouse') return;
    hero.dragging = true; hero.mode = 'follow'; hero.target = toPct(e.clientX); heroKick();
  });
  const heroRelease = () => { if (!hero.dragging) return; hero.dragging = false; hero.mode = 'spring'; heroKick(); };
  addEventListener('pointerup', heroRelease);
  addEventListener('pointercancel', heroRelease);

  /* ───────── 1 片库 ───────── */
  const FILMS = 列('片库');
  const strip = $('#strip');
  const filmsSec = $('#films');
  const track = $('#filmsTrack');
  const countEl = $('#filmsCount');
  const cells = $$('.cell', strip);
  cells.forEach((c, i) => {
    c.dataset.i = i;
    const f = FILMS[i] || {};
    c.querySelector('.cell-frame').setAttribute('aria-label', [f.标题, f.类型, f.片长].filter(Boolean).join('，'));
  });
  const pad2 = n => String(n).padStart(2, '0');
  const css = CSS.supports('(animation-timeline: view()) and (animation-range: contain 0% contain 100%)');
  let dist = 0, active = -1;

  function filmsLayout() {
    if (!cells.length) return;
    if (still.matches) {
      filmsSec.style.removeProperty('height');
      根.classList.remove('has-pin');
      strip.style.transform = '';
      return;
    }
    根.classList.add('has-pin');
    dist = Math.max(0, strip.scrollWidth - innerWidth);
    strip.style.setProperty('--dist', dist);
    filmsSec.style.height = (innerHeight + dist * 1.1) + 'px';
  }
  function filmsTick() {
    if (!cells.length) return;
    if (!still.matches && !css) {
      const r = filmsSec.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
      strip.style.transform = `translateX(${(-p * dist).toFixed(1)}px)`;
    }
    const sr = filmsSec.getBoundingClientRect();
    const inView = sr.bottom > innerHeight * .3 && sr.top < innerHeight * .7;
    let best = -1, bd = Infinity;
    const mid = still.matches ? track.getBoundingClientRect().left + track.clientWidth / 2 : innerWidth / 2;
    cells.forEach((c, i) => {
      const fr = c.querySelector('.cell-frame').getBoundingClientRect();
      const d = Math.abs(fr.left + fr.width / 2 - mid);
      if (d < bd) { bd = d; best = i; }
    });
    if (best !== active) {
      active = best;
      cells.forEach((c, i) => c.classList.toggle('is-active', i === active));
      countEl.textContent = pad2(active + 1) + ' / ' + pad2(cells.length);
    }
    cells.forEach((c, i) => {
      const v = c.querySelector('video');
      const on = inView && i === active && !still.matches && !player.open;
      if (on) { if (v.paused) v.play().then(() => v.classList.add('is-on')).catch(() => {}); }
      else if (!v.paused) v.pause();
      if (!on) v.classList.remove('is-on');
    });
  }
  track.addEventListener('scroll', () => { if (still.matches) requestAnimationFrame(filmsTick); }, { passive: true });

  /* 播放层：这一格自己放大成播放层（FLIP），半路关从当前帧原路收回；放的是片段循环 */
  const pl = $('#player'), plBox = $('#plBox'), plBack = $('#plBack'), plMeta = $('#plMeta');
  const plPoster = $('#plPoster'), plVideo = $('#plVideo'), plPlay = $('#plPlay'), plClose = $('#plClose');
  const player = { open: false, cell: null, film: null, closing: null };
  const DUR = () => 毫秒('--播放层开', 340) * (coarse.matches ? 1.5 : 1);
  const EASE = () => 变量('--缓动-换') || 'ease-out';
  const boxTransform = (r, L) => `translate(${r.left - L.left}px,${r.top - L.top}px) scale(${r.width / L.width},${r.height / L.height})`;
  plPlay.setAttribute('aria-label', '▶');
  function finalRect() {
    const vw = innerWidth, vh = innerHeight, metaH = 72, pad = vw < 760 ? 16 : 48;
    let w = Math.min(vw - pad * 2, 1400), h = w * 9 / 16;
    if (h > vh - metaH - pad * 2) { h = vh - metaH - pad * 2; w = h * 16 / 9; }
    return { left: (vw - w) / 2, top: (vh - h - metaH) / 2, width: w, height: h };
  }
  function placePlayer() {
    const L = finalRect();
    Object.assign(plBox.style, { left: L.left + 'px', top: L.top + 'px', width: L.width + 'px', height: L.height + 'px' });
    Object.assign(plMeta.style, { left: L.left + 'px', top: (L.top + L.height + 18) + 'px', width: L.width + 'px' });
    return L;
  }
  function openFilm(i) {
    const f = FILMS[i] || {}, cell = cells[i];
    const src = cell.querySelector('.cell-frame');
    player.open = true; player.cell = cell; player.film = f;
    filmsTick();
    plPoster.src = 件(f.海报);
    plVideo.removeAttribute('src'); plVideo.load(); plVideo.classList.remove('is-on'); plVideo.controls = false;
    plPlay.hidden = !件(f.片段);
    plPlay.setAttribute('aria-label', f.标题 || '▶');
    $('#plTitle').textContent = f.标题 || ''; $('#plDur').textContent = f.片长 || ''; $('#plGenre').textContent = f.类型 || '';
    const L = placePlayer();
    pl.hidden = false;
    根.classList.add('is-locked');
    const first = src.getBoundingClientRect();
    plBox.getAnimations().forEach(a => a.cancel());
    if (still.matches) pl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
    else {
      const d = DUR();
      plBox.animate([{ transform: boxTransform(first, L) }, { transform: 'none' }], { duration: d, easing: EASE() });
      plBack.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d * .7, easing: 'linear' });
      plMeta.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], { duration: d, fill: 'both' });
    }
    (plPlay.hidden ? plClose : plPlay).focus({ preventScroll: true });
  }
  function closeFilm() {
    if (!player.open) return;
    const cell = player.cell;
    const L = { left: parseFloat(plBox.style.left), top: parseFloat(plBox.style.top), width: parseFloat(plBox.style.width), height: parseFloat(plBox.style.height) };
    const now = plBox.getBoundingClientRect();
    const to = cell.querySelector('.cell-frame').getBoundingClientRect();
    plBox.getAnimations().forEach(a => a.cancel());
    plVideo.pause();
    player.open = false;
    const done = () => {
      pl.hidden = true;
      [plBox, plBack, plMeta].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      plVideo.removeAttribute('src'); plVideo.load();
      根.classList.remove('is-locked');
      cell.querySelector('.cell-frame').focus({ preventScroll: true });
      filmsTick();
    };
    if (still.matches) { pl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150 }).finished.then(done); return; }
    const d = DUR() * .85;
    const a = plBox.animate([{ transform: boxTransform(now, L) }, { transform: boxTransform(to, L) }], { duration: d, easing: EASE(), fill: 'forwards' });
    plBack.animate([{ opacity: getComputedStyle(plBack).opacity }, { opacity: 0 }], { duration: d, fill: 'forwards' });
    plMeta.animate([{ opacity: 1 }, { opacity: 0, offset: .3 }, { opacity: 0 }], { duration: d, fill: 'forwards' });
    player.closing = a;
    a.finished.then(() => { if (!player.open) done(); }).catch(() => {});
  }
  strip.addEventListener('click', e => {
    const b = e.target.closest('.cell-frame'); if (!b) return;
    if (player.closing && !player.open) { [plBox, plBack, plMeta].forEach(el => el.getAnimations().forEach(x => x.cancel())); }
    openFilm(+b.closest('.cell').dataset.i);
  });
  plPlay.addEventListener('click', () => {
    if (!player.film || !件(player.film.片段)) return;
    plVideo.src = 件(player.film.片段);
    plVideo.controls = true; plVideo.classList.add('is-on'); plPlay.hidden = true;
    plVideo.play().catch(() => {});
    plVideo.focus({ preventScroll: true });
  });
  plClose.addEventListener('click', closeFilm);
  plBack.addEventListener('click', closeFilm);
  addEventListener('keydown', e => {
    if (!player.open) return;
    if (e.key === 'Escape') { e.preventDefault(); closeFilm(); }
    if (e.key === 'Tab') {
      const f = [plPlay, plVideo, plClose].filter(el => !el.hidden && el.offsetParent !== null && (el !== plVideo || plVideo.controls));
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ───────── 2 原片 → 成片：可拖的渲染线，进视口自己走一遍 ───────── */
  const 对照们 = [];
  $$('.cmp').forEach((el, k) => {
    const item = 列('对照')[k] || {};
    el.setAttribute('aria-label', [item.题, 字('原片标签') + ' / ' + 字('成片标签')].filter(Boolean).join('：'));
    const s = { x: 50, anim: 0, drag: false };
    const paint = () => {
      el.style.setProperty('--x', s.x.toFixed(2) + '%');
      el.style.setProperty('--xp', (s.x / 100 * el.clientWidth).toFixed(1) + 'px');
      el.setAttribute('aria-valuenow', Math.round(s.x));
    };
    const stop = () => { cancelAnimationFrame(s.anim); s.anim = 0; };
    const set = clientX => { const r = el.getBoundingClientRect(); s.x = clamp((clientX - r.left) / r.width * 100, 0, 100); paint(); };
    el.addEventListener('pointerdown', e => { stop(); s.drag = true; el.setPointerCapture(e.pointerId); set(e.clientX); });
    el.addEventListener('pointermove', e => { if (s.drag) set(e.clientX); });
    el.addEventListener('pointerup', () => { s.drag = false; });
    el.addEventListener('pointercancel', () => { s.drag = false; });
    el.addEventListener('keydown', e => {
      const step = e.shiftKey ? 20 : 5;
      if (e.key === 'ArrowLeft') s.x = clamp(s.x - step, 0, 100);
      else if (e.key === 'ArrowRight') s.x = clamp(s.x + step, 0, 100);
      else if (e.key === 'Home') s.x = 0; else if (e.key === 'End') s.x = 100; else return;
      e.preventDefault(); stop(); paint();
    });
    addEventListener('resize', paint);
    paint();
    const 对 = { 停: () => { stop(); 对.io && 对.io.disconnect(); s.x = 50; paint(); } };
    对照们.push(对);
    if (still.matches) return;
    // 进来时：0 → 100%（对照扫线）→ 停 300ms → 回到 50%（700ms），每组错开 160ms
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting || en.intersectionRatio < .55) return;   // 露出过半才扫，刚露一角不算
      io.disconnect();
      const A = 毫秒('--对照扫线', 1600), t0 = performance.now() + k * 160;
      s.x = 0; paint();
      const run = now => {
        const t = now - t0;
        if (t < 0) { s.anim = requestAnimationFrame(run); return; }
        if (t < A) s.x = 100 * easeInOut(t / A);
        else if (t < A + 300) s.x = 100;
        else if (t < A + 1000) s.x = 100 - 50 * easeOut((t - A - 300) / 700);
        else { s.x = 50; paint(); s.anim = 0; return; }
        paint(); s.anim = requestAnimationFrame(run);
      };
      s.anim = requestAnimationFrame(run);
    }), { threshold: .55 });
    对.io = io;
    io.observe(el);
  });

  /* ───────── 3 服务：剪字换词 ───────── */
  const slots = $$('.sv-row').map(row => {
    const el = $('.slot', row);
    const words = 拆($('.sv-words', row).textContent);
    el.innerHTML = '';
    words.forEach((w, i) => {
      const span = document.createElement('span'); span.className = 'w' + (i ? '' : ' is-on');
      for (let h = 0; h < 2; h++) { const x = document.createElement('span'); x.className = 'h'; x.textContent = w; span.appendChild(x); }
      el.appendChild(span);
    });
    const cut = document.createElement('i'); cut.className = 'cut'; el.appendChild(cut);
    return { el, ws: $$('.w', el), cut, i: 0 };
  }).filter(s => s.ws.length > 1);
  function swap(s) {
    const cur = s.ws[s.i], nx = s.ws[(s.i + 1) % s.ws.length];
    s.i = (s.i + 1) % s.ws.length;
    const [ct, cb] = cur.children, [nt, nb] = nx.children;
    const OUT = 变量('--缓动-出') || 'ease-in', IN = 变量('--缓动-主') || 'ease-out';
    const dOut = 毫秒('--换词出', 480), dIn = 毫秒('--换词进', 860);
    s.cut.animate([{ opacity: 0, transform: 'scaleX(0)' }, { opacity: .9, transform: 'scaleX(1)', offset: .35 }, { opacity: 0, transform: 'scaleX(1)' }], { duration: dOut * 1.3, easing: 'ease-out' });
    ct.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-.55em)', opacity: 0 }], { duration: dOut, easing: OUT, fill: 'forwards' });
    cb.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(.55em)', opacity: 0 }], { duration: dOut, easing: OUT, fill: 'forwards' })
      .finished.then(() => {
        cur.classList.remove('is-on'); [ct, cb].forEach(x => x.getAnimations().forEach(a => a.cancel()));
        nx.classList.add('is-on');
        nt.animate([{ transform: 'translateX(.55em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: dIn, easing: IN });
        nb.animate([{ transform: 'translateX(-.55em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: dIn, easing: IN });
      }).catch(() => {});
  }
  const svc = { timer: 0, beat: 0, hover: false, seen: false };
  function svcRun() {
    clearInterval(svc.timer); svc.timer = 0;
    if (still.matches || svc.hover || !svc.seen || document.hidden || !slots.length) return;
    // 每行每「换词间隔」换一次，各行错开
    svc.timer = setInterval(() => { swap(slots[svc.beat % slots.length]); svc.beat++; }, 毫秒('--换词间隔', 1800) / slots.length);
  }
  const svcSec = $('#services');
  svcSec.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { svc.hover = true; svcRun(); } });
  svcSec.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { svc.hover = false; svcRun(); } });
  new IntersectionObserver(es => { svc.seen = es[0].isIntersecting; svcRun(); }, { threshold: .2 }).observe(svcSec);

  /* ───────── 4 自研工具：流程卡一颗信号跑过每一步；点亮卡依次亮 ───────── */
  const 卡们 = $$('#cards .card').map((card, k) => {
    const item = 列('工具')[k] || {};
    const 条 = 拆($('.card-items', card).textContent);
    const 型 = item.画面 || (k === 0 ? '流程' : '点亮');
    const vis = $('.card-vis', card);
    if (!条.length) return null;
    if (型 === '流程') return 做流程(card, vis, 条);
    return 做点亮(vis, 条);
  }).filter(Boolean);

  function 做流程(card, vis, 条) {
    vis.innerHTML = '<div class="flow"><div class="grid"></div><div class="layer"><svg aria-hidden="true"><path/></svg><i class="dot"></i></div></div>';
    const layer = $('.layer', vis), path = $('path', vis), dot = $('.dot', vis), grid = $('.flow', vis);
    const nodes = 条.map(t => { const n = document.createElement('span'); n.className = 'node'; n.textContent = t; layer.appendChild(n); return n; });
    let pts = [];
    const place = () => {
      const W = vis.clientWidth, H = vis.clientHeight, n = nodes.length;
      const 行 = W < 520 && n > 3 ? 2 : 1;
      pts = nodes.map((nd, i) => {
        let x, y;
        if (行 === 1) { x = n === 1 ? .5 : .1 + .8 * i / (n - 1); y = n === 1 ? .5 : (i % 2 ? .62 : .38); }
        else { const per = Math.ceil(n / 2), r = Math.floor(i / per), c = i % per, cc = r ? per - 1 - c : c; x = per === 1 ? .5 : .16 + .68 * cc / (per - 1); y = r ? .68 : .32; }
        nd.style.left = (x * 100) + '%'; nd.style.top = (y * 100) + '%';
        return [x * W, y * H];
      });
      path.setAttribute('d', pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' '));
      dot.style.transform = `translate(${pts[0][0]}px,${pts[0][1]}px)`;
    };
    place(); addEventListener('resize', place);
    const st = { i: 0, timer: 0, seen: false };
    const step = () => {
      const hop = 毫秒('--流程每跳', 560);
      if (st.i >= nodes.length) {                        // 跑完一圈：停一拍，全暗，回起点
        nodes.forEach(n => n.classList.remove('is-on'));
        dot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: hop * .5, fill: 'forwards' }).finished.then(() => {
          dot.style.transform = `translate(${pts[0][0]}px,${pts[0][1]}px)`;
          dot.getAnimations().forEach(a => a.cancel());
        }).catch(() => {});
        st.i = 0; return;
      }
      const from = pts[Math.max(0, st.i - 1)], to = pts[st.i];
      const node = nodes[st.i];
      dot.animate([{ transform: `translate(${from[0]}px,${from[1]}px)` }, { transform: `translate(${to[0]}px,${to[1]}px)` }], { duration: hop * .8, easing: 变量('--缓动-换') || 'ease', fill: 'forwards' })
        .finished.then(() => { dot.style.transform = `translate(${to[0]}px,${to[1]}px)`; node.classList.add('is-on'); }).catch(() => {});
      st.i++;
    };
    const run = () => {
      clearInterval(st.timer); st.timer = 0;
      if (still.matches) { nodes.forEach(n => n.classList.add('is-on')); dot.hidden = true; return; }
      dot.hidden = false;
      if (!st.seen || document.hidden) return;
      st.timer = setInterval(step, 毫秒('--流程每跳', 560));
    };
    new IntersectionObserver(es => { st.seen = es[0].isIntersecting; run(); }, { threshold: .3 }).observe(vis);
    // 画布网格随鼠标微移（指数阻尼 k=8，差 <.3px 停帧）
    const g = { x: 0, y: 0, tx: 0, ty: 0, raf: 0, last: 0 };
    const gLoop = now => {
      const dt = Math.min(.05, (now - (g.last || now)) / 1000); g.last = now;
      const k = 1 - Math.exp(-8 * dt);
      g.x += (g.tx - g.x) * k; g.y += (g.ty - g.y) * k;
      grid.style.setProperty('--gx', g.x.toFixed(2) + 'px'); grid.style.setProperty('--gy', g.y.toFixed(2) + 'px');
      if (Math.abs(g.tx - g.x) < .3 && Math.abs(g.ty - g.y) < .3) { g.raf = 0; g.last = 0; return; }
      g.raf = requestAnimationFrame(gLoop);
    };
    card.addEventListener('pointermove', e => {
      if (still.matches || e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      g.tx = ((e.clientX - r.left) / r.width - .5) * -28; g.ty = ((e.clientY - r.top) / r.height - .5) * -20;
      if (!g.raf) g.raf = requestAnimationFrame(gLoop);
    });
    card.addEventListener('pointerleave', () => { g.tx = 0; g.ty = 0; if (!g.raf && !still.matches) g.raf = requestAnimationFrame(gLoop); });
    return { run };
  }
  function 做点亮(vis, 条) {
    const ul = document.createElement('ul'); ul.className = 'lights';
    const lis = 条.map(t => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); return li; });
    vis.appendChild(ul);
    const st = { i: -1, timer: 0, seen: false };
    const run = () => {
      clearInterval(st.timer); st.timer = 0;
      if (still.matches) { lis.forEach(p => p.classList.add('is-on')); return; }
      if (!st.seen || document.hidden) return;
      const step = () => {
        st.i = (st.i + 1) % (lis.length + 2);   // 依次亮，全亮停一拍，再一起暗
        lis.forEach((p, j) => p.classList.toggle('is-on', st.i < lis.length ? j <= st.i : st.i === lis.length));
      };
      step(); st.timer = setInterval(step, 毫秒('--点亮间隔', 650));
    };
    new IntersectionObserver(es => { st.seen = es[0].isIntersecting; run(); }, { threshold: .3 }).observe(vis);
    return { run };
  }

  /* ───────── 滚动：时间码、顶栏、收尾 ───────── */
  const tc = $('#tc'), bar = $('#bar');
  const askSec = $('#ask'), askPin = $('#askPin'), askIn = $('.ask-in');
  const FPS = 24;
  const 总帧 = (() => {
    const m = String(字('片尾时间码')).match(/(\d+):(\d+):(\d+):(\d+)/);
    return m ? ((+m[1] * 60 + +m[2]) * 60 + +m[3]) * FPS + +m[4] : 90 * FPS;
  })();
  let ticking = false;
  function onScroll() {
    ticking = false;
    const max = Math.max(1, 根.scrollHeight - innerHeight);
    const p = clamp(scrollY / max, 0, 1);
    const fr = Math.round(p * 总帧), sec = Math.floor(fr / FPS);
    tc.textContent = `${pad2(Math.floor(sec / 3600))}:${pad2(Math.floor(sec / 60) % 60)}:${pad2(sec % 60)}:${pad2(fr % FPS)}`;
    bar.classList.toggle('is-solid', scrollY > 40);
    filmsTick();
    // 收尾：两行短词从错开走到对齐（前 60%），询价被渲染线从左扫出来（25%–70%）
    if (!still.matches) {
      const r = askSec.getBoundingClientRect();
      const q = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
      askPin.style.setProperty('--p', easeInOut(clamp(q / .6, 0, 1)).toFixed(4));
      askPin.style.setProperty('--r', easeInOut(clamp((q - .25) / .45, 0, 1)).toFixed(4));
    } else { askPin.style.setProperty('--p', 1); askPin.style.setProperty('--r', 1); }
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', req, { passive: true });

  $('.bar .ask').addEventListener('click', e => {
    e.preventDefault();
    const y = askSec.offsetTop + Math.max(0, askSec.offsetHeight - innerHeight);
    scrollTo({ top: y, behavior: still.matches ? 'auto' : 'smooth' });
    const 到了 = () => { onScroll(); const a = $('.ask-link'); if (a) a.focus({ preventScroll: true }); };
    if (still.matches) 到了();
    else { let t = 0; const 等 = () => { if (Math.abs(scrollY - y) < 2 || ++t > 90) 到了(); else requestAnimationFrame(等); }; requestAnimationFrame(等); }
  });

  /* ───────── 滚动进场：只进一次，第一次滚动才上膛 ───────── */
  let armed = false;
  function arm() {
    if (armed || still.matches) return; armed = true;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.remove('rv-pre'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    let n = 0;
    $$('[data-rv]').forEach(el => {
      if (el.getBoundingClientRect().top > innerHeight * .94) {
        el.classList.add('rv-pre'); el.style.transitionDelay = `calc(var(--错开) * ${n++ % 3})`; io.observe(el);
      }
    });
  }
  ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, arm, { once: true, passive: true }));

  /* 齿孔对齐：同一条胶片里每段齿孔从同一个原点排，接缝处不出半个孔 */
  function alignPerfs() {
    [strip, $('#pairs')].forEach(box => {
      const x0 = box.getBoundingClientRect().left;
      $$('.perfs', box).forEach(el => {
        const mm = el.getBoundingClientRect().height / 5.5, pitch = mm * 4.75 || 1;
        const off = (el.getBoundingClientRect().left - x0) % pitch;
        el.style.setProperty('--perf-x', (-off).toFixed(2) + 'px');
      });
    });
  }

  /* ───────── 启动 ───────── */
  function 换词字号() {
    slots.forEach(s => {
      s.el.style.fontSize = '';
      const 量 = document.createRange();
      const 宽 = Math.max(...s.ws.map(w => { 量.selectNodeContents(w.firstChild); return 量.getBoundingClientRect().width; }));   // 最长那一项的字宽
      const 行 = s.el.parentElement, 整行 = 行.clientWidth, 字号 = parseFloat(getComputedStyle(s.el).fontSize);
      const 独占一行 = getComputedStyle(s.el).flexBasis === '100%';                      // 窄屏：换词自己一行
      const 同行 = 独占一行 ? 整行 : 整行 - [...行.children].filter(c => c !== s.el).reduce((n, c) => n + c.getBoundingClientRect().width, 0) - 2 * (parseFloat(getComputedStyle(行).columnGap) || 0);
      // 宽屏先缩字号留在大词同一行（最多缩到六成），再长才让它换到下一行；窄屏按整行宽缩，都不折行
      const 可用 = 宽 <= 同行 || 同行 / 宽 >= .6 ? 同行 : 整行;
      if (宽 > 可用 && 可用 > 0) s.el.style.fontSize = (字号 * 可用 / 宽 * .98).toFixed(2) + 'px';
    });
  }
  function layout() {
    换词字号();
    heroMeasure(); heroPaint(); filmsLayout(); alignPerfs(); onScroll();
    askPin.style.setProperty('--卡宽', (askIn.getBoundingClientRect().width || 320) + 'px');
  }
  let rz = 0;
  addEventListener('resize', () => {
    if (player.open) { plBox.getAnimations().forEach(a => a.finish()); placePlayer(); }   // 转屏、改窗口：播放层和关闭按钮立刻跟上
    clearTimeout(rz); rz = setTimeout(layout, 120);
  });
  document.addEventListener('visibilitychange', () => { svcRun(); 卡们.forEach(c => c.run()); });
  still.addEventListener('change', () => {
    if (still.matches) {
      cancelAnimationFrame(hero.raf); hero.raf = 0; hero.v = 0;
      对照们.forEach(c => c.停());                                   // 待触发和正在跑的扫线都撤掉，分界线回 50%
      slots.forEach(s => {                                          // 服务词回第一项
        s.ws.forEach(w => { w.classList.remove('is-on'); [...w.children].forEach(h => h.getAnimations().forEach(a => a.cancel())); });
        s.cut.getAnimations().forEach(a => a.cancel());
        s.i = 0; s.ws[0].classList.add('is-on');
      });
    }
    layout(); hero.mode = 'rest'; hero.x = REST; heroPaint(); svcRun(); 卡们.forEach(c => c.run());
  });
  const start = () => { layout(); heroInit(); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  layout();
})();
