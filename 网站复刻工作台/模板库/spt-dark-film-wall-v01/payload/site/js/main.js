import { createPixels } from './pixels.js';
import { createHeroB } from './hero-b.js';
import { createFormats } from './formats.js';

// ---------- 内容：全部从 内容.js（window.内容）来，填.js 已经把字和图填进页面 ----------
const 内容 = window.内容 || {};
const 列 = n => (内容.列表 && 内容.列表[n]) || [];
const 字 = n => (内容.字 && 内容.字[n]) || '';
const 图件 = v => (v && typeof v === 'object') ? v.文件 : v;
const FILMS = 列('作品').map((x, i) => ({
  i, title: x.标题, type: x.类型, len: x.片长, clip: x.片段, cover: x.封面,
  stills: (x.画面 && x.画面.length) ? x.画面 : [x.封面], portrait: !!x.竖片, letterbox: !!x.裁黑边, hero: x.首屏 || null,
}));
const SCENES = ['enter', 'intro', 'cloud', 'works', 'tools', 'studio'];
const MENU = 列('目录').map(m => [m.中, m.英]);
// 服务屏背景：每部片的第一张定帧，轮着放
const INTRO_BG = [...new Set(FILMS.map(f => f.stills[0]).concat(FILMS.map(f => f.stills[2] || f.stills[1]).filter(Boolean)))].slice(0, 8);
// 入口：字母里放的片子。写了「首屏」的片按序放；每条从 起 秒开始；裁 = 源画面里要用的框 [x, y, 宽, 高]，焦点 / 竖屏焦点 = 横屏 / 竖屏时对准哪
const HERO_CUTS = FILMS.filter(f => f.hero).sort((a, b) => (a.hero.序 || 0) - (b.hero.序 || 0)).map(f => ({
  src: f.clip, t: f.hero.起 || 0, crop: f.hero.裁, f: f.hero.焦点 || [.5, .5], ft: f.hero.竖屏焦点 || f.hero.焦点, still: f.stills[0], tallOnly: !!f.hero.只竖屏, title: f.title, w: 600, h: 338,
}));

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (rm) root.classList.add('rm');
const stage = $('#stage');
const cssVar = n => getComputedStyle(root).getPropertyValue(n).trim();
const ms = (n, d) => { const v = cssVar(n); const x = parseFloat(v); return isNaN(x) ? d : /ms$/.test(v) ? x : x * 1000; };
const TRANS = ms('--时长-换屏', 800); // 换屏时长，跟着搭配走
const sections = Object.fromEntries($$('.scene').map(s => [s.dataset.scene, s]));
const px = createPixels($('#pxfx'));
let gl = null, paused = false, cur = -1, stepLock = 0;
const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 520;
if (phone) root.classList.add('phone');
if (matchMedia('(pointer: coarse)').matches) root.classList.add('touch');
// 视口高度后备（不支持 dvh 的浏览器）
function setVH() { root.style.setProperty('--app-h', innerHeight + 'px'); }
setVH(); addEventListener('resize', setVH); addEventListener('orientationchange', () => setTimeout(setVH, 200));
// 禁止双指缩放和页面滚动
['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));

// ---------- 构建 DOM ----------
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const meta = f => `${esc(f.type)} · <span class="meta-len">▶ ${esc(f.len)}</span>`;
function filmCard(f, still) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sc f px-hover';
  b.style.setProperty('--ar', f.portrait ? '9/16' : '4/3');
  b.setAttribute('aria-label', `播放 ${f.title}`);
  b.innerHTML = `<img src="${still}" alt="" loading="lazy"><span class="lb"><b>${esc(f.title)}</b><span class="lat">${meta(f)}</span></span>`;
  b.addEventListener('click', () => openPlayer(f, b));
  return b;
}
(function buildStrips() {
  // 收尾片条：每部片一张卡，用封面（竖片的封面两边是虚化垫底，竖卡只露中间）
  const cs = $('#closeStrip');
  FILMS.forEach(f => cs.append(filmCard(f, f.cover)));
  // 读屏用的作品列表：填.js 按 内容.列表.作品 生成，这里接上点击
  $$('#worksList > li > button').forEach((b, i) => { if (FILMS[i]) b.addEventListener('click', () => openPlayer(FILMS[i], b)); });
})();

