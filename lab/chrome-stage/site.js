(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outC = t => 1 - Math.pow(1 - t, 3), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mq = matchMedia('(prefers-reduced-motion: reduce)'), reduce = mq.matches;
const root = document.documentElement;
mq.addEventListener('change', () => location.reload());

const FILMS = [
  { n: '01', id: 270, t: '从渔火到世界之城', g: '深圳城市形象片', d: '01:54' },
  { n: '02', id: 269, t: '巧娘 · 上集', g: '国风剧情动画', d: '02:12', tall: 1 },
  { n: '04', id: 272, t: '致敬经典名场面', g: '创意广告', d: '00:30' },
  { n: '03', id: 282, t: '新中式女装', g: '时尚广告', d: '00:28' },
  { n: '08', id: 343, t: '巧娘 · 下集', g: '国风剧情动画', d: '01:48' },
  { n: '05', id: 271, t: '管道里的古装喜剧', g: '品牌剧情短片', d: '01:11', tall: 1 },
  { n: '07', id: 267, t: '母女的淋浴时光', g: '卫浴产品广告', d: '00:57' }
];

/* ---------- 播放层 ---------- */
const player = $('#player'), pVideo = $('#pVideo'), pName = $('#pName'), pNote = $('#pNote');
let lastFocus = null;
function openPlayer(i, from) {
  const f = FILMS[i]; lastFocus = from;
  pName.textContent = f.t; pNote.textContent = f.d; pVideo.poster = `media/films/film-${f.n}.webp`;
  pVideo.onerror = () => {
    pVideo.onerror = () => { pVideo.onerror = null; pNote.textContent = '影片暂时无法播放'; };
    pNote.textContent = '7 秒预览'; pVideo.src = `media/films/film-${f.n}.mp4`; pVideo.loop = true; pVideo.play().catch(() => {});
  };
  pVideo.onerror = () => { pVideo.onerror = null; pNote.textContent = '影片暂时无法播放'; };
  pNote.textContent = '7 秒预览'; pVideo.loop = true; pVideo.src = `media/films/film-${f.n}.mp4`;
  if (player.showModal) player.showModal(); else player.setAttribute('open', '');
  document.body.style.overflow = 'hidden'; pVideo.play().catch(() => {}); $('#pClose').focus();
  $$('.card video').forEach(v => v.pause());
}
function onClosed() { pVideo.onerror = null; pVideo.pause(); pVideo.removeAttribute('src'); pVideo.load(); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
player.addEventListener('close', onClosed);
$('#pClose').addEventListener('click', () => player.close ? player.close() : (player.removeAttribute('open'), onClosed()));
player.addEventListener('click', e => { if (e.target === player) player.close(); });

/* ---------- 片库墙 ---------- */
const wall = $('#wall'), cols = $$('.col'); let nCols = 0;
const touch = matchMedia('(hover: none)').matches;
const cards = FILMS.map((f, i) => {
  const el = document.createElement('article');
  el.className = 'card' + (f.tall ? ' tall' : ''); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', '播放 ' + f.t);
  el.innerHTML = `<div class="scr"><img src="media/films/film-${f.n}.webp" alt="" width="600" height="338" loading="lazy"><video muted loop playsinline preload="none" data-src="media/films/film-${f.n}.mp4"></video><i class="sheen"></i><i class="go"></i></div><div class="cap"><b>${f.t}</b><span class="mono">${f.d} · ${f.g}</span></div>`;
  const scr = el.firstElementChild, v = el.querySelector('video');
  const live = on => { if (on === el.classList.contains('live')) return; el.classList.toggle('live', on); if (on && !reduce && !player.open) { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); };
  el._live = live;
  el.addEventListener('click', () => openPlayer(i, el));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPlayer(i, el); } });
  if (!touch) {
    el.addEventListener('pointerenter', () => live(true));
    el.addEventListener('pointerleave', () => { live(false); scr.style.transform = ''; scr.style.setProperty('--gy', '-60%'); });
    el.addEventListener('pointermove', e => { if (reduce) return; const r = scr.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; scr.style.transform = `rotateX(${(.5 - y) * 8}deg) rotateY(${(x - .5) * 10}deg) scale(1.03)`; scr.style.setProperty('--gx', x * 100 + '%'); scr.style.setProperty('--gy', y * 100 + '%'); });
  }
  return el;
});
function layoutWall() { const n = innerWidth < 760 ? 2 : 3; if (n === nCols) return; nCols = n; cards.forEach((c, i) => cols[i % n].appendChild(c)); }
layoutWall();
if ('IntersectionObserver' in window) {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: .2 });
  cards.forEach(c => seen.observe(c));
  if (touch) { const mid = new IntersectionObserver(es => es.forEach(e => e.target._live(e.intersectionRatio > .85)), { threshold: [0, .85, 1] }); cards.forEach(c => mid.observe(c)); }
} else cards.forEach(c => c.classList.add('in'));

