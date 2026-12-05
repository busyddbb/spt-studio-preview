// 入口 B 版：一张黑色挡板，上面挖出 SPT 三个字母的洞；挡板下面是一整屏的片子
// 片子不进遮罩、不放大，只有挡板在动：入场、视差、离场时字母朝镜头推近都是一层 transform
// 一个 rAF 时钟管漂移、视差、推近；换片用两层视频淡入淡出加横移；离开本屏就全部停
const HOLD = 4000, FADE = 900, EASE = 'cubic-bezier(.22,1,.36,1)', EXPO = 'cubic-bezier(.16,1,.3,1)';
const ZOOM = 900;

export function createHeroB(section, { cuts, rm, fine, letters }) {
  const n = cuts.length;
  const still = k => `media/stills/${cuts[k].still}.webp`;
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
  const edge = svg('hb-edge', riseEl);
  const edgePath = document.createElementNS(NS, 'path'); edgePath.setAttribute('vector-effect', 'non-scaling-stroke'); edge.append(edgePath);
  // 入场时盖住每个字母的黑片，从下往上擦掉
  const covers = letters.map(() => { const s = svg('hb-cover', riseEl); const p = document.createElementNS(NS, 'path'); s.append(p); return { s, p }; });
  const studio = el('p', 'hb-studio', riseEl); studio.textContent = 'STUDIO'; studio.setAttribute('aria-hidden', 'true');
  section.insertBefore(film, grain); section.insertBefore(box, grain); section.insertBefore(wrap, grain);

  // ---------- 布局 ----------
  let W = 1, H = 1, k = 1, bx = 0, by = 0, ox = 0, oy = 0, S = 12;
  const M = 80; // 挡板四边多出来的量，视差和上浮时不露边
  const tf = d => d.replace(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)/g, (_, x, y) => `${(bx + (x - 1) * k).toFixed(2)} ${(by + (y - 2) * k).toFixed(2)}`);
  function layout() {
    const r = section.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    const b = box.getBoundingClientRect(); bx = b.left - r.left; by = b.top - r.top; k = b.width / 298;
    const ds = letters.map(tf);
    plate.setAttribute('viewBox', `${-M} ${-M} ${W + 2 * M} ${H + 2 * M}`);
    Object.assign(plate.style, { left: -M + 'px', top: -M + 'px', width: W + 2 * M + 'px', height: H + 2 * M + 'px' });
    platePath.setAttribute('d', `M${-M} ${-M}H${W + M}V${H + M}H${-M}Z` + ds.join(''));
    edge.setAttribute('viewBox', `0 0 ${W} ${H}`);
    edgePath.setAttribute('d', ds.join(''));
    // 每个字母的黑片按自己的外框放，擦除用百分比
    letters.forEach((d, i) => {
      const nums = [...d.matchAll(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)/g)].map(m => [+m[1], +m[2]]);
      const xs = nums.map(p => bx + (p[0] - 1) * k), ys = nums.map(p => by + (p[1] - 2) * k);
      const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2, x1 = Math.ceil(Math.max(...xs)) + 2, y1 = Math.ceil(Math.max(...ys)) + 2;
      const c = covers[i]; c.s.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
      Object.assign(c.s.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
      c.p.setAttribute('d', ds[i]);
    });
    // 推近的中心：P 左边那根粗竖（单位坐标 132,55），放大到它把整屏盖住
    ox = bx + 131 * k; oy = by + 53 * k;
    lastS = 1; zoomView(1);
    S = 1.6 * Math.max(ox / (14 * k), (W - ox) / (14 * k), oy / (50 * k), (H - oy) / (47 * k));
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
    const vb = (x, y, w, h) => `${(ox + (x - ox) / s).toFixed(2)} ${(oy + (y - oy) / s).toFixed(2)} ${(w / s).toFixed(2)} ${(h / s).toFixed(2)}`;
    plate.setAttribute('viewBox', vb(-M, -M, W + 2 * M, H + 2 * M));
    edge.setAttribute('viewBox', vb(0, 0, W, H));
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
    riseEl.animate([{ transform: 'translate3d(0,24px,0)' }, { transform: 'translate3d(0,0,0)' }], { duration: 1400, delay: 120, easing: EXPO, fill: 'backwards' });
    covers.forEach((c, i) => {
      const o = { duration: 1100, delay: 120 + i * 90, easing: EXPO, fill: 'forwards' };
      const a = c.s.animate([{ clipPath: 'inset(0 0 0% 0)', opacity: 1 }, { clipPath: 'inset(0 0 100% 0)', opacity: 0 }], o);
      a.onfinish = () => { c.s.style.display = 'none'; };
    });
    setTimeout(() => { edge.classList.add('on'); section.classList.add('revealed'); }, 950);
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
