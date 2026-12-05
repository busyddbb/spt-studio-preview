(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outC = t => 1 - Math.pow(1 - t, 3), inC = t => t * t * t, io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

const FILMS = [
  { n: '01', id: 270, t: '从渔火到世界之城', g: '深圳城市形象片', d: '01:54', c: '#d17d43' },
  { n: '02', id: 269, t: '巧娘 · 上集', g: '国风剧情动画', d: '02:12', c: '#5f8f86' },
  { n: '03', id: 282, t: '新中式女装', g: '时尚广告', d: '00:28', c: '#8a8f7a' },
  { n: '04', id: 272, t: '致敬经典名场面', g: '创意广告', d: '00:30', c: '#3f8fa0' },
  { n: '05', id: 271, t: '管道里的古装喜剧', g: '品牌剧情短片', d: '01:11', c: '#a8743c' },
  { n: '07', id: 267, t: '母女的淋浴时光', g: '卫浴产品广告', d: '00:57', c: '#9aa3a8' },
  { n: '08', id: 343, t: '巧娘 · 下集', g: '国风剧情动画', d: '01:48', c: '#a04a3c' }
];
const N = FILMS.length, STEP = 360 / N;

/* ---------- 搭结构 ---------- */
const ring = $('#ring');
FILMS.forEach((f, i) => {
  const el = document.createElement('div');
  el.className = 'panel'; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', '播放 ' + f.t);
  el.innerHTML = `<img src="media/films/film-${f.n}.webp" alt="" width="600" height="338"><video muted loop playsinline preload="none" data-src="media/films/film-${f.n}.mp4"></video><i class="shade"></i><i class="play"></i>`;
  el.addEventListener('click', () => pick(i));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
  ring.appendChild(el);
});
const panels = [...ring.children];
const shadeCss = document.createElement('style');
shadeCss.textContent = '.panel .shade{position:absolute;inset:0;background:#0b0d0f;opacity:var(--d,0);pointer-events:none}@media (prefers-reduced-motion:reduce){.panel .shade{display:none}}';
document.head.appendChild(shadeCss);

const slam = $('#slam');
[...'AI'].concat(['', ...'内容工作室']).forEach(ch => { const s = document.createElement('span'); if (ch) s.textContent = ch; else s.className = 'sp'; slam.appendChild(s); });
const slamCh = [...slam.children];
const eWord = $('#eWord');
[...'SPT STUDIO'].forEach(ch => { const s = document.createElement('span'); if (ch === ' ') s.className = 'gap'; else s.textContent = ch; eWord.appendChild(s); });
const eCh = [...eWord.children].filter(s => !s.classList.contains('gap'));

$$('.belt').forEach(b => { const one = b.firstElementChild; for (let i = 0; i < 9; i++) b.appendChild(one.cloneNode(true)); });

/* ---------- 播放层 ---------- */
const player = $('#player'), pVideo = $('#pVideo'), pName = $('#pName'), pNote = $('#pNote');
let lastFocus = null;
function openPlayer(i) {
  const f = FILMS[i]; lastFocus = panels[i];
  pName.textContent = f.t; pNote.textContent = f.d; pVideo.poster = `media/films/film-${f.n}.webp`;
  pVideo.onerror = () => {
    pVideo.onerror = () => { pVideo.onerror = null; pNote.textContent = '影片暂时无法播放'; };
    pNote.textContent = '7 秒预览'; pVideo.src = `media/films/film-${f.n}.mp4`; pVideo.loop = true; pVideo.play().catch(() => {});
  };
  pVideo.onerror = () => { pVideo.onerror = null; pNote.textContent = '影片暂时无法播放'; };
  pNote.textContent = '7 秒预览'; pVideo.loop = true; pVideo.src = `media/films/film-${f.n}.mp4`;
  if (player.showModal) player.showModal(); else player.setAttribute('open', '');
  document.body.style.overflow = 'hidden'; pVideo.play().catch(() => {}); $('#pClose').focus();
  syncVideos();
}
function closePlayer() { if (!player.open) return; if (player.close) player.close(); else { player.removeAttribute('open'); onClosed(); } }
function onClosed() { pVideo.onerror = null; pVideo.pause(); pVideo.removeAttribute('src'); pVideo.load(); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); syncVideos(); wake(); }
player.addEventListener('close', onClosed);
$('#pClose').addEventListener('click', closePlayer);
player.addEventListener('click', e => { if (e.target === player) closePlayer(); });

