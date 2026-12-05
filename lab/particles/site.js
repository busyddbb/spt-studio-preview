(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mq = matchMedia('(prefers-reduced-motion: reduce)'), reduce = mq.matches;
mq.addEventListener('change', () => location.reload());

const FILMS = [
  { n: '01', id: 270, t: '从渔火到世界之城', g: '深圳城市形象片', d: '01:54' },
  { n: '02', id: 269, t: '巧娘 · 上集', g: '国风剧情动画', d: '02:12' },
  { n: '03', id: 282, t: '新中式女装', g: '时尚广告', d: '00:28' },
  { n: '04', id: 272, t: '致敬经典名场面', g: '创意广告', d: '00:30' },
  { n: '05', id: 271, t: '管道里的古装喜剧', g: '品牌剧情短片', d: '01:11' },
  { n: '07', id: 267, t: '母女的淋浴时光', g: '卫浴产品广告', d: '00:57' },
  { n: '08', id: 343, t: '巧娘 · 下集', g: '国风剧情动画', d: '01:48' }
];
const steps = $$('.step'), frame = $('#frame'), clip = $('#clip'), stepNo = $('#stepNo');
const pad = n => String(n).padStart(2, '0');

/* ---------- 片 ---------- */
const list = $('#filmList'), info = $('#filmInfo'); let film = -1, active = -1;
FILMS.forEach((f, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = f.t; b.addEventListener('click', () => setFilm(i)); li.appendChild(b); list.appendChild(li); });
function setFilm(i) {
  film = (i + FILMS.length) % FILMS.length; const f = FILMS[film];
  [...list.children].forEach((li, k) => li.firstChild.setAttribute('aria-current', k === film));
  info.textContent = `${pad(film + 1)} / ${pad(FILMS.length)} · ${f.d} · ${f.g}`;
  clip.poster = `media/films/film-${f.n}.webp`; clip.src = `media/films/film-${f.n}.mp4`;
  if (frame.classList.contains('on') && !player.open) clip.play().catch(() => {});
}
clip.loop = false; clip.addEventListener('ended', () => setFilm(film + 1));

const player = $('#player'), pVideo = $('#pVideo'), pName = $('#pName'), pNote = $('#pNote');
$('#playBtn').addEventListener('click', () => {
  const f = FILMS[film]; pName.textContent = f.t; pNote.textContent = f.d; pVideo.poster = clip.poster;
  pVideo.onerror = () => {
    pVideo.onerror = () => { pVideo.onerror = null; pNote.textContent = '影片暂时无法播放'; };
    pNote.textContent = '7 秒预览'; pVideo.src = `media/films/film-${f.n}.mp4`; pVideo.loop = true; pVideo.play().catch(() => {});
  };
  pVideo.onerror = () => { pVideo.onerror = null; pNote.textContent = '影片暂时无法播放'; };
  pNote.textContent = '7 秒预览'; pVideo.loop = true; pVideo.src = `media/films/film-${f.n}.mp4`;
  if (player.showModal) player.showModal(); else player.setAttribute('open', '');
  document.body.style.overflow = 'hidden'; clip.pause(); pVideo.play().catch(() => {}); $('#pClose').focus();
});
function onClosed() { pVideo.onerror = null; pVideo.pause(); pVideo.removeAttribute('src'); pVideo.load(); document.body.style.overflow = ''; if (frame.classList.contains('on')) clip.play().catch(() => {}); }
player.addEventListener('close', onClosed);
$('#pClose').addEventListener('click', () => player.close ? player.close() : (player.removeAttribute('open'), onClosed()));
player.addEventListener('click', e => { if (e.target === player) player.close(); });

function setStep(i) {
  if (i === active) return; active = i;
  steps.forEach((s, k) => s.classList.toggle('on', k === i));
  stepNo.textContent = pad(i + 1) + ' / ' + pad(steps.length);
  const isFrame = steps[i].dataset.shape === '@frame';
  frame.classList.toggle('on', isFrame); $('#playBtn').tabIndex = isFrame ? 0 : -1;
  if (isFrame) { if (film < 0) setFilm(0); else if (!player.open) clip.play().catch(() => {}); } else clip.pause();
  if (!reduce) morph(i);
}
function whichStep() { const y = scrollY + innerHeight * .5; let k = 0; steps.forEach((s, i) => { if (s.offsetTop <= y) k = i; }); return k; }

if (reduce) { setFilm(0); steps.forEach(s => s.classList.add('on')); frame.classList.add('on'); return; }

/* ---------- 粒子：一万个墨点，排成每一屏的字 ---------- */
const cv = $('#field'), cx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, N = 0, shapes = [], ready = false;
let X, Y, VX, VY, TX, TY, DL, SZ;
let mx = -9999, my = -9999, last = 0;

function sample(shape) {
  const pts = [];
  if (shape === '@frame') {
    const w = Math.min(W * (W < 720 ? .9 : .6), H * .6 * 16 / 9), h = w * 9 / 16, x0 = (W - w) / 2, y0 = (H - h) / 2;
    frame.style.setProperty('--fw', w + 'px');
    const per = 2 * (w + h), nb = Math.floor(N * .72);
    for (let i = 0; i < nb; i++) { let d = Math.random() * per, off = (Math.random() ** 2) * 16 + 2, x, y;
      if (d < w) { x = x0 + d; y = y0 - off; } else if ((d -= w) < h) { x = x0 + w + off; y = y0 + d; } else if ((d -= h) < w) { x = x0 + w - d; y = y0 + h + off; } else { d -= w; x = x0 - off; y = y0 + h - d; }
      pts.push(x, y); }
    for (let i = nb; i < N; i++) { const a = Math.random() * Math.PI * 2, r = (.62 + Math.random() * .5); pts.push(W / 2 + Math.cos(a) * w * r * .62, H / 2 + Math.sin(a) * h * r * .9); }
    return pts;
  }
  const lines = shape.split('|'), oc = document.createElement('canvas'); oc.width = W; oc.height = H; const o = oc.getContext('2d', { willReadFrequently: true });
  const fam = '"Inter Tight","Noto Sans SC",sans-serif'; let size = 400; o.font = `900 ${size}px ${fam}`;
  const widest = Math.max(...lines.map(l => o.measureText(l).width));
  size = Math.min(size * (W * .88) / widest, (H * .6) / (lines.length * .98)); o.font = `900 ${size}px ${fam}`;
  o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000';
  const lh = size * .98, top = H / 2 - lh * (lines.length - 1) / 2 + size * .03;
  if ('letterSpacing' in o) o.letterSpacing = (-size * .02) + 'px';
  lines.forEach((l, i) => o.fillText(l, W / 2, top + i * lh));
  const data = o.getImageData(0, 0, W, H).data, all = [], st = W < 720 ? 2 : 3;
  for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) if (data[(y * W + x) * 4 + 3] > 128) all.push(x, y);
  const cnt = all.length / 2;
  for (let i = 0; i < N; i++) { const k = (Math.random() * cnt | 0) * 2; pts.push(all[k] + (Math.random() - .5) * st, all[k + 1] + (Math.random() - .5) * st); }
  return pts;
}
function build() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
  const n = W < 720 ? 9000 : 22000;
  if (n !== N) { N = n; X = new Float32Array(N); Y = new Float32Array(N); VX = new Float32Array(N); VY = new Float32Array(N); TX = new Float32Array(N); TY = new Float32Array(N); DL = new Float32Array(N); SZ = new Float32Array(N);
    for (let i = 0; i < N; i++) { X[i] = Math.random() * W; Y[i] = Math.random() * H; SZ[i] = 1.1 + Math.random() * 1.4; } }
  shapes = steps.map(s => sample(s.dataset.shape));
  if (active > -1) morph(active, true);
}
function morph(i, quiet) {
  if (!ready) return; const p = shapes[i];
  for (let k = 0; k < N; k++) {
    TX[k] = p[k * 2]; TY[k] = p[k * 2 + 1];
    if (!quiet) { DL[k] = Math.random() * .32; const dx = X[k] - W / 2, dy = Y[k] - H / 2, d = Math.hypot(dx, dy) + 1, f = 7 + Math.random() * 16; VX[k] += (-dy / d) * f + (Math.random() - .5) * 10; VY[k] += (dx / d) * f + (Math.random() - .5) * 10; }
  }
}
function tick(now) {
  requestAnimationFrame(tick); if (document.hidden) { last = 0; return; }
  const dt = Math.min(.05, (now - (last || now)) / 1000) || .016; last = now; const s = dt * 60, t = now / 1000;
  const k = whichStep(); if (k !== active) setStep(k);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.fillStyle = '#0b0b0c';
  const R = W < 720 ? 70 : 120, R2 = R * R, damp = Math.pow(.86, s);
  for (let i = 0; i < N; i++) {
    let x = X[i], y = Y[i], vx = VX[i], vy = VY[i];
    if (DL[i] > 0) { DL[i] -= dt; vx *= .97; vy *= .97; }
    else { vx += (TX[i] + Math.sin(t * 1.3 + i) * .7 - x) * .05 * s; vy += (TY[i] + Math.cos(t * 1.1 + i * 1.7) * .7 - y) * .05 * s; vx *= damp; vy *= damp; }
    const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
    if (d2 < R2) { const d = Math.sqrt(d2) + .01, f = (1 - d / R) * 5.5 * s; vx += dx / d * f; vy += dy / d * f; }
    x += vx * s; y += vy * s; X[i] = x; Y[i] = y; VX[i] = vx; VY[i] = vy;
    const z = SZ[i]; cx.fillRect(x, y, z, z);
  }
}
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
addEventListener('pointerleave', () => { mx = my = -9999; });
addEventListener('touchend', () => { mx = my = -9999; }, { passive: true });
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) build(); }, 180); });

const zh = steps.map(s => s.dataset.shape).join('');
const fontsOk = document.fonts ? Promise.race([Promise.all([document.fonts.load('900 80px "Inter Tight"', 'SPTUDIOCanvasPublishAgent'), document.fonts.load('900 80px "Noto Sans SC"', zh)]), new Promise(r => setTimeout(r, 3500))]) : Promise.resolve();
N = 0; W = innerWidth; H = innerHeight;
fontsOk.then(() => { ready = true; build(); active = -1; setStep(whichStep()); });
requestAnimationFrame(tick);
})();
