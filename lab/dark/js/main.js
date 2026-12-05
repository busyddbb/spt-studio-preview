import { createPixels } from './pixels.js';
import { createHeroFilm } from './hero.js';
import { createHeroB } from './hero-b.js';
import { createFormats } from './formats.js';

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
  { lab: '内容 CONTENT', w: 'AI 数字人口播', en: 'AI Presenter', img: '272-1' },
  { lab: '搭建 BUILD', w: 'Agent 工作流', en: 'Agent Workflows', img: '271-3' },
  { lab: '搭建 BUILD', w: '自定义工具', en: 'Custom Tools', img: '269-3' },
];
const SCENES = ['enter', 'intro', 'cloud', 'works', 'tools', 'studio'];
const MENU = [['进入', 'Enter'], ['服务', 'Services'], ['类型', 'Formats'], ['作品', 'Works'], ['工具', 'Tools'], ['询价', 'Enquire']];
const INTRO_BG = ['270-1', '343-3', '271-3', '269-3', '272-3', '267-1', '270-3', '343-2'];
// 入口三版：?hero=a 片子铺满，?hero=b 片子在字母里，?hero=c 整幅插画。不带参数 = b
const HERO = (q => ['a', 'b', 'c'].includes(q) ? q : 'b')((new URLSearchParams(location.search).get('hero') || '').toLowerCase());
document.documentElement.classList.add('hero-' + HERO);
// 入口蒙太奇：每条从 t 秒起放 2.4 秒；crop = 源画面里要用的框 [x, y, 宽, 高]（去黑边和字幕），f / ft = 宽屏 / 竖屏的焦点
const HERO_CUTS = [
  { clip: 'film-01', t: 0, crop: [0, .135, 1, .655], f: [.5, .5], ft: [.42, .5], still: '270-1' },
  { clip: 'film-04', t: 1.5, f: [.6, .3], ft: [.56, .3], still: '272-1' },
  { clip: 'film-02', t: .75, crop: [0, 0, 1, .8], f: [.5, .4], ft: [.47, .4], still: '269-4' },
  { clip: 'film-05', t: 0, f: [.5, .35], ft: [.5, .35], still: '271-2' },
  { clip: 'film-03', t: 2, f: [.5, .3], ft: [.5, .3], still: '282-1', tallOnly: true },   // 竖片只有 360 宽，横屏放大四倍太糊，只在竖屏用
  { clip: 'film-08', t: 4.2, f: [.5, .35], ft: [.56, .35], still: '343-3' },
  { clip: 'film-07', t: 2, f: [.6, .45], ft: [.52, .4], still: '267-1' },
];
// 入口图（C 版）：先找新画，没有再用旧图。每张一个宽版（16:9）和一个竖版（9:16，手机用）
const ENTRY_IMAGES = [
  { wide: 'media/hero/hero-c.webp', tall: 'media/hero/hero-c-tall.webp', focus: { wide: [.96, .5], tall: [.3, .5] } },
  { wide: 'media/hero/hero-1.webp', tall: 'media/hero/hero-1-tall.webp', focus: { wide: [.5, .5], tall: [.5, .5] } },
];
// 文件还没到时的占位
const ENTRY_PLACEHOLDER = [{ wide: 'media/stills/e-1.webp', tall: 'media/stills/e-1.webp' }];
const LOOK_HERO = { dim: .86, shimmer: matchMedia('(pointer: coarse)').matches ? .05 : .06, warm: 0, ht: .14, zoom: .025 };
const LOOK_STILL = { dim: .5, shimmer: .3, warm: .3, ht: .86 };   // warm = 去色压暗的量
const probe = src => new Promise(r => { const im = new Image(); im.onload = () => r(true); im.onerror = () => r(false); im.src = src; });
async function resolveEntry() {
  if (HERO !== 'c') return { list: [], look: LOOK_HERO, hero: false };
  // 第一张能用的就用它（新画优先）
  for (const e of ENTRY_IMAGES) {
    if (!(await probe(e.wide))) continue;
    const it = { wide: e.wide, tall: (e.tall && await probe(e.tall)) ? e.tall : e.wide };
    root.style.setProperty('--hc-pos', `${e.focus.wide[0] * 100}% ${e.focus.wide[1] * 100}%`);
    root.style.setProperty('--hc-pos-t', `${e.focus.tall[0] * 100}% ${e.focus.tall[1] * 100}%`);
    if (e.wide.includes('hero-c')) root.classList.add('hc-new');
    return { list: [it], look: Object.assign({ focus: e.focus }, LOOK_HERO), hero: true };
  }
  return { list: ENTRY_PLACEHOLDER, look: LOOK_STILL, hero: false };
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
const meta = f => `${f.type} · <span class="meta-len">▶ ${f.len}</span>`;
function filmCard(f, still) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sc f px-hover';
  b.style.setProperty('--ar', f.portrait ? '9/16' : '4/3');
  b.setAttribute('aria-label', `播放 ${f.title}`);
  b.innerHTML = `<img src="media/stills/${still}.webp" alt="" loading="lazy"><span class="lb"><b>${f.title}</b><span class="lat">${meta(f)}</span></span>`;
  b.addEventListener('click', () => openPlayer(f, b));
  return b;
}
(function buildStrips() {
  const cs = $('#closeStrip');
  [[6, '343-4'], [3, '272-1'], [2, '282-3'], [0, '270-2'], [5, '267-4'], [1, '269-2'], [4, '271-4']].forEach(([i, s]) => cs.append(filmCard(FILMS[i], s)));
  const wl = $('#worksList');
  FILMS.forEach(f => { const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button'; b.textContent = `${f.title} · ${f.type} · ${f.len}`; b.addEventListener('click', () => openPlayer(f, b)); li.append(b); wl.append(li); });
})();

// 服务卡堆
const stack = $('#stack');
const cards = SERVICES.map((s, i) => {
  const c = document.createElement('article'); c.className = 'card panel';
  c.innerHTML = `<div class="th"><img src="media/stills/${s.img}.webp" alt=""></div><div class="tx"><p class="row lat"><span>${s.lab}</span><span class="num">0${i + 1}/05</span></p><h3>${s.w}</h3><p class="en">${s.en}</p></div>`;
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
  ent.list.forEach((e, i) => { const im = new Image(); im.src = portrait ? e.tall : e.wide; im.alt = ''; if (!i) im.className = 'on'; im.style.filter = `brightness(${ent.look.dim}) saturate(${ent.hero ? 1 : .8})`; if (ent.hero) im.className += ' hc'; el.append(im); });
  let n = 0;
  fbEnter = () => { const ims = el.children; if (ims.length < 2) return; ims[n].classList.remove('on'); n = (n + 1) % ims.length; ims[n].classList.add('on'); };
}
let fbT = 0;
setInterval(() => { if (!root.classList.contains('nogl') || paused || rm) return; fbT++; if (SCENES[cur] === 'intro' && fbT % 5 === 0) fbIntro(); if (SCENES[cur] === 'enter' && fbT % 8 === 0) fbEnter(); }, 1000);

// ---------- 入口字标：第一次出现时从左到右擦出、字母上浮，之后不动 ----------
const wordmark = $('.wordmark');
if (!rm) wordmark.classList.add('pre');
const FILM_BY_CLIP = Object.fromEntries(FILMS.map(f => [f.clip, f]));
const heroCuts = HERO_CUTS.filter(c => !c.tallOnly || innerHeight > innerWidth).map(c => Object.assign({ src: `media/clips/${c.clip}.mp4`, title: FILM_BY_CLIP[c.clip].title, w: 600, h: 338 }, c));
const heroFilm = HERO === 'a' ? createHeroFilm(sections.enter, { mode: HERO, rm, fine: matchMedia('(pointer: fine)').matches, cuts: heroCuts }) : null;
// B：字母洞挡板。字母形状直接取页面里字标的三条路径
const heroB = HERO === 'b' ? createHeroB(sections.enter, { rm, fine: matchMedia('(pointer: fine)').matches, cuts: heroCuts, letters: $$('.wordmark .wm-l').slice(0, 3).map(p => p.getAttribute('d')) }) : null;
// B 的左上小字跟着字母之后淡入，不走像素出现
const pxEls = r => $$('[data-px]', r).filter(e => !(heroB && e.closest('.s-enter')));
if (heroB) $$('[data-px]', sections.enter).forEach(e => e.classList.add('shown'));
const reveals = HERO === 'b' ? [] : [wordmark];
// 类型：五行大字跑马灯
const formats = createFormats(sections.cloud, { rm, fine: matchMedia('(pointer: fine)').matches });
if (!rm) reveals.forEach(e => e.classList.add('pre'));
// 入口：点或轻触任意处、滚动、上滑、回车都进入
sections.enter.addEventListener('click', e => { if (!e.target.closest('a,button')) go(1); });
if (matchMedia('(pointer: coarse)').matches) $('.enter-hint .lat').innerHTML = '<b>上滑进入</b> Swipe';

// ---------- 工具：五步流水线，白色小点沿线走，节点依次点亮；一圈 4 秒，进屏立刻从第一步开始 ----------
const pipe = $('#pipe');
let pipeAnims = [];
function buildPipe() {
  pipeAnims.forEach(a => a.cancel()); pipeAnims = [];
  if (rm || !pipe.animate) { pipe.classList.add('all-lit'); return; }
  const vert = matchMedia('(max-width:720px)').matches, D = 4000, it = { duration: D, iterations: Infinity };
  const tf = p => vert ? `translateY(${p})` : `translateX(${p})`;
  const A = (el, kf) => pipeAnims.push(el.animate(kf, it));
  A($('.pipe-run', pipe), [
    { transform: tf('-100%'), opacity: 0, offset: 0 }, { transform: tf('-100%'), opacity: 1, offset: .02 },
    { transform: tf('0%'), opacity: 1, offset: .8 }, { transform: tf('0%'), opacity: 0, offset: .88 }, { transform: tf('0%'), opacity: 0, offset: 1 }]);
  const lit = (el, from, to, t, easing = 'ease-out') => A(el, [
    { opacity: from, offset: 0 }, { opacity: from, offset: Math.max(0, t - .001), easing }, { opacity: to, offset: Math.min(t + .05, .86) },
    { opacity: to, offset: .9 }, { opacity: from, offset: .97 }, { opacity: from, offset: 1 }]);
  $$('.node', pipe).forEach((n, i) => {
    const t = i * .2;   // 第 0、0.8、1.6、2.4、3.2 秒点亮
    lit($('.dot i', n), 0, 1, t); lit($('.lab', n), .42, 1, t);
    lit($('.th img', n), .12, 1, t, 'steps(4, end)'); lit($('.dz', n), 1, 0, t + .01, 'steps(4, end)');
  });
  lit($('.pub-row', pipe), .55, 1, .84);
  pipeRun(SCENES[cur] === 'tools');
}
function pipeRun(on) { pipeAnims.forEach(a => { if (on) { a.currentTime = 0; a.play(); } else a.pause(); }); }
matchMedia('(max-width:720px)').addEventListener('change', buildPipe);

// ---------- 场景切换 ----------
const prog = $('#prog');
SCENES.forEach((n, i) => {
  const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button';
  b.setAttribute('aria-label', `${MENU[i][0]} ${MENU[i][1]}`); b.addEventListener('click', () => go(i));
  li.append(b); prog.append(li);
});
let settleT = 0, zoomT = 0;
function show(i, instant) {
  i = Math.max(0, Math.min(SCENES.length - 1, i));
  if (i === cur) return;
  const prev = cur >= 0 ? sections[SCENES[cur]] : null, next = sections[SCENES[i]];
  const quick = instant || rm;
  fpsMark(cur >= 0 && !quick ? `→ ${SCENES[i]}` : null, SCENES[i]);
  // B：离开入口时字母推近到满屏，回来时从满屏缩回；入口这一层在上面多留一会儿
  const zoomOut = heroB && !quick && prev === sections.enter, zoomIn = heroB && !quick && prev && next === sections.enter;
  if (prev) {
    prev.classList.add('leave', 'moving'); prev.classList.remove('on');
    if (!(zoomOut)) prev.querySelectorAll('video').forEach(v => v.pause());
    setTimeout(() => prev.classList.remove('leave', 'moving'), quick ? 0 : TRANS);
  }
  if (heroB) {
    const se = sections.enter;
    clearTimeout(zoomT); se.classList.remove('zoom-leave', 'zoom-arrive');
    if (zoomOut) { se.classList.add('zoom-leave'); zoomT = setTimeout(() => se.classList.remove('zoom-leave'), 1150); }
    if (zoomIn) { se.classList.add('zoom-arrive'); zoomT = setTimeout(() => se.classList.remove('zoom-arrive'), 950); }
    heroB.show(next === se, (zoomOut || zoomIn) ? 'zoom' : 'instant');
  }
  next.classList.add('on');
  if (!quick) {
    next.classList.add('enter-from', 'moving');
    requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('enter-from')));
    setTimeout(() => next.classList.remove('moving'), TRANS + 60);
  }
  cur = i;
  document.body.dataset.scene = SCENES[i];
  $$('button', prog).forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  if (gl) gl.show(SCENES[i], quick);
  stackRun(SCENES[i] === 'intro');
  formats.run(SCENES[i] === 'cloud');
  pipeRun(SCENES[i] === 'tools');
  // 像素出现：先读完位置再写
  const els = pxEls(next);
  if (quick) els.forEach(e => e.classList.add('shown'));
  else px.burstAll(els.map((e, k) => [e, (zoomOut ? 620 : 180) + k * 70]));
  if (SCENES[i] === 'works' && !gl) centerFallbackGrid();
  if (SCENES[i] === 'enter') reveals.forEach(e => { if (e.classList.contains('pre')) e.classList.add('draw'); });
  if (heroFilm) heroFilm.run(SCENES[i] === 'enter');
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
  if (e.shiftKey && SCENES[cur] === 'works') return;   // Shift+滚轮在片墙上是左右移
  const now = performance.now();
  const d = e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? innerHeight : 1), a = Math.abs(d);
  const gap = now - wLastT; wLastT = now;
  if (now < wLock) { wLastAbs = a; wTail = true; return; }
  if (wTail) { if (gap > 110 || a > wLastAbs + 1.5) wTail = false; else { wLastAbs = a; return; } }
  wLastAbs = a;
  if (gap > 250) wAcc = 0;
  wAcc += d;
  if (Math.abs(wAcc) > 40) { const dir = Math.sign(wAcc); wAcc = 0; if (tryStep(dir)) { wLock = now + TRANS + 250; wTail = true; } }
}, { passive: true });