// 服务卡堆
const stack = $('#stack');
const cards = $$('.card', stack);
cards.forEach((c, i) => { const n = $('.num', c); if (n) n.textContent = `${String(i + 1).padStart(2, '0')}/${String(cards.length).padStart(2, '0')}`; });
let top = 0, stackT = 0;
function layoutStack() { cards.forEach((c, i) => { const p = (i - top + cards.length) % cards.length; c.dataset.pos = String(Math.min(p, 4)); c.setAttribute('aria-hidden', p ? 'true' : 'false'); }); }
function cycleStack() {
  const leaving = cards[top];
  leaving.dataset.pos = '-1';
  top = (top + 1) % cards.length;
  cards.forEach((c, i) => { if (c !== leaving) { const p = (i - top + cards.length) % cards.length; c.dataset.pos = String(Math.min(p, 4)); c.setAttribute('aria-hidden', p ? 'true' : 'false'); } });
  setTimeout(() => { leaving.style.transition = 'none'; leaving.dataset.pos = '4'; leaving.offsetHeight; leaving.style.transition = ''; layoutStack(); }, ms('--时长-中', 500));
  const r = leaving.getBoundingClientRect(), o = px.origin();
  if (!rm) px.scatter(r.left - o.left + r.width / 2, r.top - o.top + 10, 18);
  const arriving = cards.find(c => c.dataset.pos === '3');
  if (arriving && !rm) setTimeout(() => { if (SCENES[cur] === 'intro') px.burst(arriving, 0); }, 230);
}
layoutStack();
function stackRun(on) { clearInterval(stackT); if (on && !paused && !rm && cards.length > 1) stackT = setInterval(cycleStack, 1500); }

// 无 WebGL 时的背景
function fillStack(el, list, gray) {
  list.forEach((k, i) => { const im = new Image(); im.src = k; im.alt = ''; im.decoding = 'async'; if (!i) im.className = 'on'; if (gray && i % 2) im.style.filter = 'brightness(.38) grayscale(1)'; el.append(im); });
  let n = 0;
  return () => { const ims = el.children; ims[n].classList.remove('on'); n = (n + 1) % ims.length; ims[n].classList.add('on'); };
}
const fbIntro = fillStack($('.s-intro .fb-stack'), INTRO_BG, true);
let fbT = 0;
setInterval(() => { if (!root.classList.contains('nogl') || paused || rm) return; fbT++; if (SCENES[cur] === 'intro' && fbT % 5 === 0) fbIntro(); }, 1000);

// ---------- 入口：一块黑挡板挖出字标的字母，片子从字母里透出来 ----------
const heroCuts = HERO_CUTS.filter(c => !c.tallOnly || innerHeight > innerWidth);
let heroB = null;
// 字标：填.js 把 内容.图.字标 填成角标的背景图；这里挪成遮罩（颜色跟搭配走），再读出字母形状给首屏挡板
const brandMark = $('.brand i');
const markSrc = 图件(内容.图 && 内容.图.字标) || '';
if (brandMark && markSrc) brandMark.style.setProperty('--字标图', `url("${markSrc}")`);
async function loadLetters() {
  if (!markSrc) return null;
  try {
    const txt = await (await fetch(markSrc)).text();
    const doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
    const svg = doc.querySelector('svg'); if (!svg) return null;
    const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const box = vb.length === 4 && vb.every(n => !isNaN(n)) ? vb : [0, 0, parseFloat(svg.getAttribute('width')) || 100, parseFloat(svg.getAttribute('height')) || 100];
    const paths = [...svg.querySelectorAll('path')].map(p => ({ d: p.getAttribute('d'), rule: p.getAttribute('fill-rule') || 'nonzero' })).filter(p => p.d);
    return paths.length ? { box, paths } : null;
  } catch (e) { return null; }
}
// 入口左上小字跟着字母之后淡入，不走像素出现
const pxEls = r => $$('[data-px]', r).filter(e => !e.closest('.s-enter'));
const desc = document.querySelector('meta[name="description"]');
if (desc) desc.content = [字('页名'), ...字('入口小字').split('\n')].filter(Boolean).join(' · ');
$$('[data-px]', sections.enter).forEach(e => e.classList.add('shown'));
// 类型：五行大字跑马灯
const formats = createFormats(sections.cloud, { rm, fine: matchMedia('(pointer: fine)').matches, items: 列('类型') });
// 入口：点或轻触任意处、滚动、上滑、回车都进入
sections.enter.addEventListener('click', e => { if (!e.target.closest('a,button')) go(1); });

