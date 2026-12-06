/* main.js：片单换片、平滑滚动、工作室大字揭开、类型换场、联系小窗。
   所有字、片、图都从 window.内容 读；时长和缓动从 搭配.css 的变量读，换搭配手感跟着换。
   只用一个 requestAnimationFrame 循环；只动 transform 和 opacity。 */
(() => {
  const 内容 = window.内容 || {};
  const 列表 = 内容.列表 || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const 根 = document.documentElement;
  根.classList.add('js');
  const 少动 = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (少动) 根.classList.add('rm');
  const 窄屏 = matchMedia('(max-width: 760px)').matches;
  const 细指 = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const 夹 = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- 读搭配变量 ---------- */
  const 样 = getComputedStyle(根);
  const 毫秒 = (名, 缺省) => {
    const v = 样.getPropertyValue(名).trim();
    const n = parseFloat(v);
    if (!isFinite(n)) return 缺省;
    return /ms$/.test(v) ? n : /s$/.test(v) ? n * 1000 : n;
  };
  const 换时 = 毫秒('--时长-换', 900), 慢 = 毫秒('--时长-慢', 950), 中 = 毫秒('--时长-中', 560);
  const 主缓字 = 样.getPropertyValue('--缓动-主').trim() || 'ease-in-out', 出缓字 = 样.getPropertyValue('--缓动-出').trim() || 'ease-out';

  /* ---------- 片单数据：广告 + 长片 ---------- */
  const 片 = [];
  ['广告', '长片'].forEach(组 => {
    const 行 = $$(`.col[data-组="${组}"] .row`);
    (列表[组] || []).forEach((f, i) => {
      const row = 行[i];
      if (!row) return;
      row.querySelector('.src')?.remove();
      row.querySelector('.num').textContent = '[' + String(i + 1).padStart(2, '0') + ']';
      片.push({ ...f, 组, 组序: i, 组长: (列表[组] || []).length, row, b: row.querySelector('.row-b'), run: row.querySelector('.run') });
    });
  });
  const N = 片.length;
  片.forEach((f, k) => { f.k = k; f.源 = 窄屏 && f.小片段 ? f.小片段 : f.片段; });

  /* ---------- 首屏两层画面 ---------- */
  const 层 = $$('.hero .layer').map(el => ({ el, in: el.firstElementChild, img: el.querySelector('.poster'), v: el.querySelector('video'), tints: $$('.tint', el), film: -1 }));
  层.forEach(l => {
    l.v.muted = true;
    const 有帧 = () => { l.v.classList.add('有帧'); 载度(l, 1); };
    l.v.addEventListener('loadeddata', 有帧);
    l.v.addEventListener('progress', () => 载度(l));
    l.v.addEventListener('canplaythrough', () => 载度(l, 1));
  });
  function 载度(l, 定) {
    const f = 片[l.film];
    if (!f) return;
    let p = 定;
    if (p == null) { const v = l.v; p = v.duration && v.buffered.length ? v.buffered.end(v.buffered.length - 1) / v.duration : 0; }
    f.载 = Math.max(f.载 || 0, p);
    f.b.style.setProperty('--载', f.载.toFixed(3));
  }
  function 装(l, k) {
    if (l.film === k) return;
    const f = 片[k];
    l.film = k;
    l.v.classList.remove('有帧');
    l.img.src = f.封面;
    const 焦 = f.焦点 || [.5, .5];
    l.el.style.setProperty('--焦点', `${焦[0] * 100}% ${焦[1] * 100}%`);
    l.v.src = f.源;
    if (少动) l.v.preload = 'metadata';
  }

  // 片单压在画面上：按封面在片单那一块的亮度定遮罩深浅，亮画面压深一点，暗画面几乎不压
  const 遮罩 = $('.hero .scrim'), 量布 = document.createElement('canvas');
  量布.width = 32; 量布.height = 18;
  const 量笔 = 量布.getContext('2d', { willReadFrequently: true });
  function 亮度(f) {
    if (f.亮 != null) return Promise.resolve(f.亮);
    return new Promise(res => {
      const img = new Image();
      img.onload = () => {
        try {
          量笔.drawImage(img, 0, 0, 32, 18);
          const [x, y, w, h] = 窄屏 ? [0, 2, 20, 7] : [16, 5, 15, 7];
          const d = 量笔.getImageData(x, y, w, h).data;
          let s = 0;
          for (let i = 0; i < d.length; i += 4) s += (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255;
          f.亮 = s / (d.length / 4);
        } catch (e) { f.亮 = .5; }
        res(f.亮);
      };
      img.onerror = () => res(f.亮 = .5);
      img.src = f.封面;
    });
  }
  function 压暗(k) { 亮度(片[k]).then(l => { if (k === 当前) 遮罩.style.setProperty('--遮罩度', 夹((l - .12) / .5, .3, 1).toFixed(2)); }); }

  let 当前 = -1, 前 = 0, 换中 = null, 排队 = null, 首屏盖住 = false;
  const 标题 = $('.hero .title'), 类型 = $('.f-type'), 时长 = $('.f-len'), 计数 = $('.count');
  const 缩略 = $('.thumb'), 缩略图 = $('.thumb img');
  let 闪时 = 0;

  function 信息(k) {
    const f = 片[k];
    // 片名：旧的往上走，新的从下面进
    $$('.ti', 标题).slice(0, -1).forEach(s => s.remove());
    const 旧 = $('.ti', 标题);
    const 新 = document.createElement('span');
    新.className = 'ti';
    新.textContent = f.标题;
    if (旧 && 旧.textContent && !少动) {
      新.classList.add('入');
      标题.append(新);
      旧.classList.add('出');
      新.offsetWidth;
      新.classList.remove('入');
      setTimeout(() => 旧.remove(), 中 + 50);
    } else { 旧?.remove(); 标题.append(新); }
    标题.setAttribute('aria-label', f.标题);
    [[类型, f.类型], [时长, f.片长]].forEach(([el, t]) => { el.textContent = t; el.classList.remove('换'); el.offsetWidth; el.classList.add('换'); });
    计数.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    // 下一部缩略：粉条扫过，中间换图
    const 下 = 片[(k + 1) % N];
    clearTimeout(闪时);
    缩略.classList.remove('闪', '看');
    if (少动 || 缩略图.getAttribute('src') == null) 缩略图.src = 下.缩略;
    else { 缩略.offsetWidth; 缩略.classList.add('闪'); 闪时 = setTimeout(() => { 缩略图.src = 下.缩略; }, 中 * .5); }
    片.forEach((g, i) => { if (i === k) g.row.setAttribute('aria-current', 'true'); else { g.row.removeAttribute('aria-current'); g.run.style.transform = ''; } });
  }

  function 换(k, 自) {
    k = ((k % N) + N) % N;
    if (k === 当前 && !换中) return;
    if (换中) { 排队 = [k, 自]; return; }
    if (k === 当前) return;
    const A = 层[前], B = 层[1 - 前];
    装(B, k);
    if (!少动 && !首屏盖住) B.v.play().catch(() => {});
    信息(k);
    const 首次 = 当前 < 0;
    当前 = k;
    压暗(k);
    B.el.classList.add('前'); A.el.classList.remove('前');
    if (首次 || 少动) { 收尾(A, B); return; }
    const W = innerWidth, H = innerHeight;
    const bw = 窄屏 ? W * .56 : Math.min(W * .22, 340), bh = bw * 9 / 16;
    const p = 自 || { x: W * .62, y: H * .45 };
    const x0 = 夹(p.x - bw * .5, 0, W - bw), y0 = 夹(p.y - bh * .5, 0, H - bh);
    // 旧片停在当前这一帧：两条片同时在画面上解码会掉帧，定格也更像剪辑点
    A.v.pause();
    // 新片从点的地方开一个小框，染着色放大到满屏，再褪色：clip-path 和 opacity 交给合成器跑
    const 框 = `inset(${y0}px ${W - x0 - bw}px ${H - y0 - bh}px ${x0}px)`;
    const 动 = [B.el.animate([{ clipPath: 框 }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: 换时 * .62, easing: 主缓字, fill: 'both' })];
    const 色 = .92, 档 = [[0, .2], [.2, .4], [.4, .62]];
    B.tints.forEach((t, i) => {
      const [a, b] = 档[i], k = [];
      if (a > 0) k.push({ opacity: 0, offset: 0 }, { opacity: 0, offset: a });
      k.push({ opacity: 色, offset: a + (a ? .001 : 0) }, { opacity: 色, offset: b, easing: 出缓字 });
      k.push(i < 2 ? { opacity: 0, offset: b + .001 } : { opacity: 0, offset: 1 });
      if (i < 2) k.push({ opacity: 0, offset: 1 });
      动.push(t.animate(k, { duration: 换时, easing: 'linear' }));
    });
    换中 = { A, B };
    Promise.all(动.map(a => a.finished)).then(() => 收尾(A, B), () => 收尾(A, B));
  }
  function 收尾(A, B) {
    if (换中 && 换中.B !== B) return;
    B.el.getAnimations().forEach(a => a.cancel());
    A.v.pause();
    前 = 层.indexOf(B);
    换中 = null;
    if (排队) { const q = 排队; 排队 = null; if (q[0] !== 当前) return 换(q[0], q[1]); }
    // 下一部先备好：点「下一部」或手机点下一行时不黑屏
    setTimeout(() => { if (!换中) 装(层[1 - 前], (当前 + 1) % N); }, 120);
  }

  const 中心 = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  片.forEach((f, k) => {
    f.b.addEventListener('click', e => 换(k, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : 中心(f.b)));
    const 预备 = () => {
      if (!换中 && k !== 当前) 装(层[1 - 前], k);
      if (k !== 当前) { 缩略图.src = f.缩略; 缩略.classList.add('看'); }
    };
    f.b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') 预备(); });
    f.b.addEventListener('focus', 预备);
  });
  const 还原缩略 = () => { if (当前 < 0) return; 缩略.classList.remove('看'); 缩略图.src = 片[(当前 + 1) % N].缩略; };
  $('.lists').addEventListener('pointerleave', 还原缩略);
  $('.lists').addEventListener('focusout', e => { if (!$('.lists').contains(e.relatedTarget)) 还原缩略(); });
  $$('.hero [data-步]').forEach(b => b.addEventListener('click', e => 换(当前 + Number(b.dataset.步), e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : 中心(b))));
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea') || !$('#form').hidden) return;
    if (scrollY > innerHeight * .5) return;
    if (e.key === 'ArrowRight') { 换(当前 + 1, 中心(计数)); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { 换(当前 - 1, 中心(计数)); e.preventDefault(); }
  });

  if (N) {
    换(0);
    const 开场 = () => 根.classList.add('开场');
    层[前].img.complete ? requestAnimationFrame(开场) : 层[前].img.addEventListener('load', 开场, { once: true });
    setTimeout(开场, 900);
  }

  /* ---------- 平滑滚动（滚轮）：自己写的插值，键盘、滚动条、触屏照原生 ---------- */
  const 平滑 = 细指 && !少动;
  let 目标 = scrollY, 现 = scrollY;
  const 最多 = () => document.documentElement.scrollHeight - innerHeight;
  const 有窗 = () => !$('#form').hidden || !$('#menu').hidden;
  if (平滑) {
    addEventListener('wheel', e => {
      if (e.ctrlKey || 有窗()) return;
      if (e.target.closest && e.target.closest('textarea')) return;
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      目标 = 夹(目标 + d, 0, 最多());
    }, { passive: false });
  }
  addEventListener('scroll', () => { if (Math.abs(scrollY - 现) > 2) 目标 = 现 = scrollY; }, { passive: true });
  function 滚到(y) {
    y = 夹(y, 0, 最多());
    if (平滑) 目标 = y; else scrollTo({ top: y, behavior: 少动 ? 'auto' : 'smooth' });
  }
  $$('[data-滚到]').forEach(a => a.addEventListener('click', e => {
    const id = (a.getAttribute('href') || '').slice(1);
    const 去 = id && document.getElementById(id);
    if (!去) return;
    e.preventDefault();
    关菜单();
    滚到(去 === $('#work') ? 0 : 位.get(去) ?? 去.getBoundingClientRect().top + scrollY);
    去.setAttribute('tabindex', '-1');
    去.focus({ preventScroll: true });
  }));

  /* ---------- 各段位置：只在尺寸变时量，循环里只做算术 ---------- */
  const 工作室 = $('.studio'), 大字 = $('#big'), 片框 = $('.big-clip'), 色团 = $('.blob');
  const 类段 = $('.formats'), 联系 = $('.contact');
  const 位 = new Map();
  let 高 = innerHeight;
  // 大字：最长一行比版面宽时整体缩小，换字体、换字都不出界
  function 合宽() {
    $$('.big-h, .ct-big').forEach(h => {
      h.style.fontSize = '';
      const 宽 = h.clientWidth, 最 = Math.max(...$$('.lt', h).map(l => l.getBoundingClientRect().width));
      if (最 > 宽) h.style.fontSize = (parseFloat(getComputedStyle(h).fontSize) * 宽 / 最 * .985).toFixed(2) + 'px';
    });
  }
  function 量() {
    合宽();
    高 = innerHeight;
    [工作室, 大字, 类段, 联系].forEach(el => 位.set(el, el.getBoundingClientRect().top + scrollY));
    位.set('类高', 类段.offsetHeight);
    if (平滑) 目标 = 夹(目标, 0, 最多());
  }
  new ResizeObserver(() => 量()).observe(document.body);
  addEventListener('resize', 量);
  document.fonts && document.fonts.ready.then(量);

  /* ---------- 工作室大字、联系大字：进视口时擦出来 ---------- */
  const 揭 = el => el.classList.add('揭');

  /* ---------- 类型：一类一屏，小窗换场 ---------- */
  const 类 = 列表.类型 || [];
  类段.style.setProperty('--屏数', Math.max(1, 类.length));
  const 类名 = $$('.fm-n', 类段);
  类名.forEach((li, i) => { li.querySelector('.src')?.remove(); li.querySelector('.fm-no').textContent = String(i + 1).padStart(2, '0'); });
  const 窗 = $$('.fm-view .layer').map(el => ({ el, in: el.firstElementChild, img: el.querySelector('.poster'), v: el.querySelector('video'), film: -1 }));
  窗.forEach(l => { l.v.muted = true; l.v.addEventListener('loadeddata', () => l.v.classList.add('有帧')); });
  const 类线 = $('.fm-line i'), 类号 = $('.fm-cur'), 类总 = $('.fm-all');
  类总.textContent = String(类.length).padStart(2, '0');
  let 类当前 = -1, 类前 = 0, 类换 = null, 类在 = false;
  function 装窗(l, i) {
    if (l.film === i) return;
    l.film = i; l.v.classList.remove('有帧');
    l.img.src = 类[i].封面; l.v.src = 类[i].片段;
  }
  function 换类(i, 向) {
    if (i === 类当前 || !类[i]) return;
    if (类换) { 类换.待 = i; return; }
    const A = 窗[类前], B = 窗[1 - 类前];
    装窗(B, i);
    if (!少动 && 类在) B.v.play().catch(() => {});
    类名.forEach((li, j) => li.classList.toggle('on', j === i));
    类号.textContent = String(i + 1).padStart(2, '0');
    const 首 = 类当前 < 0;
    类当前 = i;
    B.el.classList.add('前'); A.el.classList.remove('前');
    if (首 || 少动) { 类收(A, B); return; }
    A.v.pause();
    const 起 = (向 || 1) > 0 ? 'inset(100% 0px 0px 0px)' : 'inset(0px 0px 100% 0px)';
    const 时 = { duration: 换时 * .85, easing: 主缓字, fill: 'both' };
    类换 = { A, B };
    Promise.all([B.el.animate([{ clipPath: 起 }, { clipPath: 'inset(0px 0px 0px 0px)' }], 时).finished,
      B.in.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], 时).finished]).then(() => 类收(A, B), () => 类收(A, B));
  }
  function 类收(A, B) {
    B.el.getAnimations().forEach(a => a.cancel()); B.in.getAnimations().forEach(a => a.cancel());
    A.v.pause();
    类前 = 窗.indexOf(B);
    const 待 = 类换 && 类换.待;
    类换 = null;
    if (待 != null && 待 !== 类当前) 换类(待, 待 > 类当前 ? 1 : -1);
    else if (类[类当前 + 1]) setTimeout(() => { if (!类换) 装窗(窗[1 - 类前], 类当前 + 1); }, 150);
  }
  if (类.length) 换类(0);

  /* ---------- 只在看得见时放片 ---------- */
  const 看片 = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !少动) v.play().catch(() => {}); else v.pause();
  }), { rootMargin: '10% 0px' });
  $$('.big-clip video, .ct-film video').forEach(v => { v.muted = true; if (少动) v.preload = 'none'; 看片.observe(v); });

  /* ---------- 光标：片单上的取景框 ---------- */
  const 光标 = $('.cursor');
  const 用光标 = 细指 && !少动;
  let mx = -100, my = -100, cx = -100, cy = -100;
  if (用光标) {
    根.classList.add('有光标');
    const 英雄 = $('.hero');
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      const 在 = !首屏盖住 && 英雄.contains(e.target) && !e.target.closest('.info');
      光标.classList.toggle('在', 在);
      光标.classList.toggle('热', 在 && !!e.target.closest('button'));
      if (cx < -50) { cx = mx; cy = my; }
    }, { passive: true });
    document.addEventListener('pointerleave', () => 光标.classList.remove('在'));
  }

  /* ---------- 顶栏：首屏上是差值混合的透明字；离开首屏换成当前屏颜色的实底条，往下滚收起、往上滚放回 ---------- */
  const 顶 = $('.top');
  let 区 = '', 累 = 0;
  const 暗字 = {};
  function 字暗(名) {
    if (暗字[名] != null) return 暗字[名];
    const 量 = document.createElement('i'); 量.style.color = `var(${名})`; 顶.append(量);
    const m = getComputedStyle(量).color.match(/[\d.]+/g) || [255, 255, 255]; 量.remove();
    return 暗字[名] = (.2126 * m[0] + .7152 * m[1] + .0722 * m[2]) / 255 < .5;
  }
  function 顶栏(y, 上次) {
    const 线 = y + 顶.offsetHeight;
    const 新区 = 线 <= 位.get(工作室) ? 'hero' : 线 <= 位.get(类段) ? 'studio' : 线 <= 位.get(联系) ? 'formats' : 'contact';
    if (新区 !== 区) {
      区 = 新区; 根.dataset.区 = 区;
      顶.classList.toggle('条', 区 !== 'hero');
      顶.classList.toggle('标暗', 区 !== 'hero' && 字暗({ studio: '--场字', formats: '--类字', contact: '--联系字' }[区]));
    }
    const d = y - (上次 < 0 ? y : 上次);
    累 = Math.sign(d) === Math.sign(累) ? 累 + d : d;
    if (区 === 'hero' || !$('#menu').hidden || 顶.contains(document.activeElement)) 顶.classList.remove('藏');
    else if (累 > 8) 顶.classList.add('藏');
    else if (累 < -8) 顶.classList.remove('藏');
  }
  顶.addEventListener('focusin', () => 顶.classList.remove('藏'));

  /* ---------- 唯一的 rAF 循环 ---------- */
  let 上帧 = performance.now(), 上y = -1;
  function 帧(now) {
    const dt = Math.min(64, now - 上帧); 上帧 = now;
    // 平滑滚动
    if (平滑 && Math.abs(目标 - 现) > .4) {
      现 += (目标 - 现) * (1 - Math.pow(1 - .11, dt / 16.67));
      if (Math.abs(目标 - 现) <= .4) 现 = 目标;
      scrollTo(0, 现);
    }
    const y = 平滑 ? 现 : scrollY;
    // 当前片的进度线
    const 前片 = 层[前].v, f = 片[当前];
    if (f && 前片.duration && !首屏盖住) f.run.style.transform = `scaleX(${(前片.currentTime / 前片.duration).toFixed(4)})`;
    if (y !== 上y) {
      const 上次 = 上y; 上y = y;
      顶栏(y, 上次);
      // 首屏被盖住就停片
      const 盖 = y >= 位.get(工作室) - 2;
      if (盖 !== 首屏盖住) {
        首屏盖住 = 盖;
        if (盖) { 层.forEach(l => l.v.pause()); 光标.classList.remove('在'); }
        else if (!少动) 层[前].v.play().catch(() => {});
      }
      // 工作室：色团视差、字里小片转正
      const st = 位.get(工作室);
      if (!少动) {
        色团.style.transform = `translate3d(0,${((y - st) * -.22).toFixed(1)}px,0)`;
        const bt = 位.get(大字) - y, q = 夹((高 - bt) / (高 + 大字.offsetHeight), 0, 1);
        片框.style.transform = `translate3d(0,${((.5 - q) * 70).toFixed(1)}px,0) rotate(${(-7 + 9 * q).toFixed(2)}deg)`;
      }
      if (位.get(大字) - y < 高 * .78) 揭(工作室);
      if (位.get(联系) - y < 高 * .6) 揭(联系);
      // 类型：按滚动进度挑第几类
      const ft = 位.get(类段) - y, fh = 位.get('类高');
      类在 = ft < 高 && ft + fh > 0;
      const 放 = 类在 && !少动;
      const 该放 = 类换 ? 类换.B : 窗[类前];
      窗.forEach(l => { if (l === 该放 && 放) { if (l.v.paused) l.v.play().catch(() => {}); } else if (!l.v.paused) l.v.pause(); });
      if (类.length) {
        const P = 夹(-ft / Math.max(1, fh - 高), 0, 1);
        类线.style.transform = `scaleX(${P.toFixed(4)})`;
        const i = Math.min(类.length - 1, Math.floor(P * 类.length * .999));
        if (i !== 类当前) 换类(i, y >= 上次 ? 1 : -1);
      }
    }
    // 光标跟随
    if (用光标) {
      cx += (mx - cx) * (1 - Math.pow(1 - .3, dt / 16.67));
      cy += (my - cy) * (1 - Math.pow(1 - .3, dt / 16.67));
      光标.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    }
    requestAnimationFrame(帧);
  }
  量();
  requestAnimationFrame(帧);

  /* ---------- 手机目录 ---------- */
  const 菜单 = $('#menu'), 菜单钮 = $('.menu-b');
  $$('.nav-l a').forEach(a => { const li = document.createElement('li'); const c = a.cloneNode(true); c.classList.remove('br'); li.append(c); 菜单.firstElementChild.append(li); c.addEventListener('click', e => { e.preventDefault(); a.click(); }); });
  {
    const li = document.createElement('li'); const b = $('.nav-r button').cloneNode(true); b.classList.remove('br'); li.append(b); 菜单.firstElementChild.append(li);
    b.addEventListener('click', () => { 关菜单(); 开表(b); });
  }
  const 钮字 = 菜单钮.firstElementChild, 字表 = 内容.字 || {};
  function 关菜单() { if (菜单.hidden) return; 菜单.hidden = true; 菜单钮.setAttribute('aria-expanded', 'false'); 钮字.textContent = 字表.目录 || ''; 根.style.overflow = ''; }
  菜单钮.addEventListener('click', () => {
    if (!菜单.hidden) return 关菜单();
    菜单.hidden = false; 菜单钮.setAttribute('aria-expanded', 'true'); 钮字.textContent = 字表.关闭 || ''; 根.style.overflow = 'hidden';
    菜单.querySelector('a')?.focus();
  });

  /* ---------- 询价小窗：模板不发信 ---------- */
  const 窗口 = $('#form'), 表 = $('.form', 窗口), 好 = $('.form-ok', 窗口);
  let 来处 = null, 关时 = 0;
  function 开表(从) {
    来处 = 从 || document.activeElement;
    clearTimeout(关时);
    窗口.hidden = false; 好.hidden = true;
    requestAnimationFrame(() => 窗口.classList.add('开'));
    表.querySelector('input').focus({ preventScroll: true });
  }
  function 关表() {
    if (窗口.hidden) return;
    窗口.classList.remove('开');
    关时 = setTimeout(() => { 窗口.hidden = true; }, 少动 ? 0 : 中);
    来处 && 来处.focus && 来处.focus({ preventScroll: true });
  }
  $$('[data-开表]').forEach(b => b.addEventListener('click', () => 开表(b)));
  $$('[data-关表]').forEach(b => b.addEventListener('click', 关表));
  表.addEventListener('submit', e => { e.preventDefault(); 好.hidden = false; });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!窗口.hidden) 关表(); else 关菜单();
  });
  // 焦点留在小窗里
  窗口.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const 可 = $$('input,textarea,button', 窗口).filter(el => !el.closest('[hidden]'));
    const 头 = 可[0], 尾 = 可[可.length - 1];
    if (e.shiftKey && document.activeElement === 头) { 尾.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === 尾) { 头.focus(); e.preventDefault(); }
  });
})();
