// 入口：一张挡板，上面挖出字标字母的洞；挡板下面是一整屏的片子
// 字母形状取自 内容.图.字标 那张 SVG（每条 path 一块，按 viewBox 摆）；挡板、边线、擦除片都直接用字标的坐标，靠 viewBox 换算到屏幕
// 片子不进遮罩、不放大，只有挡板在动：入场、视差、离场时字母朝镜头推近都是一层 transform
// 一个 rAF 时钟管漂移、视差、推近；换片用两层视频淡入淡出加横移；离开本屏就全部停
// 时长和缓动读 搭配.css 当前一套的 --时长-慢、--缓动-推
const HOLD = 4000;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const msOf = (n, d) => { const v = css(n), x = parseFloat(v); return isNaN(x) ? d : /ms$/.test(v) ? x : x * 1000; };

// 字母里最「厚」的一点（离边最远）：推近时对准它，放大到这一圈盖满全屏
function deepest(mark) {
  const [vx, vy, vw, vh] = mark.box, sc = 360 / vw, w = 360, h = Math.max(8, Math.ceil(vh * sc));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.setTransform(sc, 0, 0, sc, -vx * sc, -vy * sc); g.fillStyle = '#000';
  mark.paths.forEach(p => { try { g.fill(new Path2D(p.d), p.rule === 'evenodd' ? 'evenodd' : 'nonzero'); } catch (e) {} });
  const a = g.getImageData(0, 0, w, h).data, D = new Float32Array(w * h), INF = 1e9;
  for (let i = 0; i < w * h; i++) D[i] = a[i * 4 + 3] > 127 ? INF : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : D[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (D[i]) D[i] = Math.min(D[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4); }
  let best = 0, bi = 0;
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (D[i]) { D[i] = Math.min(D[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4); if (D[i] > best) { best = D[i]; bi = i; } } }
  return { u: vx + ((bi % w) + .5) / sc, v: vy + (Math.floor(bi / w) + .5) / sc, r: Math.max(1, best / 3) / sc };
}

export function createHeroB(section, { cuts, rm, fine, mark, studio: studioEl }) {
  const FADE = msOf('--时长-慢', 900), EASE = css('--缓动-推') || 'cubic-bezier(.16,1,.3,1)', EXPO = EASE;
  const ZOOM = msOf('--时长-慢', 900);
  if (!mark) mark = { box: [0, 0, 100, 30], paths: [{ d: 'M0 0H100V30H0Z', rule: 'nonzero' }] };
  const [VX, VY, VW, VH] = mark.box;
  const letters = mark.paths.map(p => p.d);
  section.style.setProperty('--字标比', (VH / VW).toFixed(4));
  const deep = deepest(mark);
  const n = cuts.length;
  const still = k => cuts[k].still;
  const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (cls, parent) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); parent.append(e); return e; };
  const grain = section.querySelector('.grain');

  // ---------- 片子层：整屏，两层叠放 ----------
  const film = el('div', 'hb-film'); film.setAttribute('aria-hidden', 'true');
  const par = el('div', 'hb-par', film);   // 视差、推近（只在动的时候由 rAF 写）
  const drift = el('div', 'hb-drift', par); // 一直在走的慢推拉横摇（一个无限循环的动画，从不重启）
  const layers = [0, 1].map(() => {
    const c = el('div', 'hb-c', drift);
    const v = el('video', '', c);
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'metadata'; v.disablePictureInPicture = true;
    ['muted', 'playsinline', 'webkit-playsinline'].forEach(a => v.setAttribute(a, ''));
    v.setAttribute('preload', 'metadata');
    const im = el('img', '', c); im.alt = ''; im.decoding = 'async';
    return { c, v, im, k: -1, ok: false, err: false, anims: [] };
  });
  // 量位置用的空盒子（CSS 定好字母框的位置和大小）
  const box = el('div', 'hb-box');
  // ---------- 挡板：一整块黑，字母处挖空（奇偶填充，P 的内孔自动补回） ----------
  const wrap = el('div', 'hb-wrap');
  const riseEl = el('div', 'hb-rise', wrap);
  const plate = svg('hb-plate', riseEl);
  const platePath = document.createElementNS(NS, 'path'); platePath.setAttribute('fill-rule', 'evenodd'); plate.append(platePath);
  plate.setAttribute('preserveAspectRatio', 'none');
  const edge = svg('hb-edge', riseEl);
  const edgePath = document.createElementNS(NS, 'path'); edgePath.setAttribute('vector-effect', 'non-scaling-stroke'); edge.append(edgePath);
  edge.setAttribute('preserveAspectRatio', 'none');
  // 入场时盖住每个字母的黑片，从下往上擦掉
  const covers = letters.map(() => { const s = svg('hb-cover', riseEl); const p = document.createElementNS(NS, 'path'); s.append(p); return { s, p }; });
  const studio = studioEl || el('p', 'hb-studio'); studio.setAttribute('aria-hidden', 'true'); riseEl.append(studio);
  section.insertBefore(film, grain); section.insertBefore(box, grain); section.insertBefore(wrap, grain);

  // ---------- 布局：屏幕像素 ↔ 字标坐标 ----------
  let W = 1, H = 1, k = 1, bx = 0, by = 0, ox = 0, oy = 0, S = 12;
  const M = 80; // 挡板四边多出来的量，视差和上浮时不露边
  const ux = x => VX + (x - bx) / k, uy = y => VY + (y - by) / k;
  const vbPx = (x, y, w, h) => `${ux(x).toFixed(3)} ${uy(y).toFixed(3)} ${(w / k).toFixed(3)} ${(h / k).toFixed(3)}`;
  const allD = letters.join(' ');
  function layout() {
    const r = section.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    const b = box.getBoundingClientRect(); bx = b.left - r.left; by = b.top - r.top; k = Math.max(.01, b.width / VW);
    Object.assign(plate.style, { left: -M + 'px', top: -M + 'px', width: W + 2 * M + 'px', height: H + 2 * M + 'px' });
    platePath.setAttribute('d', `M${ux(-M)} ${uy(-M)}H${ux(W + M)}V${uy(H + M)}H${ux(-M)}Z ` + allD);
    edgePath.setAttribute('d', allD);
    // 每块字母的擦除黑片按自己的外框放（字标坐标里量，换回像素摆位置）
    letters.forEach((d, i) => {
      const c = covers[i]; c.p.setAttribute('d', d);
      let bb; try { bb = c.p.getBBox(); } catch (e) { bb = null; }
      if (!bb || !bb.width) bb = { x: VX, y: VY, width: VW, height: VH };
      const m = 2 / k, x0 = bb.x - m, y0 = bb.y - m, w = bb.width + 2 * m, h = bb.height + 2 * m;
      c.s.setAttribute('viewBox', `${x0} ${y0} ${w} ${h}`); c.s.setAttribute('preserveAspectRatio', 'none');
      Object.assign(c.s.style, { left: bx + (x0 - VX) * k + 'px', top: by + (y0 - VY) * k + 'px', width: w * k + 'px', height: h * k + 'px' });
    });
    // 推近的中心：字母里最厚的那一点，放大到它那一圈把整屏盖住
    ox = bx + (deep.u - VX) * k; oy = by + (deep.v - VY) * k;
    lastS = 1; zoomView(1);
    S = Math.max(2, 1.4 * Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy)) / (deep.r * k));
    layers.forEach(L => L.k >= 0 && frame(L));
  }

  // 片子按整屏 cover，用每条的裁切框和焦点
  function frame(L) {
    const q = cuts[L.k]; if (!q) return;
    const media = mode === 'kb' ? L.im : L.v;
    const vw = (mode === 'kb' ? L.im.naturalWidth : L.v.videoWidth) || q.w, vh = (mode === 'kb' ? L.im.naturalHeight : L.v.videoHeight) || q.h;
    const [cx, cy, cw, ch] = mode === 'kb' ? [0, 0, 1, 1] : (q.crop || [0, 0, 1, 1]);
    const [fx, fy] = (H > W && q.ft) ? q.ft : (q.f || [.5, .5]);
    const Cw = cw * vw, Ch = ch * vh, s = Math.max(W / Cw, H / Ch), ww = W / s, wh = H / s;
    const mx = Math.min(Math.max(fx * Cw, ww / 2), Cw - ww / 2), my = Math.min(Math.max(fy * Ch, wh / 2), Ch - wh / 2);
    Object.assign(media.style, { width: vw * s + 'px', height: vh * s + 'px', left: -(cx * vw + mx - ww / 2) * s + 'px', top: -(cy * vh + my - wh / 2) * s + 'px' });
  }

  // ---------- 换片 ----------
  let mode = rm ? 'still' : 'video';
  const st = { i: 0, fades: 0, mode, on: false, fadeLog: [] };
  window.__hb = st;
  let front = 0, fading = false, tNext = 0, tPoll = 0;
  function load(L, idx) {
    L.k = idx; L.ok = false; L.err = false;
    const q = cuts[idx];
    if (mode === 'kb') {
      L.im.onload = () => { if (L.k === idx) { L.ok = true; frame(L); } };
      L.im.src = still(idx); if (L.im.complete && L.im.naturalWidth) { L.ok = true; frame(L); }
      return;
    }
    const v = L.v; v.poster = still(idx);
    const seek = () => { try { v.currentTime = q.t; } catch (e) {} };
    v.onloadedmetadata = () => { if (L.k === idx) { frame(L); seek(); } };
    v.onseeked = () => { if (L.k === idx) L.ok = true; };
    v.onerror = () => { if (L.k === idx) L.err = true; };
    if (v.getAttribute('src') !== q.src) v.src = q.src;
    else if (v.readyState >= 1) { frame(L); seek(); }
  }
  // 这条还能放多久（片段只有 5.5–7 秒，留出淡出的时间）
  function holdFor(L) {
    if (mode === 'kb') return HOLD;
    const q = cuts[L.k], d = L.v.duration || 7;
    return Math.max(1200, Math.min(HOLD, (d - Math.max(L.v.currentTime || q.t, q.t)) * 1000 - FADE - 700));
  }
  function setOn(L) { layers.forEach(x => x.c.classList.toggle('on', x === L)); }
  function cancel(L) { L.anims.forEach(a => a.cancel()); L.anims = []; }
  function failToStills() {
    if (mode === 'kb') return;
    mode = st.mode = 'kb'; film.classList.add('kb');
    clearTimeout(tNext); clearTimeout(tPoll);
    layers.forEach(L => { L.v.pause(); cancel(L); });
    fading = false;
    load(layers[front], st.i); setOn(layers[front]);
    if (st.on) { load(layers[1 - front], (st.i + 1) % n); tNext = setTimeout(prepNext, HOLD); }
  }
  function startFront() {
    const L = layers[front];
    if (L.k !== st.i) load(L, st.i);
    const go = () => {
      if (!st.on) return;
      if (L.err) return failToStills();
      if (!L.ok) { tPoll = setTimeout(go, 60); return; }
      if (mode === 'kb') { setOn(L); tNext = setTimeout(prepNext, HOLD); return; }
      // 剩下不到 1.5 秒就回到这条的起点
      const q = cuts[L.k];
      if (L.v.duration && L.v.duration - L.v.currentTime < 1.5 + FADE / 1000) { try { L.v.currentTime = q.t; } catch (e) {} }
      L.v.play().then(() => {
        if (!st.on) { L.v.pause(); return; }
        setOn(L);
        const B = layers[1 - front]; if (B.k !== (st.i + 1) % n) load(B, (st.i + 1) % n);
        tNext = setTimeout(prepNext, holdFor(L));
      }).catch(e => { if (!e || e.name !== 'AbortError') failToStills(); });
    };
    go();
  }
  // 下一条先在底下放起来，放出几帧、缓冲够了才开始淡入
  function prepNext() {
    if (!st.on) return;
    const B = layers[1 - front];
    let waited = 0;
    const ready = () => mode === 'kb' ? B.ok : (B.ok && !B.v.paused && B.v.readyState >= 3 && B.v.currentTime >= cuts[B.k].t + .06);
    const poll = () => {
      if (!st.on) return;
      if (B.err || waited > 2500) { load(B, (B.k + 1) % n); waited = 0; }
      if (mode !== 'kb' && B.ok && B.v.paused) B.v.play().catch(e => { if (!e || e.name !== 'AbortError') failToStills(); });
      if (ready()) return crossfade(B);
      waited += 50; tPoll = setTimeout(poll, 50);
    };
    poll();
  }
  function crossfade(B) {
    const A = layers[front];
    fading = true; cancel(A); cancel(B);
    B.c.classList.add('on', 'in');
    const t0 = performance.now();
    st.fadeLog.push(t0); if (st.fadeLog.length > 20) st.fadeLog.shift();
    const o = { duration: FADE, easing: EASE, fill: 'forwards' };
    B.anims = [
      B.c.animate([{ opacity: 0 }, { opacity: 1 }], o),
      B.c.animate([{ transform: 'translate3d(3%,0,0) scale(1.08)' }, { transform: 'translate3d(0,0,0) scale(1)' }], { duration: FADE * 2, easing: EASE, fill: 'forwards' }),
    ];
    // 旧的一条不变透明（免得两层都半透明时露底），只往反方向滑；新的一条盖在上面淡入
    A.anims = [A.c.animate([{ transform: 'translate3d(0,0,0) scale(1)' }, { transform: 'translate3d(-2.5%,0,0) scale(1.03)' }], o)];
    // 两条片子同时在画面里播放时 Chrome 会把整页降到 30 帧：新的一条一开始淡入就把旧的停在当前帧（它在下面、很快被盖住，还在往反方向滑）
    if (mode !== 'kb') A.v.pause();
    // 新的一条滑稳了（1.8 秒）才收尾；收尾时把动画全部撤掉
    B.anims[1].onfinish = () => endFade(A, B);
  }
  function endFade(A, B) {
    if (!fading) return;
    fading = false;
    if (mode !== 'kb') A.v.pause();
    A.c.classList.remove('on'); B.c.classList.remove('in'); cancel(A); cancel(B);
    front = layers.indexOf(B); st.i = B.k; st.fades++;
    load(A, (st.i + 1) % n);
    if (st.on) tNext = setTimeout(prepNext, Math.max(300, holdFor(B) - FADE * 2));
  }
  function stopFilm() {
    clearTimeout(tNext); clearTimeout(tPoll);
    if (fading) { const A = layers[front], B = layers[1 - front]; B.anims.forEach(a => a.finish()); endFade(A, B); }
    layers.forEach(L => { if (mode !== 'kb') L.v.pause(); L.anims.forEach(a => a.pause()); });
  }

  // ---------- 动：常驻的漂移交给合成线程；rAF 只在指针视差回落和推近时跑 ----------
  let raf = 0, active = false, want = false;
  let px = 0, py = 0, tx = 0, ty = 0;
  let lastS = 1;
  function zoomView(s) {
    plate.setAttribute('viewBox', vbPx(ox + (-M - ox) / s, oy + (-M - oy) / s, (W + 2 * M) / s, (H + 2 * M) / s));
    edge.setAttribute('viewBox', vbPx(ox + (0 - ox) / s, oy + (0 - oy) / s, W / s, H / s));
  }
  let zv = 0, zA = null;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  // 片子一直慢慢推拉、横摇：一条 30 秒来回的动画，进出本屏只暂停/继续
  const loop = (!rm && drift.animate) ? drift.animate([
    { transform: 'translate3d(-12px,-5px,0) scale(1.05)' },
    { transform: 'translate3d(12px,6px,0) scale(1.1)' },
  ], { duration: 30000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }) : null;
  if (loop) loop.pause();
  // 手机没有指针：片子和字母慢慢反向晃
  const sway = (!rm && !fine && par.animate) ? [
    par.animate([{ transform: 'translate3d(9px,6px,0)' }, { transform: 'translate3d(-9px,-6px,0)' }], { duration: 9000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }),
    wrap.animate([{ transform: 'translate3d(-3px,-2px,0)' }, { transform: 'translate3d(3px,2px,0)' }], { duration: 9000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }),
  ] : [];
  sway.forEach(a => a.pause());
  if (fine && !rm) {
    section.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1; kick(); }, { passive: true });
    section.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });
  }
  function kick() { if (!raf && !rm && (active || zA)) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    px += (tx - px) * .07; py += (ty - py) * .07;
    if (zA) {
      const p = clamp((now - zA.t0) / zA.dur);
      zv = zA.from + (zA.to - zA.from) * eio(p);
      if (p >= 1) { const done = zA; zA = null; zv = done.to; if (done.end) done.end(); }
    }
    // 片子和指针反方向挪，字母同方向挪一点；推近时片子也往前推一点
    if (fine) {
      par.style.transform = `translate3d(${(-px * 14).toFixed(2)}px,${(-py * 9).toFixed(2)}px,0) scale(${(1 + zv * .1).toFixed(4)})`;
      wrap.style.transform = `translate3d(${(px * 5).toFixed(2)}px,${(py * 4).toFixed(2)}px,0)`;
    } else if (zv > 0 || zA) par.style.scale = (1 + zv * .1).toFixed(4);
    // 字母推近：改 SVG 的 viewBox（对数放大，速度看着均匀；矢量每帧重画，大倍数也不缺块）
    const s = Math.exp(Math.log(S) * zv);
    if (s !== lastS) { lastS = s; zoomView(s); }
    wrap.style.opacity = zv > .72 ? (1 - clamp((zv - .72) / .25)).toFixed(3) : '';
    const fadeZ = zv > 0 ? (1 - clamp(zv * 5)).toFixed(3) : '';
    edge.style.opacity = fadeZ; studio.style.opacity = fadeZ;
    const settling = fine && Math.abs(tx - px) + Math.abs(ty - py) > .002;
    if (zA || (active && settling)) raf = requestAnimationFrame(tick);
  }

  // ---------- 入场：S、P、T 依次从下往上擦出，整体上浮 24px；之后边线、STUDIO 和左上小字淡入 ----------
  let revealed = false;
  function reveal(animated) {
    if (revealed) return; revealed = true;
    if (!animated || rm) { covers.forEach(c => c.s.style.display = 'none'); edge.classList.add('on'); section.classList.add('revealed'); return; }
    riseEl.animate([{ transform: 'translate3d(0,24px,0)' }, { transform: 'translate3d(0,0,0)' }], { duration: FADE * 1.55, delay: 120, easing: EXPO, fill: 'backwards' });
    covers.forEach((c, i) => {
      const o = { duration: FADE * 1.22, delay: 120 + i * 90, easing: EXPO, fill: 'forwards' };
      const a = c.s.animate([{ clipPath: 'inset(0 0 0% 0)', opacity: 1 }, { clipPath: 'inset(0 0 100% 0)', opacity: 0 }], o);
      a.onfinish = () => { c.s.style.display = 'none'; };
    });
    setTimeout(() => { edge.classList.add('on'); section.classList.add('revealed'); }, FADE * 1.05);
  }

  // ---------- 进出本屏 ----------
  function start() {
    if (active) return;
    active = true; st.on = true;
    if (!rm) { startFront(); if (loop) loop.play(); sway.forEach(a => a.play()); }
  }
  function stop() {
    active = false; st.on = false;
    stopFilm();
    if (loop) loop.pause(); sway.forEach(a => a.pause());
    if (raf && !zA) { cancelAnimationFrame(raf); raf = 0; }
  }
  const zoomCls = on => { [wrap, par].forEach(e => e.classList.toggle('zooming', on)); };
  // how：'instant' 直接到位；'zoom' 离开时字母推近到满屏、回来时从满屏缩回
  function show(on, how) {
    want = on;
    const animated = how === 'zoom' && !rm;
    if (on) {
      if (!active) layout();
      reveal(!animated);
      if (animated) {
        if (!zA && zv === 0) zv = 1;   // 从别的屏回来：先满屏，再缩回字母
        zoomCls(true);
        zA = { from: zv, to: 0, t0: performance.now(), dur: ZOOM * Math.max(.4, zv), end: () => zoomCls(false) };
      } else { zA = null; zv = 0; tick0(); }
      start(); kick();
    } else {
      if (animated && active) {
        zoomCls(true);
        zA = { from: zv, to: 1, t0: performance.now(), dur: ZOOM * Math.max(.4, 1 - zv), end: () => { zoomCls(false); if (!want) { stop(); zv = 0; tick0(); } } };
        kick();
      } else { zA = null; zv = 0; stop(); tick0(); }
    }
  }
  // 停住后把字母摆回原位（下次进来是对的）
  function tick0() { wrap.style.opacity = ''; lastS = 1; zoomView(1); edge.style.opacity = ''; studio.style.opacity = ''; par.style.scale = ''; if (fine) { par.style.transform = ''; wrap.style.transform = ''; px = py = tx = ty = 0; } }

  layout();
  // 减动效：一张静帧，什么都不动
  if (rm) { mode = st.mode = 'kb'; film.classList.add('kb'); section.classList.add('revealed'); load(layers[0], 0); setOn(layers[0]); }
  let rT = 0;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(layout, 120); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (active) { stop(); st.hiddenStop = true; } }
    else if (st.hiddenStop && want) { st.hiddenStop = false; start(); }
  });
  return { show, state: st };
}
