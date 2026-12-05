import { createPixels } from './pixels.js';

// ---------- 内容 ----------
const FILMS = [
  { id: 270, title: '从渔火到世界之城', type: '深圳城市形象片', len: '01:54', clip: 'film-01', letterbox: true, stills: ['270-1', '270-3', '270-2', '270-4'] },
  { id: 269, title: '巧娘·上集', type: '国风剧情动画', len: '02:12', clip: 'film-02', stills: ['269-4', '269-1', '269-2', '269-3'] },
  { id: 282, title: '新中式女装', type: '时尚广告', len: '00:28', clip: 'film-03', portrait: true, stills: ['282-1', '282-2', '282-3', '282-4'] },
  { id: 272, title: '致敬经典名场面', type: '创意广告', len: '00:30', clip: 'film-04', stills: ['272-1', '272-2', '272-3', '272-4'] },
  { id: 271, title: '管道里的古装喜剧', type: '品牌剧情短片', len: '01:11', clip: 'film-05', clipAsp: 640 / 308, stills: ['271-2', '271-3', '271-4', '271-1'] },
  { id: 267, title: '母女的淋浴时光', type: '卫浴产品广告', len: '00:57', clip: 'film-07', clipAsp: 640 / 314, stills: ['267-1', '267-4', '267-2'] },
  { id: 343, title: '巧娘·下集', type: '国风剧情动画', len: '01:48', clip: 'film-08', stills: ['343-3', '343-2', '343-1', '343-4'] },
];
const SERVICES = [
  { lab: '内容 CONTENT', w: '剪辑', en: 'Editing', img: '272-2' },
  { lab: '内容 CONTENT', w: 'AI 电影', en: 'AI Film', img: '343-3' },
  { lab: '搭建 BUILD', w: '网站', en: 'Websites', img: '270-4' },
  { lab: '搭建 BUILD', w: 'Agent 工作流', en: 'Agent Workflows', img: '271-3' },
  { lab: '搭建 BUILD', w: '自定义工具', en: 'Custom Tools', img: '269-3' },
];
const SCENES = ['enter', 'intro', 'cloud', 'works', 'tools', 'studio'];
const MENU = [['进入', 'Enter'], ['服务', 'Services'], ['片场', 'Reel'], ['作品', 'Works'], ['工具', 'Tools'], ['询价', 'Enquire']];
const INTRO_BG = ['270-1', '343-3', '271-3', '269-3', '272-3', '267-1', '270-3', '343-2'];
// 入口图：1–3 张，每张一个宽版（16:9）和一个竖版（9:16，手机用）。多于一张时轮换。
const ENTRY_IMAGES = [
  { wide: 'media/hero/hero-1.webp', tall: 'media/hero/hero-1-tall.webp' },
];
// 文件还没到时的占位
const ENTRY_PLACEHOLDER = [{ wide: 'media/stills/e-1.webp', tall: 'media/stills/e-1.webp' }];
const LOOK_HERO = { dim: .8, shimmer: matchMedia('(pointer: coarse)').matches ? .05 : .07, warm: .03, ht: .12, zoom: .04 };
const LOOK_STILL = { dim: .5, shimmer: .3, warm: .38, ht: .86 };
const probe = src => new Promise(r => { const im = new Image(); im.onload = () => r(true); im.onerror = () => r(false); im.src = src; });
async function resolveEntry() {
  const ok = [];
  for (const e of ENTRY_IMAGES) {
    if (!(await probe(e.wide))) continue;
    ok.push({ wide: e.wide, tall: (e.tall && await probe(e.tall)) ? e.tall : e.wide });
  }
  return ok.length ? { list: ok, look: LOOK_HERO, hero: true } : { list: ENTRY_PLACEHOLDER, look: LOOK_STILL, hero: false };
}

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (rm) root.classList.add('rm');
const stage = $('#stage');
const TRANS = 800; // 换屏时长，CSS 的 --dur 同步
const sections = Object.fromEntries($$('.scene').map(s => [s.dataset.scene, s]));
const px = createPixels($('#pxfx'));
let gl = null, paused = false, cur = -1, stepLock = 0;
const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 520;
if (phone) root.classList.add('phone');
// 视口高度后备（不支持 dvh 的浏览器）
function setVH() { root.style.setProperty('--app-h', innerHeight + 'px'); }
setVH(); addEventListener('resize', setVH); addEventListener('orientationchange', () => setTimeout(setVH, 200));
// 禁止双指缩放和页面滚动
['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));

// ---------- 构建 DOM ----------
const play = '<svg viewBox="0 0 12 12"><path d="M2 1l9 5-9 5z"/></svg>';
function filmCard(f, still) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sc f px-hover';
  b.style.setProperty('--ar', f.portrait ? '9/16' : '4/3');
  b.setAttribute('aria-label', `播放 ${f.title}`);
  b.innerHTML = `<img src="media/stills/${still}.webp" alt="" loading="lazy"><span class="lb"><span class="play">${play}</span><span><b>${f.title}</b><span class="lat">${f.type} · ${f.len}</span></span></span>`;
  b.addEventListener('click', () => openPlayer(f, b));
  return b;
}
function textCard(h, en, items) {
  const d = document.createElement('div'); d.className = 'sc t';
  d.innerHTML = `<h4>${h}</h4><p class="lat">${en}</p><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
  return d;
}
(function buildStrips() {
  const ts = $('#toolStrip');
  ts.append(textCard('内容', 'CONTENT', ['剪辑', 'AI 电影']), filmCard(FILMS[0], '270-1'),
    textCard('搭建', 'BUILD', ['网站', 'Agent 工作流', '自定义工具']), filmCard(FILMS[2], '282-2'),
    filmCard(FILMS[1], '269-4'), filmCard(FILMS[4], '271-3'));
  const cs = $('#closeStrip');
  [[6, '343-4'], [3, '272-1'], [2, '282-3'], [0, '270-2'], [5, '267-4'], [1, '269-2'], [4, '271-4']].forEach(([i, s]) => cs.append(filmCard(FILMS[i], s)));
  const wl = $('#worksList');
  FILMS.forEach(f => { const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button'; b.textContent = `${f.title} · ${f.type} · ${f.len}`; b.addEventListener('click', () => openPlayer(f, b)); li.append(b); wl.append(li); });
})();

// 服务卡堆
const stack = $('#stack');
const cards = SERVICES.map((s, i) => {
  const c = document.createElement('article'); c.className = 'card panel';
  c.innerHTML = `<div class="th"><img src="media/stills/${s.img}.webp" alt=""></div><div class="tx"><p class="row lat"><span>${s.lab}</span><span>0${i + 1}/05</span></p><h3>${s.w}</h3><p class="en">${s.en}</p></div>`;
  stack.append(c); return c;
});
let top = 0, stackT = 0;
function layoutStack() { cards.forEach((c, i) => { const p = (i - top + cards.length) % cards.length; c.dataset.pos = String(p); c.setAttribute('aria-hidden', p ? 'true' : 'false'); }); }
function cycleStack() {
  const leaving = cards[top];
  leaving.dataset.pos = '-1';
  top = (top + 1) % cards.length;
  cards.forEach((c, i) => { if (c !== leaving) { const p = (i - top + cards.length) % cards.length; c.dataset.pos = String(p); c.setAttribute('aria-hidden', p ? 'true' : 'false'); } });
  setTimeout(() => { leaving.style.transition = 'none'; leaving.dataset.pos = '4'; leaving.offsetHeight; leaving.style.transition = ''; layoutStack(); }, 900);
  const r = leaving.getBoundingClientRect(), o = px.origin();
  if (!rm) px.scatter(r.left - o.left + r.width / 2, r.top - o.top + 10, 18);
  const arriving = cards.find(c => c.dataset.pos === '3');
  if (arriving && !rm) setTimeout(() => { if (SCENES[cur] === 'intro') px.burst(arriving, 0); }, 420);
}
layoutStack();
function stackRun(on) { clearInterval(stackT); if (on && !paused && !rm) stackT = setInterval(cycleStack, 2800); }

// 无 WebGL 时的背景
function fillStack(el, list, gray) {
  list.forEach((k, i) => { const im = new Image(); im.src = `media/stills/${k}.webp`; im.alt = ''; im.decoding = 'async'; if (!i) im.className = 'on'; if (gray && i % 2) im.style.filter = 'brightness(.38) grayscale(1)'; el.append(im); });
  let n = 0;
  return () => { const ims = el.children; ims[n].classList.remove('on'); n = (n + 1) % ims.length; ims[n].classList.add('on'); };
}
const fbIntro = fillStack($('.s-intro .fb-stack'), INTRO_BG, true);
let fbEnter = () => {};
function fillEntryFallback(ent) {
  const el = $('.s-enter .fb-stack'); el.textContent = '';
  const portrait = innerHeight > innerWidth;
  ent.list.forEach((e, i) => { const im = new Image(); im.src = portrait ? e.tall : e.wide; im.alt = ''; if (!i) im.className = 'on'; im.style.filter = `brightness(${ent.look.dim}) saturate(${ent.hero ? 1 : .8})`; el.append(im); });
  let n = 0;
  fbEnter = () => { const ims = el.children; if (ims.length < 2) return; ims[n].classList.remove('on'); n = (n + 1) % ims.length; ims[n].classList.add('on'); };
}
let fbT = 0;
setInterval(() => { if (!root.classList.contains('nogl') || paused || rm) return; fbT++; if (SCENES[cur] === 'intro' && fbT % 5 === 0) fbIntro(); if (SCENES[cur] === 'enter' && fbT % 8 === 0) fbEnter(); }, 1000);

// ---------- 入口字标铺满 ----------
// 桌面上把「进入」放在人物脸下方、字标字母上方；碰到星号就往右让
function placePill() {
  const btn = $('.enter-btn'); btn.style.top = ''; btn.style.marginLeft = '';
  const W = stage.clientWidth, H = stage.clientHeight;
  if (W <= 720 || H < 520) return;
  const sr = stage.getBoundingClientRect(), wm = $('.wordmark').getBoundingClientRect(), ast = $('.ast-big').getBoundingClientRect();
  const fs = parseFloat($('.wordmark').style.fontSize) || 100;
  const lettersTop = wm.top - sr.top + fs * .27, bh = btn.offsetHeight;
  const bottom = lettersTop - 14, top = Math.max(H * .5, bottom - bh);
  btn.style.top = (top + bh / 2) + 'px';
  const left = W / 2 - btn.offsetWidth / 2, astR = ast.right - sr.left, astT = ast.top - sr.top;
  if (top + bh > astT && left < astR + 12 && ast.left - sr.left < left + btn.offsetWidth) btn.style.marginLeft = (astR + 12 - left) + 'px';
}
function fitWordmark() {
  const wm = $('.wordmark'); const avail = wm.clientWidth;
  wm.style.fontSize = '100px';
  const w = [...wm.children].reduce((a, c) => a + c.getBoundingClientRect().width, 0);
  const full = avail / w * 100 * .985, cap = stage.clientHeight * (stage.clientHeight < 520 ? .22 : .42);
  wm.style.fontSize = Math.min(full, cap) + 'px';
  wm.style.justifyContent = full > cap ? 'flex-start' : '';
  placePill();
}

// ---------- 场景切换 ----------
const prog = $('#prog'), count = $('#count');
SCENES.forEach((n, i) => {
  const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button';
  b.setAttribute('aria-label', `${MENU[i][0]} ${MENU[i][1]}`); b.addEventListener('click', () => go(i));
  li.append(b); prog.append(li);
});
let settleT = 0;
function show(i, instant) {
  i = Math.max(0, Math.min(SCENES.length - 1, i));
  if (i === cur) return;
  const prev = cur >= 0 ? sections[SCENES[cur]] : null, next = sections[SCENES[i]];
  const quick = instant || rm;
  fpsMark(cur >= 0 && !quick ? `→ ${SCENES[i]}` : null, SCENES[i]);
  if (prev) {
    prev.classList.add('leave', 'moving'); prev.classList.remove('on');
    prev.querySelectorAll('video').forEach(v => v.pause());
    setTimeout(() => prev.classList.remove('leave', 'moving'), quick ? 0 : TRANS);
  }
  next.classList.add('on');
  if (!quick) {
    next.classList.add('enter-from', 'moving');
    requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('enter-from')));
    setTimeout(() => next.classList.remove('moving'), TRANS + 60);
  }
  cur = i;
  document.body.dataset.scene = SCENES[i];
  count.textContent = `0${i + 1} / 0${SCENES.length}`;
  $$('button', prog).forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  if (gl) gl.show(SCENES[i], quick);
  stackRun(SCENES[i] === 'intro');
  // 像素出现：先读完位置再写
  const els = $$('[data-px]', next);
  if (quick) els.forEach(e => e.classList.add('shown'));
  else px.burstAll(els.map((e, k) => [e, 180 + k * 70]));
  if (SCENES[i] === 'works' && !gl) centerFallbackGrid();
  clearTimeout(settleT);
  settleT = setTimeout(() => { if (gl && gl.settled) gl.settled(SCENES[i]); }, quick ? 300 : TRANS + 120);
}
const idxFromHash = () => { const n = (location.hash.match(/^#\/(\w+)/) || [])[1]; const i = SCENES.indexOf(n); return i < 0 ? 0 : i; };
function go(i) { i = Math.max(0, Math.min(SCENES.length - 1, i)); const h = '#/' + SCENES[i]; if (location.hash !== h) location.hash = h; else show(i); }
const step = d => go(cur + d);
addEventListener('hashchange', () => show(idxFromHash()));

// ---------- 输入 ----------
const anyModal = () => !!document.querySelector('dialog[open]');
// 滚轮 / 触控板：攒够一段就换一屏，换屏期间加 250ms 冷却都锁住；之后还在衰减的惯性尾巴不算新手势
let wLock = 0, wAcc = 0, wLastT = 0, wLastAbs = 0, wTail = false;
stage.addEventListener('wheel', e => {
  if (anyModal()) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const now = performance.now();
  const d = e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? innerHeight : 1), a = Math.abs(d);
  const gap = now - wLastT; wLastT = now;
  if (now < wLock) { wLastAbs = a; wTail = true; return; }
  if (wTail) { if (gap > 180 || a > wLastAbs * 1.6 + 2) wTail = false; else { wLastAbs = a; return; } }
  wLastAbs = a;
  if (gap > 250) wAcc = 0;
  wAcc += d;
  if (Math.abs(wAcc) > 40) { const dir = Math.sign(wAcc); wAcc = 0; if (tryStep(dir)) { wLock = now + TRANS + 250; wTail = true; } }
}, { passive: true });

// 手指滑动：一次滑动只换一屏；片云和片墙上，只有从上下 18% 起手的竖向快滑才换屏
let ts = null;
const edgeZone = y => { const k = y / innerHeight; return k < .18 || k > .82; };
stage.addEventListener('touchstart', e => {
  if (anyModal() || e.touches.length > 1) { ts = null; return; }
  const t = e.touches[0]; const sc = SCENES[cur];
  ts = { x: t.clientX, y: t.clientY, t: performance.now(), pan: sc === 'cloud' || sc === 'works', edge: edgeZone(t.clientY) };
}, { passive: true });
stage.addEventListener('touchmove', e => { if (e.touches.length > 1) ts = null; if (!e.target.closest('.strip')) e.preventDefault(); }, { passive: false });
stage.addEventListener('touchcancel', () => { ts = null; }, { passive: true });
stage.addEventListener('touchend', e => {
  if (!ts) return; const s0 = ts; ts = null;
  const t = e.changedTouches[0]; const dx = t.clientX - s0.x, dy = t.clientY - s0.y, dt = Math.max(1, performance.now() - s0.t);
  if (s0.pan && !s0.edge) return;
  const ay = Math.abs(dy), v = ay / dt;
  if (ay < Math.abs(dx) * 1.6) return;
  if (!(ay > 70 || (ay > 32 && v > .45))) return;
  tryStep(dy < 0 ? 1 : -1);
}, { passive: true });
function tryStep(d) {
  const now = performance.now(), n = cur + d;
  if (now < stepLock || n < 0 || n >= SCENES.length) return false;
  stepLock = now + TRANS + 250; step(d); return true;
}

addEventListener('keydown', e => {
  const k = e.key;
  if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'k') { e.preventDefault(); if ($('#menu').open) closeModal($('#menu')); else openMenu($('#menuBtn')); return; }
  if (anyModal() || e.target.closest('input,textarea')) return;
  if (['ArrowDown', 'PageDown'].includes(k) || (k === ' ' && !e.target.closest('button'))) { e.preventDefault(); step(1); }
  else if (['ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); step(-1); }
  else if (k === 'Home') go(0); else if (k === 'End') go(SCENES.length - 1);
  else if (k === 'Enter' && SCENES[cur] === 'enter' && !e.target.closest('button,a')) go(1);
});

document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(+g.dataset.go); return; }
  const s = e.target.closest('[data-step]'); if (s) { step(+s.dataset.step); return; }
  const q = e.target.closest('[data-enquire]'); if (q) { openModal($('#enquire'), q); return; }
});
$('#menuBtn').addEventListener('click', e => openMenu(e.currentTarget));

// 悬停散开
stage.addEventListener('pointerover', e => {
  if (rm || paused || e.pointerType !== 'mouse') return;
  const el = e.target.closest('.btn-p,.sc.f,.tool');
  if (!el || el.contains(e.relatedTarget)) return;
  px.scatter(e.clientX, e.clientY, 8);
});

// 动效开关
$('#motionBtn').addEventListener('click', e => {
  paused = !paused; root.classList.toggle('still', paused);
  e.currentTarget.setAttribute('aria-pressed', String(paused));
  $('#motionState').textContent = paused ? '关' : '开';
  if (gl) gl.setPaused(paused);
  stackRun(SCENES[cur] === 'intro');
  $$('.grid-css video').forEach(v => paused ? v.pause() : null);
});

// ---------- 弹窗 ----------
let opener = null;
function openModal(d, from) {
  if (d.open) return;
  $$('dialog[open]').forEach(x => x.close());
  opener = from || document.activeElement;
  d.showModal(); root.classList.add('locked'); fitModal();
  const f = d.querySelector('input,#menuList button,video'); if (f) f.focus();
}
function closeModal(d) { if (d.open) d.close(); }
const vv = window.visualViewport;
function fitModal() {
  const d = document.querySelector('dialog[open]'); if (!d || !vv) return;
  d.style.height = vv.height + 'px'; d.style.top = vv.offsetTop + 'px';
}
if (vv) { vv.addEventListener('resize', fitModal); vv.addEventListener('scroll', fitModal); }
document.addEventListener('focusin', e => { const i = e.target.closest('dialog input'); if (i) setTimeout(() => { fitModal(); i.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 320); });
$$('dialog').forEach(d => {
  d.addEventListener('close', () => {
    root.classList.remove('locked'); d.style.height = ''; d.style.top = '';
    if (d.id === 'player') { const v = $('#pVideo'); v.pause(); v.removeAttribute('src'); v.load(); }
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) closeModal(d); });
});
$('#enqForm').addEventListener('submit', e => { e.preventDefault(); $('#enqDone').textContent = '联系方式即将开放'; });

// ⌘K
const ml = $('#menuList');
MENU.forEach(([zh, en], i) => {
  const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button';
  b.innerHTML = `<span class="n lat">0${i + 1}</span><span class="zh">${zh}</span><span class="en lat">${en}</span>`;
  b.addEventListener('click', () => { closeModal($('#menu')); if (i === 5) { go(5); setTimeout(() => openModal($('#enquire'), $('.close-info .btn')), TRANS); } else go(i); });
  li.append(b); ml.append(li);
});
function openMenu(from) {
  $$('button', ml).forEach((b, i) => { b.classList.toggle('cur', i === cur); b.classList.remove('sel'); });
  openModal($('#menu'), from);
  const b = $$('button', ml)[Math.max(0, cur)]; b && b.focus();
}
ml.addEventListener('keydown', e => {
  const bs = $$('button', ml); const i = bs.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length].focus(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
});

// 播放器
function openPlayer(f, from) {
  const v = $('#pVideo'), fr = $('#pFrame'), note = $('#pNote');
  $('#pTitle').textContent = f.title; $('#pMeta').textContent = `${f.type} · ${f.len}`;
  fr.className = 'p-frame' + (f.portrait ? ' pt' : '');
  v.poster = `media/stills/${f.stills[0]}.webp`;
  note.className = 'p-note lat'; note.textContent = '';
  const srcs = ['', `media/clips/${f.clip}.mp4`];
  let k = 0;
  v.onerror = () => {
    k++;
    if (k === 1) { v.src = srcs[1]; v.loop = true; v.muted = true; note.textContent = '7 秒预览'; note.classList.add('show'); if (f.letterbox) fr.classList.add('lb'); v.play().catch(() => {}); }
    else { note.textContent = '影片暂时无法播放'; note.classList.add('show', 'err'); fr.classList.remove('lb'); v.removeAttribute('src'); }
  };
  v.onerror();
  openModal($('#player'), from);
  v.play().catch(() => {});
}

// ---------- 无 WebGL：平面片墙 + CSS 片云 ----------
function buildFallbacks() {
  if ($('#cloudCss').firstChild) return;
  const cw = $('#cloudCss'); const w = document.createElement('div'); w.className = 'cw'; cw.append(w);
  let n = 0;
  FILMS.forEach(f => f.stills.forEach(s => {
    const im = new Image(); im.src = `media/stills/${s}.webp`; im.alt = '';
    const a = n * 2.399, r = 260 + (n % 5) * 70, wd = f.portrait ? 120 : 200 + (n % 3) * 40;
    im.style.width = wd + 'px'; im.style.height = (f.portrait ? wd * 16 / 9 : wd * .75) + 'px';
    im.style.transform = `translate(-50%,-50%) rotateY(${a}rad) translateZ(${r}px) translateY(${((n * 37) % 300) - 150}px)`;
    w.append(im); n++;
  }));
  const g = $('#gridCss'); const wrap = document.createElement('div'); wrap.className = 'gwrap'; g.append(wrap);
  const mob = innerWidth < 720, tw = mob ? Math.round(innerWidth * .64) : 420, th = Math.round(tw * 1.12), cols = 7, rows = 5;
  wrap.style.gridTemplateColumns = `repeat(${cols},${tw}px)`; wrap.style.gridAutoRows = th + 'px';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const f = FILMS[(c + r * 3) % FILMS.length];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tile';
    b.innerHTML = `<img src="media/stills/${f.stills[(r + c) % f.stills.length]}.webp" alt=""><span class="tt">${f.title}</span><span class="tg lat">${f.type} · ${f.len}</span>`;
    b.addEventListener('click', ev => { if (!g.dataset.moved) openPlayer(f, b); });
    wrap.append(b);
  }
  let ox = 0, oy = 0, st = null;
  const W = () => cols * (tw + 14), H = () => rows * (th + 14);
  const apply = () => { wrap.style.transform = `translate(${ox}px,${oy}px)`; };
  window.centerFallbackGrid = () => { ox = (g.clientWidth - W()) / 2; oy = (g.clientHeight - H()) / 2; apply(); mark(); };
  const mark = () => { const cx = g.clientWidth / 2, cy = g.clientHeight / 2; [...wrap.children].forEach(t => { const r = t.getBoundingClientRect(), o = g.getBoundingClientRect(); t.classList.toggle('c', cx > r.left - o.left && cx < r.right - o.left && cy > r.top - o.top && cy < r.bottom - o.top); }); };
  g.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && edgeZone(e.clientY)) return; st = [e.clientX - ox, e.clientY - oy, e.clientX, e.clientY]; delete g.dataset.moved; });
  g.addEventListener('pointermove', e => { if (!st) return; if (Math.hypot(e.clientX - st[2], e.clientY - st[3]) > 6) g.dataset.moved = '1'; ox = Math.min(0, Math.max(g.clientWidth - W(), e.clientX - st[0])); oy = Math.min(0, Math.max(g.clientHeight - H(), e.clientY - st[1])); apply(); });
  addEventListener('pointerup', () => { if (st) { st = null; mark(); } });
}
function centerFallbackGrid() { window.centerFallbackGrid && window.centerFallbackGrid(); }

// WebGL 丢失时退回平面版
function toFallback() {
  if (root.classList.contains('nogl')) return;
  gl = null; root.classList.add('nogl'); buildFallbacks();
  const i = cur; cur = -1; show(i, true);
}

// ---------- 启动 ----------
async function boot() {
  // 两种字先到位，免得中途换字重排
  const zh = FILMS.map(f => f.title).join('') + SERVICES.map(s => s.w).join('') + MENU.map(m => m[0]).join('') + '服务片场作品工具询价目录关闭进入继续返回提交';
  try {
    await Promise.race([Promise.all([
      document.fonts.load('900 64px "Noto Serif SC"', zh), document.fonts.load('700 24px "Noto Serif SC"', zh),
      document.fonts.load('900 100px "Inter Tight"', 'spt'), document.fonts.load('300 100px "Inter Tight"', 'studio'), document.fonts.load('500 12px "Inter Tight"', 'AZ'),
    ]), new Promise(r => setTimeout(r, 3000))]);
  } catch (e) {}
  const ent = await resolveEntry();
  fillEntryFallback(ent);
  let ok = false;
  if (!/[?&]nogl\b/.test(location.search)) try {
    const c = document.createElement('canvas');
    ok = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) { ok = false; }
  if (ok) {
    try {
      const { createGL } = await import('./gl.js');
      const stills = [...new Set(FILMS.flatMap(f => f.stills).concat(INTRO_BG))];
      gl = await createGL($('#gl'), { films: FILMS, stills, introStills: INTRO_BG, entryImages: ent.list, entryLook: ent.look, sections, rm, phone, onLost: toFallback, onTileClick: (f) => openPlayer(f, $$('#worksList button')[FILMS.indexOf(f)]) });
    } catch (e) { gl = null; }
  }
  if (!gl) { root.classList.add('nogl'); buildFallbacks(); }
  root.classList.add('ready');
  fitWordmark();
  show(idxFromHash(), true);
  // 首屏也像素出现
  if (!rm) px.burstAll($$('[data-px]', sections[SCENES[cur]]).map((e, k) => [e, 120 + k * 80]));
  let rzT = 0; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(fitWordmark, 120); });
  if (fpsOn) fpsStart();
}

// ---------- ?fps：逐屏、逐次换屏记录帧时长 ----------
const fpsQ = new URLSearchParams(location.search).get('fps');
const fpsOn = fpsQ !== null, fpsAuto = fpsQ === 'auto';
const fpsData = {}; let fpsBucket = null, fpsT = 0;
window.__fps = fpsData;
function fpsMark(trans, scene) {
  if (!fpsOn) return;
  clearTimeout(fpsT);
  fpsBucket = trans || scene;
  if (trans) fpsT = setTimeout(() => { fpsBucket = scene; }, TRANS + 150);
}
function fpsStart() {
  let lastF = 0, lastR = 0;
  const tick = now => {
    const r = gl ? gl.stats.renders : 0;
    if (lastF && fpsBucket && !document.hidden) { const b = fpsData[fpsBucket] || (fpsData[fpsBucket] = { ms: [], renders: 0 }); b.ms.push(now - lastF); b.renders += r - lastR; }
    lastF = now; lastR = r; requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  if (fpsAuto) fpsRun();
}
function fpsReport() {
  const rows = Object.entries(fpsData).map(([k, b]) => {
    const a = b.ms.slice().sort((x, y) => x - y), n = a.length || 1;
    return { 段: k, 帧数: a.length, 平均ms: +(a.reduce((s, x) => s + x, 0) / n).toFixed(2), p95ms: +(a[Math.floor(n * .95)] || 0).toFixed(2), 最长ms: +(a[n - 1] || 0).toFixed(1), 超25ms: a.filter(x => x > 25).length, 实际重画: b.renders };
  });
  console.table(rows);
  window.__fpsReport = JSON.stringify(rows);
  return rows;
}
window.__fpsPrint = fpsReport;
async function fpsRun() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const ses = k => { delete fpsData[k]; fpsBucket = k; };
  await wait(1200);
  for (let i = 0; i < SCENES.length; i++) {
    if (i !== cur) { go(i); await wait(TRANS + 200); }
    ses(SCENES[i]); await wait(4000);
    if ((SCENES[i] === 'cloud' || SCENES[i] === 'works') && gl) { ses(SCENES[i] + ' 拖动'); gl.fling(-26, 6); await wait(2000); }
  }
  go(0); await wait(TRANS + 100);
  clearTimeout(fpsT); fpsBucket = null;
  fpsReport();
}
boot();