// ---------- 工具：五步流水线，白色小点沿线走，节点依次点亮；一圈 4 秒，进屏立刻从第一步开始 ----------
const pipe = $('#pipe');
let pipeAnims = [];
function buildPipe() {
  pipeAnims.forEach(a => a.cancel()); pipeAnims = [];
  if (rm || !pipe.animate) { pipe.classList.add('all-lit'); return; }
  const vert = matchMedia('(max-width:720px)').matches, D = 4000, it = { duration: D, iterations: Infinity };
  const nodes = $$('.node', pipe), N = Math.max(2, nodes.length);
  const tf = p => vert ? `translateY(${p})` : `translateX(${p})`;
  const A = (el, kf) => pipeAnims.push(el.animate(kf, it));
  A($('.pipe-run', pipe), [
    { transform: tf('-100%'), opacity: 0, offset: 0 }, { transform: tf('-100%'), opacity: 1, offset: .02 },
    { transform: tf('0%'), opacity: 1, offset: .8 }, { transform: tf('0%'), opacity: 0, offset: .88 }, { transform: tf('0%'), opacity: 0, offset: 1 }]);
  const lit = (el, from, to, t, easing = 'ease-out') => A(el, [
    { opacity: from, offset: 0 }, { opacity: from, offset: Math.max(0, t - .001), easing }, { opacity: to, offset: Math.min(t + .05, .86) },
    { opacity: to, offset: .9 }, { opacity: from, offset: .97 }, { opacity: from, offset: 1 }]);
  nodes.forEach((n, i) => {
    const t = .8 * i / (N - 1);   // 小点走到第 i 步的时刻（五步 = 第 0、0.8、1.6、2.4、3.2 秒）
    lit($('.dot i', n), 0, 1, t); lit($('.lab', n), .42, 1, t);
    lit($('.th img', n), .12, 1, t, 'steps(4, end)'); lit($('.dz', n), 1, 0, t + .01, 'steps(4, end)');
  });
  lit($('.pub-row', pipe), .55, 1, .84);
  pipe.style.setProperty('--n', nodes.length);
  pipeRun(SCENES[cur] === 'tools');
}
function pipeRun(on) { pipeAnims.forEach(a => { if (on) { a.currentTime = 0; a.play(); } else a.pause(); }); }
matchMedia('(max-width:720px)').addEventListener('change', buildPipe);