/* ---------- 开场 ---------- */
function start() { root.classList.add('ready'); }
if (reduce) start(); else { const im = $('.h-img'); let n = 0; const go = () => { if (++n >= 2) setTimeout(start, 120); }; if (im.complete) go(); else im.addEventListener('load', go); if (document.fonts) document.fonts.ready.then(go); else go(); }

if (reduce) { $('#drum').firstElementChild.classList.add('on'); return; }

/* ---------- 光带：跟着鼠标的一条铬光，闲着自己绕 ---------- */
const cv = $('#trail'), cx = cv.getContext('2d'); let dpr = 1, vw = 0, vh = 0, isM = false;
const NP = 34, pts = Array.from({ length: NP }, () => ({ x: -200, y: -200 }));
let tx = 0, ty = 0, px = 0, py = 0, mx = innerWidth * .7, my = innerHeight * .4, lastMove = -1e9;
function size() { vw = innerWidth; vh = innerHeight; isM = vw < 760; dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr; layoutWall(); }
function drawTrail(now, dt) {
  let hx = mx, hy = my; const idle = now - lastMove > 2200;
  if (idle) { const t = now / 1000; hx = vw * (.5 + .36 * Math.cos(t * .9)); hy = vh * (.5 + .3 * Math.sin(t * 1.35)); }
  const k = Math.min(1, dt * (idle ? 5 : 16)); pts[0].x += (hx - pts[0].x) * k; pts[0].y += (hy - pts[0].y) * k;
  for (let i = 1; i < NP; i++) { const f = Math.min(1, dt * 22); pts[i].x += (pts[i - 1].x - pts[i].x) * f; pts[i].y += (pts[i - 1].y - pts[i].y) * f; }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, vw, vh); cx.lineCap = 'round'; cx.globalCompositeOperation = 'lighter';
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < NP - 1; i++) {
    const a = pts[i], b = pts[i + 1], u = 1 - i / NP;
    cx.strokeStyle = pass ? `rgba(255,250,240,${.85 * u * u})` : `rgba(224,138,66,${.22 * u})`;
    cx.lineWidth = pass ? 1 + 3.2 * u * u : 6 + 20 * u;
    cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
  }
}