const films = $('#films');
function pick(i) {
  if (reduce || i === active) return openPlayer(i);
  const top = films.offsetTop, span = films.offsetHeight - innerHeight;
  scrollTo({ top: top + span * (.06 + .94 * i / (N - 1)), behavior: 'smooth' });
}

/* ---------- 开场 ---------- */
const count = $('#count'), reel = $('#reel');
let catIn = 0, catV = 0, started = false;
function start() { if (started) return; started = true; root.classList.add('ready'); reel.play().catch(() => {}); setTimeout(() => { catGo = true; wake(); }, 350); }
let catGo = false;
if (reduce) { root.classList.add('ready'); reel.pause(); }
else {
  const t0 = performance.now(); let fontsOk = !document.fonts; if (document.fonts) document.fonts.ready.then(() => { fontsOk = true; measure(); });
  (function tick(now) {
    const k = clamp((now - t0) / 1100), n = Math.floor(outC(k) * 100);
    count.textContent = String(n).padStart(2, '0');
    if (k < 1 || (!fontsOk && now - t0 < 2600)) requestAnimationFrame(tick); else { count.textContent = '100'; setTimeout(start, 160); }
  })(t0);
}

/* ---------- 量 ---------- */
const word2 = $('#word2'), tilt2 = $('#tilt2'), outline = $('#outline'), navEl = $('.nav');
const hero = $('#hero'), word = $('#word'), tilt = $('#tilt'), mask = $('#mask'), cat = $('#cat'), credits = $('#credits'), slamSub = $('#slamSub');
const cast = $('#cast'), end = $('#end'), services = $('#services');
let vw = innerWidth, vh = innerHeight, R = 600, beltUnit = [];
function measure() {
  vw = innerWidth; vh = innerHeight;
  word.style.transform = 'none';
  const T = $('#T').getBoundingClientRect(), W = word.getBoundingClientRect();
  word.style.setProperty('--ox', ((T.left + T.width / 2 - W.left) / W.width * 100).toFixed(2) + '%');
  word.style.setProperty('--oy', '64%'); word2.style.setProperty('--ox', word.style.getPropertyValue('--ox')); word2.style.setProperty('--oy', '64%');
  const w = Math.min(vw * (vw < 720 ? .78 : .56), vh * .56 * 16 / 9), h = w * 9 / 16;
  R = (w / 2) / Math.tan(Math.PI / N) + w * .1;
  ring.style.setProperty('--w', w + 'px'); ring.style.setProperty('--h', h + 'px');
  if (!reduce) panels.forEach((p, i) => { p.style.transform = `rotateY(${i * STEP}deg) translateZ(${R}px)`; });
  beltUnit = $$('.belt').map(b => b.firstElementChild.getBoundingClientRect().width);
  wake();
}

/* ---------- 状态 ---------- */
let sy = scrollY, vel = 0, px = 0, py = 0, tx = 0, ty = 0, active = -1, raf = 0, last = 0;
let showServices = false, showTools = false;
const beltOff = [0, 0, 0, 0, 0];
const prog = el => clamp((sy - el.offsetTop) / Math.max(1, el.offsetHeight - vh));
const tc = $('#tc'), pad = n => String(n).padStart(2, '0');
const fCount = $('#fCount'), fName = $('#fName'), fInfo = $('#fInfo'), tint = $('#tint'), ta = $('#fTitle .ta'), tb = $('#fTitle .tb');
const shotA = $('#shotA'), shotB = $('#shotB'), flyA = $('#flyA'), flyB = $('#flyB'), cName = $('#cName');
const flood = $('#flood'), eCat = $('#eCat');
const cur = $('#cur'), curText = $('#curText'); let cx = -100, cy = -100, mx = -100, my = -100;