// ---------- 场景切换 ----------
const prog = $('#prog');
SCENES.forEach((n, i) => {
  const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button';
  b.setAttribute('aria-label', MENU[i] ? `${MENU[i][0]} ${MENU[i][1]}` : n); b.addEventListener('click', () => go(i));
  li.append(b); prog.append(li);
});
let settleT = 0, zoomT = 0;
function show(i, instant) {
  i = Math.max(0, Math.min(SCENES.length - 1, i));
  if (i === cur) return;
  const prev = cur >= 0 ? sections[SCENES[cur]] : null, next = sections[SCENES[i]];
  const quick = instant || rm;
  fpsMark(cur >= 0 && !quick ? `→ ${SCENES[i]}` : null, SCENES[i]);
  // 离开入口时字母推近到满屏，回来时从满屏缩回；入口这一层在上面多留一会儿
  const zoomOut = !quick && prev === sections.enter, zoomIn = !quick && prev && next === sections.enter;
  if (prev) {
    prev.classList.add('leave', 'moving'); prev.classList.remove('on');
    if (!zoomOut) prev.querySelectorAll('video').forEach(v => v.pause());
    setTimeout(() => prev.classList.remove('leave', 'moving'), quick ? 0 : TRANS);
  }
  {
    const se = sections.enter;
    clearTimeout(zoomT); se.classList.remove('zoom-leave', 'zoom-arrive');
    if (zoomOut) { se.classList.add('zoom-leave'); zoomT = setTimeout(() => se.classList.remove('zoom-leave'), ms('--时长-慢', 900) + 250); }
    if (zoomIn) { se.classList.add('zoom-arrive'); zoomT = setTimeout(() => se.classList.remove('zoom-arrive'), ms('--时长-慢', 900) + 50); }
    if (heroB) heroB.show(next === se, (zoomOut || zoomIn) ? 'zoom' : 'instant');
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
$('#enqForm').addEventListener('submit', e => { e.preventDefault(); $('#enqDone').textContent = $('#enqMsg').textContent; });
$$('#enqForm label').forEach(l => { const t = l.querySelector('.sr-only'), i = l.querySelector('input'); if (t && i) i.placeholder = t.textContent; });

// ⌘K
const ml = $('#menuList');
$$('#menuList > li > button').forEach((b, i) => {
  const n = $('.n', b); if (n) n.textContent = String(i + 1).padStart(2, '0');
  b.addEventListener('click', () => { closeModal($('#menu')); if (i === SCENES.length - 1) { go(i); setTimeout(() => openModal($('#enquire'), $('.close-info .lnk-xl')), TRANS); } else go(i); });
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
// 模板里只放片段：标「7 秒预览」静音循环播放
function openPlayer(f, from) {
  const v = $('#pVideo'), fr = $('#pFrame'), note = $('#pNote');
  $('#pTitle').textContent = f.title; $('#pMeta').innerHTML = meta(f);
  fr.className = 'p-frame' + (f.portrait ? ' pt' : '') + (f.letterbox ? ' lb' : '');
  v.poster = f.cover || f.stills[0];
  note.className = 'p-note lat show'; note.textContent = $('#pPreview').textContent;
  v.onerror = () => { note.textContent = $('#pError').textContent; note.classList.add('err'); fr.classList.remove('lb'); v.removeAttribute('src'); };
  v.loop = true; v.muted = true; v.src = f.clip;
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
    b.innerHTML = `<img src="${f.stills[(r + c) % f.stills.length]}" alt=""><span class="tt">${esc(f.title)}</span><span class="tg lat">${meta(f)}</span>`;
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
  // 这套搭配的字先到位，免得中途换字重排；同时读出字标的字母形状
  const fam = n => cssVar(n).split(',')[0].trim();
  const zh = [...new Set(document.body.innerText + FILMS.map(f => f.title + f.type).join(''))].join('');
  const letters = loadLetters();
  try {
    await Promise.race([Promise.all([
      document.fonts.load(`${cssVar('--标题字重') || 900} 64px ${fam('--标题字体')}`, zh), document.fonts.load(`700 24px ${fam('--标题字体')}`, zh), document.fonts.load(`500 15px ${fam('--正文字体')}`, zh),
      document.fonts.load(`${cssVar('--西文样式') || 'normal'} ${cssVar('--西文字重') || 900} 28px ${fam('--西文字体')}`, zh), document.fonts.load(`600 12px ${fam('--小字字体')}`, 'AZaz0123456789:/·'),
    ]), new Promise(r => setTimeout(r, 3000))]);
  } catch (e) {}
  const L = await letters;
  heroB = createHeroB(sections.enter, { rm, fine: matchMedia('(pointer: fine)').matches, cuts: heroCuts, mark: L, studio: $('.hb-studio') });
  let ok = false;
  if (!/[?&]nogl\b/.test(location.search)) try {
    const c = document.createElement('canvas');
    ok = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) { ok = false; }
  if (ok) {
    try {
      const { createGL } = await import('./gl.js');
      const stills = [...new Set(FILMS.flatMap(f => f.stills).concat(INTRO_BG))];
      gl = await createGL($('#gl'), { films: FILMS, stills, introStills: INTRO_BG, sections, rm, phone, font: { title: cssVar('--标题字体'), small: cssVar('--小字字体') }, onLost: toFallback, onTileClick: (f) => openPlayer(f, $$('#worksList button')[FILMS.indexOf(f)]) });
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