/* ---------- 滚动联动 ---------- */
const hero = $('#hero'), hBox = $('#hBox'), hBox2 = $('#hBox2'), mA = $('#mA'), mB = $('#mB');
const services = $('#services'), sImg = $('#sImg'), drum = $('#drum'), lis = [...drum.children], sTag = $('#sTag'), sEn = $('#sEn'), sNo = $('#sNo');
const tools = $('#tools'), rBox = $('#rBox'), flashes = $$('#flashes i'), toolA = $('#toolA'), toolB = $('#toolB'), plat = $$('.tool ul li');
const end = $('#end'), eMast = $('#eMast'), eImg = $('#eImg'), films = $('#films');
let sy = scrollY, last = 0, sIdx = -1, lastTp = 0;
const prog = el => clamp((sy - el.offsetTop) / Math.max(1, el.offsetHeight - vh));
const near = el => sy > el.offsetTop - vh && sy < el.offsetTop + el.offsetHeight;
const pad2 = n => String(n).padStart(2, '0');
const FL = [.06, .16, .27, .4, .55, .7];

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = 0; return; }
  const dt = Math.min(.05, (now - (last || now)) / 1000) || .016; last = now;
  sy += (scrollY - sy) * Math.min(1, dt * 9); if (Math.abs(scrollY - sy) < .2) sy = scrollY;
  px += (tx - px) * Math.min(1, dt * 5); py += (ty - py) * Math.min(1, dt * 5);
  const t = now / 1000;
  root.style.setProperty('--sheen', (50 + px * 38 + Math.sin(t * .7) * 26).toFixed(1) + '%');
  drawTrail(now, dt);

  if (near(hero)) {
    const p = prog(hero), e = io(p), bob = Math.sin(t * 1.5) * 7;
    hBox.style.transform = `translate(calc(-50% + ${px * -12}px),calc(-50% + ${py * -8 - e * 40}px)) scale(${1 + e * .32})`;
    hBox2.style.transform = `translate(calc(-50% + ${px * -30}px),calc(-50% + ${py * -18 + bob - e * 90}px)) scale(${1 + e * .5}) rotate(${px * -1.2}deg)`;
    const sp = e * (isM ? 0 : 34), up = isM ? e * 30 : 0;
    mA.style.transform = `translate(calc(${-sp}vw + ${px * 14}px),${-up}vw)`;
    mB.style.transform = `translate(calc(${sp}vw + ${px * 14}px),${up}vw)`;
    mA.style.opacity = mB.style.opacity = 1 - clamp((p - .45) / .4);
  }

  if (near(films)) {
    const mid = sy + vh / 2 - (wall.offsetTop + films.offsetTop + wall.offsetHeight / 2), f = isM ? [-.05, .07] : [-.07, .1, -.03];
    cols.forEach((c, i) => { if (i < nCols) c.style.transform = `translateY(${mid * f[i]}px)`; });
  }

  if (near(services)) {
    const p = prog(services), idx = clamp(Math.floor(p * lis.length * .999), 0, lis.length - 1);
    if (idx !== sIdx) {
      sIdx = idx; lis.forEach((l, i) => l.classList.toggle('on', i === idx));
      drum.style.transform = `translateY(${-idx * lis[0].offsetHeight}px)`;
      sTag.textContent = lis[idx].dataset.tag; sEn.textContent = lis[idx].dataset.en; sNo.textContent = pad2(idx + 1) + ' / ' + pad2(lis.length);
      if (sImg.animate) sImg.animate([{ filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }], { duration: 520, easing: 'ease-out' });
    }
    const base = isM ? 'translate(-50%,0)' : 'translateY(-50%)';
    sImg.style.transform = `${base} translate(${px * -16}px,${py * -10 + Math.sin(t * 1.2) * 5}px) rotate(${(p - .5) * 3}deg) scale(${1 + p * .06})`;
  }

  if (near(tools)) {
    const p = prog(tools), e = io(clamp(p / .8));
    rBox.style.transform = `translateX(calc(-50% + ${px * -14}px)) scale(${.8 + e * .34})`;
    FL.forEach((th, i) => { if ((lastTp < th) !== (p < th) && flashes[i].animate) flashes[i].animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }); });
    lastTp = p;
    const a = outC(clamp((p - .3) / .22)), b = outC(clamp((p - .5) / .22)), yy = isM ? '0px' : '-50%';
    toolA.style.opacity = a; toolA.style.transform = isM ? `translate(0,${(1 - a) * 50}px)` : `translate(${(1 - a) * -80}px,${yy})`;
    toolB.style.opacity = b; toolB.style.transform = isM ? `translate(0,${(1 - b) * 50}px)` : `translate(${(1 - b) * 80}px,${yy})`;
    const hi = Math.floor(now / 620) % plat.length; plat.forEach((l, i) => l.classList.toggle('hit', i === hi));
  }

  if (sy > end.offsetTop - vh) {
    const p = prog(end), pre = clamp((sy - (end.offsetTop - vh)) / vh), e = outC(clamp(p / .7));
    eMast.style.transform = `translate(${px * 16}px,-50%) scale(${1.5 - .5 * outC(pre * .6 + p * .4)})`;
    eImg.style.transform = `translate(calc(-50% + ${px * -22}px),${(1 - e) * 36 + Math.sin(t * 1.3) * .6}%)`;
  }
}

addEventListener('resize', size);
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; tx = mx / vw * 2 - 1; ty = my / vh * 2 - 1; lastMove = performance.now(); }, { passive: true });
size(); requestAnimationFrame(frame);
})();
