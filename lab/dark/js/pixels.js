// 像素出现与悬停散开：一张覆盖舞台的画布，只在有动画时跑
export function createPixels(canvas, { acc = '#efc23f' } = {}) {
  const g = canvas.getContext('2d');
  let dpr = 1, raf = 0, bursts = [], parts = [];
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  }
  resize(); window.addEventListener('resize', resize);
  const origin = () => canvas.getBoundingClientRect();

  function burst(el, delay = 0, onShow) {
    const o = origin(), r = el.getBoundingClientRect();
    if (!r.width || !r.height) { el.classList.add('shown'); return; }
    const big = r.width * r.height > 120000;
    const cell = big ? 14 : (r.height < 70 ? 5 : 7);
    const cols = Math.ceil(r.width / cell), rows = Math.ceil(r.height / cell);
    const n = cols * rows, cells = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const cx = (i % cols) / cols, cy = Math.floor(i / cols) / rows;
      const sweep = (cx * .55 + cy * .25);
      cells[i * 4] = sweep * .5 + Math.random() * .28;           // 出现
      cells[i * 4 + 1] = .42 + sweep * .3 + Math.random() * .4;  // 消失
      cells[i * 4 + 2] = Math.random() < .1 ? 1 : 0;            // 琥珀色
      cells[i * 4 + 3] = .25 + Math.random() * .75;              // 亮度
    }
    bursts.push({ x: r.left - o.left, y: r.top - o.top, cell, cols, rows, cells, start: performance.now() + delay, dur: big ? 1000 : 760, el, shown: false, onShow, round: getComputedStyle(el).borderRadius });
    el.classList.remove('shown');
    loop();
  }

  function scatter(x, y, n = 16) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = .6 + Math.random() * 2.6;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 360 + Math.random() * 300, sz: 2 + Math.floor(Math.random() * 3) * 1.5, c: Math.random() < .3 ? 1 : 0 });
    }
    loop();
  }

  function loop() { if (!raf) raf = requestAnimationFrame(draw); }
  let lastT = 0;
  function draw(now) {
    raf = 0;
    const dt = lastT ? Math.min(50, now - lastT) : 16; lastT = now;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    bursts = bursts.filter(b => {
      const p = (now - b.start) / b.dur;
      if (p < 0) return true;
      if (!b.shown && p > .4) { b.shown = true; b.el.classList.add('shown'); b.onShow && b.onShow(); }
      if (p >= 1) return false;
      const { cells, cols, cell } = b, n = cells.length / 4;
      for (let i = 0; i < n; i++) {
        const t0 = cells[i * 4], t1 = cells[i * 4 + 1];
        if (p < t0 || p > t1) continue;
        const life = (p - t0) / (t1 - t0);
        const fl = life < .5 ? 1 : (Math.random() < .85 ? 1 : 0);
        const al = cells[i * 4 + 3] * (1 - life * .6) * fl;
        g.fillStyle = cells[i * 4 + 2] ? `rgba(239,194,63,${al})` : `rgba(246,242,234,${al * .85})`;
        g.fillRect(b.x + (i % cols) * cell, b.y + Math.floor(i / cols) * cell, cell - 1, cell - 1);
      }
      return true;
    });
    parts = parts.filter(q => {
      q.life += dt; if (q.life > q.max) return false;
      q.x += q.vx * dt / 16; q.y += q.vy * dt / 16; q.vx *= .96; q.vy *= .96;
      const a = 1 - q.life / q.max;
      g.fillStyle = q.c ? `rgba(239,194,63,${a})` : `rgba(246,242,234,${a * .9})`;
      const s = q.sz; g.fillRect(Math.round(q.x - s / 2), Math.round(q.y - s / 2), s, s);
      return true;
    });
    if (bursts.length || parts.length) loop(); else { lastT = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); }
  }
  return { burst, scatter, origin };
}
