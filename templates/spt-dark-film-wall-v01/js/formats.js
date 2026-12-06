// 类型：大字跑马灯（行数跟 内容.列表.类型 走）。一行一个类型，中文实心 / 英文空心交替，单双行反向慢慢走
// 滚轮、拖动给速度和倾斜（有惯性，慢慢回到原速）；指着一行：这一行全白变慢，其他压暗，身后浮出一条画面跟着指针
// 只用 translate3d / skewX；一个 rAF 管全部；离开本屏就停
export function createFormats(section, { rm, fine, items = [] }) {
  const list = section.querySelector('.fm');
  const rows = [...list.querySelectorAll('.fm-row')];
  const imgBox = section.querySelector('.fm-img'), img = imgBox.querySelector('img');
  const R = rows.map((row, i) => ({ row, track: row.querySelector('.fm-track'), it: items[i] || {}, dir: i % 2 ? 1 : -1, x: 0, unit: 1, k: 1 }));
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let W = innerWidth, built = false;

  function unitHTML(r, i) {
    const a = i % 2 ? 'o' : 'f', b = i % 2 ? 'f' : 'o';
    return `<span class="u"><span class="zh ${a}">${esc(r.it.中)}</span><span class="sep"></span><span class="en ${b}">${esc(r.it.英)}</span><span class="sep"></span></span>`;
  }
  function build() {
    W = innerWidth;
    R.forEach((r, i) => {
      r.track.innerHTML = unitHTML(r, i);
      r.unit = Math.max(1, r.track.firstChild.getBoundingClientRect().width);
      const n = Math.ceil((W * 1.2) / r.unit) + 2;   // 盖满一屏再多两段，挪一段的距离就无缝接上
      r.track.innerHTML = unitHTML(r, i).repeat(n);
      r.x = -((i * 0.37 * r.unit) % r.unit);
      r.track.style.transform = `translate3d(${r.x.toFixed(1)}px,0,0)`;
    });
    built = true;
  }

  // ---------- 状态 ----------
  const phone = !fine;
  const BASE = phone ? 26 : 38;          // 像素/秒
  let vel = 0, raf = 0, last = 0, on = false, hot = -1, ix = 0, iy = 0, tix = 0, tiy = 0, imgOn = false;
  const st = { frames: 0 }; window.__fm = st;
  function push(v) { vel = Math.max(-2400, Math.min(2400, vel + v)); kick(); }
  function kick() { if (on && !rm && !raf) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0; if (!on) return;
    const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60); last = now;
    vel *= Math.exp(-dt * 2.6);           // 惯性：慢慢回到原速
    if (Math.abs(vel) < .5) vel = 0;
    const sp = Math.abs(vel), skew = Math.min(9, sp * .006);
    R.forEach((r, i) => {
      const slow = hot === i ? .22 : 1;
      r.k += (slow - r.k) * Math.min(1, dt * 5);
      // 每行顺着自己的方向走；滚得越快走得越快、斜得越多
      r.x += r.dir * (BASE + sp * .5) * r.k * dt;
      // 拉回到 [-unit, 0) 之间
      if (r.x <= -r.unit) r.x += r.unit; else if (r.x > 0) r.x -= r.unit;
      r.track.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0) skewX(${(r.dir * skew).toFixed(2)}deg)`;
    });
    if (imgOn) {
      ix += (tix - ix) * Math.min(1, dt * 6); iy += (tiy - iy) * Math.min(1, dt * 6);
      imgBox.style.transform = `translate3d(${ix.toFixed(1)}px,${iy.toFixed(1)}px,0)`;
    }
    st.frames++;
    raf = requestAnimationFrame(tick);
  }

  // ---------- 指着一行 ----------
  function setHot(i, x) {
    if (i === hot && i >= 0) { if (x != null) aim(i, x); return; }
    hot = i;
    rows.forEach((r, k) => r.classList.toggle('on', k === i));
    list.classList.toggle('hot', i >= 0);
    if (i < 0) { imgBox.classList.remove('on'); imgOn = imgOn && !rm; return; }
    const src = (R[i].it && R[i].it.图) || '';
    if (src && img.getAttribute('src') !== src) img.src = src;
    const first = !imgBox.classList.contains('on');
    aim(i, x == null ? innerWidth / 2 : x);
    if (first || rm) { ix = tix; iy = tiy; imgBox.style.transform = `translate3d(${ix}px,${iy}px,0)`; }
    imgBox.classList.add('on'); imgOn = true; kick();
  }
  function aim(i, x) {
    const sr = section.getBoundingClientRect(), rr = rows[i].getBoundingClientRect(), b = imgBox.getBoundingClientRect();
    tix = x - sr.left - b.width / 2; tiy = rr.top - sr.top + rr.height / 2 - b.height / 2;
  }
  const rowOf = e => { const r = e.target.closest && e.target.closest('.fm-row'); return r ? rows.indexOf(r) : -1; };
  if (fine) {
    list.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setHot(rowOf(e), e.clientX); }, { passive: true });
    list.addEventListener('pointerleave', () => setHot(-1));
  }

  // ---------- 滚轮、拖动给速度 ----------
  section.addEventListener('wheel', e => { if (!rm) push(-(e.deltaX + e.deltaY * .6) * 6); }, { passive: true });
  let drag = null;
  section.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now(), moved: 0 }; });
  section.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.lx, now = performance.now(), dtm = Math.max(8, now - drag.t);
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x), Math.abs(e.clientY - drag.y));
    if (!rm && Math.abs(dx) > 0) push(dx / dtm * 1000 * .35);
    drag.lx = e.clientX; drag.t = now;
  }, { passive: true });
  const up = e => {
    if (!drag) return; const d = drag; drag = null;
    // 手机上轻点一行：高亮它，再点一次取消
    if (!fine && d.moved < 8) { const i = rowOf(e); setHot(i === hot ? -1 : i, e.clientX); }
  };
  section.addEventListener('pointerup', up); section.addEventListener('pointercancel', () => { drag = null; });

  let rT = 0;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { if (built) build(); }, 150); });

  function run(v) {
    if (v && !built) build();
    section.inert = !v;
    on = v;
    if (!v) { if (raf) cancelAnimationFrame(raf); raf = 0; vel = 0; if (!fine) setHot(-1); return; }
    kick();
  }
  // 空闲时先把字排好，第一次进本屏不用现排
  const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
  function prebuild() { idle(() => { if (!built) build(); }); }
  return { run, push, prebuild, state: st };
}
