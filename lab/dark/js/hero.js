// 入口的片子蒙太奇（?hero=a 铺满整屏；?hero=b 放在 SPT 字母里面）
// 两个 <video>：一个在放，一个先把下一条停在起点；每 2.4 秒硬切一次
// 放不了（自动播放被拦、出错）就换成静帧慢推；减动效只给一张静帧
const CUT = 2400, KB = 4800;

export function createHeroFilm(section, { cuts, mode, rm, fine }) {
  const n = cuts.length;
  const pad = i => String(i + 1).padStart(2, '0');
  const box = document.createElement('div'); box.className = 'hf'; box.setAttribute('aria-hidden', 'true');
  const par = document.createElement('div'); par.className = 'hf-par'; box.append(par);
  const layers = [0, 1].map(() => {
    const c = document.createElement('div'); c.className = 'hf-c';
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'metadata';
    ['muted', 'playsinline', 'webkit-playsinline'].forEach(a => v.setAttribute(a, ''));
    v.setAttribute('preload', 'metadata'); v.disablePictureInPicture = true;
    c.append(v); par.append(c);
    return { c, v, k: -1, ok: false, anim: null };
  });
  const kb = document.createElement('div'); kb.className = 'hf-kb';
  const kbImgs = [0, 1].map(() => { const im = new Image(); im.alt = ''; im.decoding = 'async'; kb.append(im); return im; });
  par.append(kb);
  // 首帧永远不是黑的：盒子底下先铺第一条的静帧
  const still = k => `media/stills/${cuts[k].still}.webp`;
  box.style.backgroundImage = `url("${still(0)}")`;
  const grain = section.querySelector('.grain');
  section.insertBefore(box, grain);
  let idx = null;
  if (mode === 'a') {
    const dim = document.createElement('div'); dim.className = 'hf-dim'; dim.setAttribute('aria-hidden', 'true');
    section.insertBefore(dim, grain);
    idx = document.createElement('p'); idx.className = 'hf-idx'; idx.setAttribute('aria-hidden', 'true');
    idx.innerHTML = '<b></b><span class="num"></span>';
    section.append(idx);
  } else {
    const s = document.createElement('p'); s.className = 'hf-studio'; s.textContent = 'STUDIO'; s.setAttribute('aria-hidden', 'true');
    section.append(s);
  }

  // ---------- 取景：按每条的裁切框和焦点算 cover ----------
  let bw = 1, bh = 1;
  function measure() { const r = box.getBoundingClientRect(); bw = Math.max(1, r.width); bh = Math.max(1, r.height); }
  function frame(L) {
    const q = cuts[L.k]; if (!q) return;
    const vw = L.v.videoWidth || q.w, vh = L.v.videoHeight || q.h;
    const [cx, cy, cw, ch] = q.crop || [0, 0, 1, 1];
    const [fx, fy] = (bh > bw && q.ft) ? q.ft : (q.f || [.5, .5]);
    const Cw = cw * vw, Ch = ch * vh, k = Math.max(bw / Cw, bh / Ch);
    const ww = bw / k, wh = bh / k;
    const mx = Math.min(Math.max(fx * Cw, ww / 2), Cw - ww / 2), my = Math.min(Math.max(fy * Ch, wh / 2), Ch - wh / 2);
    const s = L.v.style;
    s.width = vw * k + 'px'; s.height = vh * k + 'px';
    s.left = -(cx * vw + mx - ww / 2) * k + 'px'; s.top = -(cy * vh + my - wh / 2) * k + 'px';
  }

  // ---------- 状态 ----------
  const st = { i: 0, cuts: 0, mode: rm ? 'still' : 'video', on: false, fails: 0 };
  window.__hero = st;
  let front = 0, t = 0, waitT = 0;
  function label(k) {
    if (!idx) return;
    idx.firstChild.textContent = cuts[k].title;
    idx.lastChild.textContent = `${pad(k)} / ${pad(n - 1)}`;
  }
  function load(L, k) {
    L.k = k; L.ok = false;
    const q = cuts[k], v = L.v;
    v.poster = still(k);
    const seek = () => { try { v.currentTime = q.t; } catch (e) {} };
    v.onloadedmetadata = () => { frame(L); seek(); };
    v.onseeked = () => { if (L.k === k) L.ok = true; };
    v.onerror = () => { if (L.k === k) { L.ok = false; L.err = true; } };
    L.err = false;
    if (v.getAttribute('src') !== q.src) v.src = q.src;
    else if (v.readyState >= 1) { frame(L); seek(); }
  }
  function drift(el, dur) {
    if (!el.animate) return null;
    const z = mode === 'b' ? 1.06 : 1.04;
    return el.animate([{ transform: 'scale(1)' }, { transform: `scale(${z})` }], { duration: dur, easing: 'linear', fill: 'forwards' });
  }
  function showLayer(L) {
    layers.forEach(x => { x.c.classList.toggle('on', x === L); if (x !== L) { x.v.pause(); if (x.anim) { x.anim.cancel(); x.anim = null; } } });
    L.anim = drift(L.c, CUT + 300);
  }
  // 开始或从暂停回来：当前这条从头放
  function startVideo() {
    const L = layers[front];
    if (L.k !== st.i) load(L, st.i);
    const go = () => {
      if (!st.on) return;
      if (!L.ok) { if (L.err) return fail(); waitT = setTimeout(go, 80); return; }
      L.v.play().then(() => {
        if (!st.on) { L.v.pause(); return; }
        showLayer(L); label(st.i);
        load(layers[1 - front], (st.i + 1) % n);
        t = setTimeout(cut, CUT);
      }).catch(e => { if (e && e.name === 'AbortError') return; fail(); });
    };
    go();
  }
  function cut() {
    if (!st.on) return;
    const B = layers[1 - front];
    let tries = 0;
    const go = () => {
      if (!st.on) return;
      if (!B.ok) {
        if (B.err || ++tries > 20) { // 下一条不来就跳过它
          st.fails++; if (st.fails > 3) return fail();
          load(B, (B.k + 1) % n); tries = 0;
        }
        waitT = setTimeout(go, 80); return;
      }
      B.v.play().then(() => {
        if (!st.on) { B.v.pause(); return; }
        st.fails = 0;
        front = 1 - front; st.i = B.k; st.cuts++;
        showLayer(B); label(st.i);
        load(layers[1 - front], (st.i + 1) % n);
        t = setTimeout(cut, CUT);
      }).catch(e => { if (e && e.name === 'AbortError') return; fail(); });
    };
    go();
  }
  // ---------- 后备：静帧慢推 ----------
  let kbFront = 0, kbAnim = null;
  function fail() {
    clearTimeout(t); clearTimeout(waitT);
    layers.forEach(L => { L.v.pause(); L.c.classList.remove('on'); });
    st.mode = 'kb'; box.classList.add('kb');
    if (st.on) kbShow(st.i);
  }
  function kbShow(k) {
    const im = kbImgs[kbFront]; im.src = still(k);
    kbImgs.forEach(x => x.classList.toggle('on', x === im));
    st.i = k; label(k);
    if (kbAnim) kbAnim.cancel();
    kbAnim = im.animate ? im.animate([{ transform: 'scale(1.02)' }, { transform: 'scale(1.1)' }], { duration: KB + 400, easing: 'linear', fill: 'forwards' }) : null;
    kbImgs[1 - kbFront].src = still((k + 1) % n);
    t = setTimeout(() => { if (!st.on) return; kbFront = 1 - kbFront; st.cuts++; kbShow((st.i + 1) % n); }, KB);
  }
  function stillOnly() {
    box.classList.add('kb');
    kbImgs[0].src = still(0); kbImgs[0].classList.add('on'); label(0);
  }

  // ---------- 指针视差（B，桌面） ----------
  let px = 0, py = 0, tx = 0, ty = 0, praf = 0;
  if (mode === 'b' && fine && !rm) {
    section.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      tx = (e.clientX / innerWidth - .5) * -16; ty = (e.clientY / innerHeight - .5) * -10;
      if (!praf && st.on) praf = requestAnimationFrame(pstep);
    }, { passive: true });
  }
  function pstep() {
    praf = 0;
    px += (tx - px) * .08; py += (ty - py) * .08;
    par.style.transform = `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0) scale(1.03)`;
    if (st.on && Math.abs(tx - px) + Math.abs(ty - py) > .05) praf = requestAnimationFrame(pstep);
  }

  // ---------- 尺寸 ----------
  measure();
  let rT = 0;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { measure(); layers.forEach(L => L.k >= 0 && frame(L)); }, 120); });
  if (rm) stillOnly(); else label(0);

  function run(on) {
    on = on && !document.hidden;
    if (on === st.on) return;
    st.on = on;
    clearTimeout(t); clearTimeout(waitT);
    if (rm) return;
    if (!on) {
      layers.forEach(L => { L.v.pause(); if (L.anim) L.anim.pause(); });
      if (kbAnim) kbAnim.pause();
      if (praf) { cancelAnimationFrame(praf); praf = 0; }
      return;
    }
    measure();
    if (st.mode === 'kb') kbShow(st.i); else startVideo();
  }
  let want = false;
  document.addEventListener('visibilitychange', () => run(want));
  return { run(on) { want = on; run(on); }, state: st };
}