// 手指滑动：一次滑动只换一屏。片墙能拖，只有快速竖甩（<260ms、>70px、竖向是横向两倍以上）才换屏，慢的都算拖墙
let ts = null;
stage.addEventListener('touchstart', e => {
  if (anyModal() || e.touches.length > 1) { ts = null; return; }
  const t = e.touches[0];
  ts = { x: t.clientX, y: t.clientY, t: performance.now(), pan: SCENES[cur] === 'works' && !e.target.closest('.prog') };
}, { passive: true });
stage.addEventListener('touchmove', e => { if (e.touches.length > 1) ts = null; if (!e.target.closest('.strip')) e.preventDefault(); }, { passive: false });
stage.addEventListener('touchcancel', () => { ts = null; }, { passive: true });
stage.addEventListener('touchend', e => {
  if (!ts) return; const s0 = ts; ts = null;
  const t = e.changedTouches[0]; const dx = t.clientX - s0.x, dy = t.clientY - s0.y, dt = Math.max(1, performance.now() - s0.t);
  const ay = Math.abs(dy), v = ay / dt;
  if (s0.pan) { if (dt < 260 && ay > 70 && ay > 2 * Math.abs(dx)) tryStep(dy < 0 ? 1 : -1); return; }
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
  if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'k') { e.preventDefault(); if ($('#menu').open) closeModal($('#menu')); else openMenu(document.activeElement); return; }
  if (anyModal() || e.target.closest('input,textarea')) return;
  // 片墙上方向键挪墙；PageUp / PageDown / 空格 / Home / End 照旧换屏
  const AR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (AR && SCENES[cur] === 'works') { e.preventDefault(); if (gl) gl.nudge(AR[0], AR[1]); else if (window.nudgeFallback) window.nudgeFallback(AR[0], AR[1]); return; }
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

// 悬停散开
stage.addEventListener('pointerover', e => {
  if (rm || paused || e.pointerType !== 'mouse') return;
  const el = e.target.closest('.lnk-xl,.sc.f');
  if (!el || el.contains(e.relatedTarget)) return;
  px.scatter(e.clientX, e.clientY, 8);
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
  b.innerHTML = `<span class="n num">0${i + 1}</span><span class="zh">${zh}</span><span class="en lat">${en}</span>`;
  b.addEventListener('click', () => { closeModal($('#menu')); if (i === 5) { go(5); setTimeout(() => openModal($('#enquire'), $('.close-info .lnk-xl')), TRANS); } else go(i); });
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
  $('#pTitle').textContent = f.title; $('#pMeta').innerHTML = meta(f);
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

// ---------- 无 WebGL：平面片墙 ----------
function buildFallbacks() {
  if ($('#gridCss').firstChild) return;
  const g = $('#gridCss'); const wrap = document.createElement('div'); wrap.className = 'gwrap'; g.append(wrap);
  const mob = innerWidth < 720, tw = mob ? Math.round(innerWidth * .64) : 420, th = Math.round(tw * 1.12), cols = 7, rows = 5;
  wrap.style.gridTemplateColumns = `repeat(${cols},${tw}px)`; wrap.style.gridAutoRows = th + 'px';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const f = FILMS[(c + r * 3) % FILMS.length];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tile';
    b.innerHTML = `<img src="media/stills/${f.stills[(r + c) % f.stills.length]}.webp" alt=""><span class="tt">${f.title}</span><span class="tg lat">${meta(f)}</span>`;
    b.addEventListener('click', ev => { if (!g.dataset.moved) openPlayer(f, b); });
    wrap.append(b);
  }
  let ox = 0, oy = 0, st = null, vx = 0, vy = 0, sx = 0, sy = 0, hold = 0, raf = 0;
  const W = () => cols * (tw + 14), H = () => rows * (th + 14);
  const clampX = v => Math.min(0, Math.max(g.clientWidth - W(), v)), clampY = v => Math.min(0, Math.max(g.clientHeight - H(), v));
  const apply = () => { wrap.style.transform = `translate3d(${ox.toFixed(1)}px,${oy.toFixed(1)}px,0)`; };
  window.centerFallbackGrid = () => { ox = clampX((g.clientWidth - W()) / 2); oy = clampY((g.clientHeight - H()) / 2); vx = vy = 0; apply(); mark(); };
  const mark = () => { const cx = g.clientWidth / 2, cy = g.clientHeight / 2; [...wrap.children].forEach(t => { const r = t.getBoundingClientRect(), o = g.getBoundingClientRect(); t.classList.toggle('c', cx > r.left - o.left && cx < r.right - o.left && cy > r.top - o.top && cy < r.bottom - o.top); }); };
  // 和 WebGL 片墙同一套：指针离中心越远走得越快（中间 18% 不动），拖动有惯性，横向滚轮、方向键都能挪
  const steerOf = n => { const a = Math.abs(n); if (a <= .18) return 0; const k = Math.min(1, (a - .18) / .82); return -Math.sign(n) * 4.2 * k * k; };
  const tick = () => {
    raf = 0; if (SCENES[cur] !== 'works' || anyModal()) { vx = vy = 0; return; }
    if (!st) {
      if (performance.now() > hold && (sx || sy)) { vx += (sx - vx) * .06; vy += (sy - vy) * .06; } else { vx *= .93; vy *= .93; }
      const nx = clampX(ox + vx), ny = clampY(oy + vy); if (nx === ox) vx = 0; if (ny === oy) vy = 0; ox = nx; oy = ny; apply();
    }
    if (Math.abs(vx) + Math.abs(vy) > .05 || sx || sy) raf = requestAnimationFrame(tick); else mark();
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
  window.nudgeFallback = (cx, cy) => { vx = -cx * (tw + 14) / 14.3; vy = -cy * (th + 14) / 14.3; hold = performance.now() + 900; run(); };
  let lt = 0;
  g.addEventListener('pointerdown', e => { st = [e.clientX - ox, e.clientY - oy, e.clientX, e.clientY, e.clientX, e.clientY]; lt = performance.now(); vx = vy = 0; delete g.dataset.moved; });
  g.addEventListener('pointermove', e => {
    if (!st) { if (e.pointerType === 'mouse' && !rm) { const r = g.getBoundingClientRect(); sx = steerOf((e.clientX - r.left) / r.width * 2 - 1); sy = steerOf((e.clientY - r.top) / r.height * 2 - 1); run(); } return; }
    if (Math.hypot(e.clientX - st[2], e.clientY - st[3]) > 6) g.dataset.moved = '1';
    const now = performance.now(), k = 16 / Math.max(8, now - lt); lt = now;
    vx = (e.clientX - st[4]) * k; vy = (e.clientY - st[5]) * k; st[4] = e.clientX; st[5] = e.clientY;
    ox = clampX(e.clientX - st[0]); oy = clampY(e.clientY - st[1]); apply();
  });
  g.addEventListener('pointerleave', () => { sx = sy = 0; });
  g.addEventListener('wheel', e => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (d) { ox = clampX(ox - d); vx = Math.max(-12, Math.min(12, -d * .2)); apply(); hold = performance.now() + 900; run(); } }, { passive: true });
  addEventListener('pointerup', () => { if (st) { st = null; hold = performance.now() + 900; run(); mark(); } });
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
  const zh = FILMS.map(f => f.title + f.type).join('') + SERVICES.map(s => s.w + s.lab).join('') + MENU.map(m => m[0]).join('') + 'TVC广告企业宣传片品牌广告AI漫剧真人短剧数字人口播' + '服务类型作品工具询价关闭提交滚动上滑进入脚本分镜生成剪辑发布一张画布完整工作流视频创作多平台内容会员即将开放优先体验案例库社区模板小红书抖音按项目报价广州';
  try {
    await Promise.race([Promise.all([
      document.fonts.load('900 64px "Noto Sans SC"', zh), document.fonts.load('700 24px "Noto Sans SC"', zh), document.fonts.load('500 15px "Noto Sans SC"', zh),
      document.fonts.load('italic 900 28px "Archivo"', 'SPT Canvas Publish STUDIO TVC Corporate Film Brand AI Animation Live-action Series'), document.fonts.load('600 12px "Archivo"', 'AZaz0123456789:/·'),
    ]), new Promise(r => setTimeout(r, 3000))]);
  } catch (e) {}
  const ent = await resolveEntry();
  if (HERO === 'c') fillEntryFallback(ent);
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
  show(idxFromHash(), true);
  buildPipe();
  formats.prebuild();
  // 首屏也像素出现
  if (!rm) px.burstAll(pxEls(sections[SCENES[cur]]).map((e, k) => [e, 120 + k * 80]));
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
    if (SCENES[i] === 'works' && gl) { ses('works 拖动'); gl.fling(-26, 6); await wait(2000); }
    if (SCENES[i] === 'cloud') { ses('cloud 滚动'); for (let k = 0; k < 8; k++) { formats.push(-60); await wait(120); } await wait(1100); }
  }
  go(0); await wait(TRANS + 100);
  clearTimeout(fpsT); fpsBucket = null;
  fpsReport();
}
boot();