function setActive(i) {
  if (i === active) return; const dir = i > active ? 1 : -1; active = i; const f = FILMS[i];
  fCount.textContent = pad(i + 1) + ' / ' + pad(N); fName.textContent = f.t; fInfo.textContent = f.d + ' · ' + f.g;
  tint.style.setProperty('--c', f.c);
  ta.textContent = tb.textContent = f.t;
  if (!reduce && ta.animate) {
    const o = { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' };
    ta.animate([{ transform: `translateX(${-9 * dir}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o);
    tb.animate([{ transform: `translateX(${9 * dir}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o);
  }
  panels.forEach((p, k) => p.classList.toggle('on', k === i));
  syncVideos();
}
let inFilms = false;
function syncVideos() {
  panels.forEach((p, k) => {
    const v = p.querySelector('video'), on = k === active && inFilms && !reduce && !player.open;
    if (on) { if (!v.getAttribute('src')) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  });
}

function frame(now) {
  raf = 0; const dt = Math.min(.05, (now - (last || now)) / 1000) || .016; last = now;
  const target = scrollY, prev = sy; sy += (target - sy) * Math.min(1, dt * 9); if (Math.abs(target - sy) < .2) sy = target;
  vel += ((sy - prev) / dt - vel) * Math.min(1, dt * 8);
  px += (tx - px) * Math.min(1, dt * 6); py += (ty - py) * Math.min(1, dt * 6);
  cx += (mx - cx) * Math.min(1, dt * 18); cy += (my - cy) * Math.min(1, dt * 18);
  cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
  if (catGo && catIn !== 1) { catV += ((1 - catIn) * 120 - catV * 14) * dt; catIn += catV * dt; if (Math.abs(1 - catIn) < .0006 && Math.abs(catV) < .01) catIn = 1; }

  /* 时间码：整页 = 一条 90 秒的片 */
  const ratio = clamp(sy / Math.max(1, root.scrollHeight - vh)), fr = Math.round(ratio * 90 * 24);
  tc.textContent = '00:' + pad(Math.floor(fr / 1440)) + ':' + pad(Math.floor(fr / 24) % 60) + ':' + pad(fr % 24);

  /* 1 首屏 */
  if (sy < hero.offsetTop + hero.offsetHeight) {
    const p = prog(hero), zp = clamp(p / .5), z = inC(zp);
    word.style.transform = word2.style.transform = `scale(${1 + 30 * z})`;
    tilt.style.transform = tilt2.style.transform = `rotateX(${-py * 5 * (1 - zp)}deg) rotateY(${px * 7 * (1 - zp)}deg)`;
    outline.style.opacity = 1 - clamp(zp * 2.2);
    mask.style.opacity = 1 - clamp((zp - .78) / .22);
    cat.style.transform = `translate(calc(-50% + ${px * -26}px),${(1 - catIn) * 120 + z * 240}%) scale(${1 + z * 1.3}) rotate(${px * -2}deg)`;
    credits.style.opacity = 1 - clamp(zp * 4);
    slamCh.forEach((s, i) => { const t = clamp((p - .56 - i * .024) / .1), e = outC(t); s.style.opacity = t; s.style.transform = `translateY(${(1 - e) * -40}px) scale(${1 + (1 - e) * 2.4})`; });
    slamSub.style.opacity = clamp((p - .82) / .08);
    if (p < .99 && started && reel.paused && !player.open) reel.play().catch(() => {});
  } else if (!reel.paused) reel.pause();

  /* 2 片库 */
  const fTop = films.offsetTop;
  const nowIn = sy > fTop - vh && sy < fTop + films.offsetHeight; if (nowIn !== inFilms) { inFilms = nowIn; syncVideos(); }
  if (nowIn) {
    const enter = clamp((sy - (fTop - vh)) / vh), p = prog(films), q = clamp((p - .06) / .94);
    const ang = q * (N - 1) * STEP - (1 - outC(enter)) * 110;
    ring.style.transform = `translateZ(${-R}px) rotateX(${-py * 5 - 3}deg) rotateZ(${px * 1.5}deg) rotateY(${-ang}deg)`;
    panels.forEach((el, i) => { const f = Math.cos((i * STEP - ang) * Math.PI / 180); el.style.setProperty('--d', (f > 0 ? .78 * (1 - f * f * f) : .86).toFixed(3)); });
    setActive(clamp(Math.round(q * (N - 1)), 0, N - 1));
    $('#fTitle').style.transform = `translateX(${(q * (N - 1) - active) * -5}%)`;
  }

  /* 3 主角 */
  if (sy > cast.offsetTop - vh && sy < cast.offsetTop + cast.offsetHeight) {
    const pre = clamp((sy - (cast.offsetTop - vh)) / vh), p = prog(cast);
    const a = 1 - io(clamp(p / .3)); shotA.style.clipPath = `inset(${a * 24}% ${a * 30}% ${a * 24}% ${a * 30}% round ${a * 10}px)`;
    shotA.firstElementChild.style.transform = `scale(${1.3 - .3 * io(clamp(p / .3)) + (1 - pre) * .1})`;
    flyA.style.transform = `translateX(${vw - (pre * .25 + clamp(p / .52) * .75) * (flyA.offsetWidth + vw)}px)`;
    const b = io(clamp((p - .46) / .24)); shotB.style.clipPath = `inset(0 0 0 ${100 - b * 100}%)`;
    shotB.firstElementChild.style.transform = `scale(${1.25 - .25 * b}) translateX(${(1 - b) * 6}%)`;
    flyB.style.transform = `translateX(${-flyB.offsetWidth + clamp((p - .5) / .5) * (flyB.offsetWidth + vw)}px)`;
    const nm = p > .58 ? '虎帽猫' : 'Kaia'; if (cName.textContent !== nm) cName.textContent = nm;
  }

  /* 4 服务：带子跟滚动速度加速、倾斜 */
  if (showServices) {
    const sk = clamp(vel * .012, -13, 13), sp = 60 + Math.abs(vel) * .55, sgn = vel < -4 ? -1 : 1;
    $$('.belt').forEach((b, i) => { const u = beltUnit[i] || 1; beltOff[i] = (beltOff[i] + (i % 2 ? -1 : 1) * sgn * sp * dt) % u; const x = ((beltOff[i] % u) + u) % u; b.style.transform = `translateX(${-x}px) skewX(${-sk}deg)`; });
  }

  /* 5 工具：信号跑流程 */
  if (showTools) {
    const pts = [[6.6, 27], [28.3, 73], [50, 27], [71.6, 73], [93.3, 27]], T = (now / 720) % (pts.length + .8), k = Math.min(pts.length - 1.001, T), i = Math.floor(k), f = io(k - i);
    const a = pts[i], b2 = pts[i + 1], box = $('#flow'), dot = $('#flowDot');
    dot.style.transform = `translate(${(a[0] + (b2[0] - a[0]) * f) / 100 * box.clientWidth}px,${(a[1] + (b2[1] - a[1]) * f) / 100 * box.clientHeight}px)`;
    const hit = T >= pts.length - .02 ? pts.length - 1 : (f < .18 ? i : f > .82 ? i + 1 : -1);
    $$('#flow b').forEach((n, j) => n.classList.toggle('hit', j === hit));
    const pi = Math.floor(now / 640) % 4; $$('#plats b').forEach((n, j) => n.classList.toggle('hit', j === pi));
  }

  /* 6 收尾 */
  if (sy <= end.offsetTop - vh) navEl.classList.remove('dark');
  if (sy > end.offsetTop - vh) {
    const p = prog(end);
    flood.style.clipPath = `circle(${io(clamp((p - .06) / .42)) * 150}% at 50% 100%)`;
    navEl.classList.toggle('dark', p > .3);
    eCh.forEach((s, i) => { const t = outC(clamp((p - .26 - i * .03) / .24)); s.style.transform = `translateY(${(1 - t) * 112}%) rotate(${(1 - t) * (i % 2 ? 8 : -8)}deg)`; });
    eCat.style.transform = `translate(calc(-50% + ${px * 18}px),${105 - outC(clamp((p - .72) / .26)) * 92}%)`;
  }

  const moving = Math.abs(target - sy) > .2 || Math.abs(vel) > 2 || Math.abs(tx - px) > .002 || Math.abs(ty - py) > .002 || Math.abs(mx - cx) > .3 || Math.abs(my - cy) > .3 || (catGo && catIn !== 1);
  if (moving || showServices || showTools) raf = requestAnimationFrame(frame); else last = 0;
}
function wake() { if (!raf && !reduce) raf = requestAnimationFrame(frame); }

/* ---------- 事件 ---------- */
addEventListener('scroll', wake, { passive: true });
addEventListener('resize', measure);
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  tx = e.clientX / vw * 2 - 1; ty = e.clientY / vh * 2 - 1; mx = e.clientX; my = e.clientY;
  const pn = e.target.closest && e.target.closest('.panel.on');
  cur.classList.toggle('big', !!pn); curText.textContent = pn ? '播放' : '';
  wake();
}, { passive: true });
$$('[data-tilt]').forEach(c => {
  c.addEventListener('pointermove', e => { if (reduce || e.pointerType === 'touch') return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.transition = 'transform 80ms linear'; c.style.transform = `rotateX(${(.5 - y) * 9}deg) rotateY(${(x - .5) * 11}deg) translateZ(10px)`; c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%'); });
  c.addEventListener('pointerleave', () => { c.style.transition = ''; c.style.transform = ''; c.style.setProperty('--gy', '-40%'); });
});
if ('IntersectionObserver' in window && !reduce) {
  new IntersectionObserver(es => { showServices = es[0].isIntersecting; wake(); }).observe(services);
  new IntersectionObserver(es => { showTools = es[0].isIntersecting; wake(); }).observe($('#tools'));
}
document.addEventListener('visibilitychange', () => { if (document.hidden) reel.pause(); else wake(); });

matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());
measure(); setActive(0);
if (reduce) { $$('#plats b')[0].classList.add('hit'); }
addEventListener('load', measure);
})();
