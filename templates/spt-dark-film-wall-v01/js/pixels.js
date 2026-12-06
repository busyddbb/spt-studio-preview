// 像素出现与悬停散开：一张共用画布，1 倍像素，最多约 400 格，350ms 内结束，空闲时释放
const MAX_CELLS = 400, DUR = 340;
export function createPixels(canvas) {
  // 颜色跟着搭配：--像素色（普通格）、--像素亮（亮格）
  const css = (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;
  const g = canvas.getContext('2d', { alpha: true });
  let raf = 0, bursts = [], parts = [], sized = false, ox = 0, oy = 0;
  // 画布只在有动画时占内存
  function ensure() {
    if (sized) return;
    canvas.width = innerWidth; canvas.height = innerHeight; sized = true;
  }
  function release() { canvas.width = 0; canvas.height = 0; sized = false; }
  release();
  const origin = () => ({ left: ox, top: oy });

  // 先统一读位置，再统一写，避免反复强制排版
  function burstAll(list) {
    const rects = list.map(([el]) => el.getBoundingClientRect());
    const now = performance.now();
    list.forEach(([el, delay], k) => {
      const r = rects[k];
      if (!r.width || !r.height) { el.classList.add('shown'); return; }
      const cell = Math.max(6, Math.ceil(Math.sqrt(r.width * r.height / MAX_CELLS)));
      const cols = Math.ceil(r.width / cell), rows = Math.ceil(r.height / cell);
      const n = cols * rows, cells = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const sweep = ((i % cols) / cols) * .5 + (Math.floor(i / cols) / rows) * .2;
        cells[i * 3] = sweep * .55 + Math.random() * .2;          // 出现
        cells[i * 3 + 1] = cells[i * 3] + .25 + Math.random() * .2; // 消失
        cells[i * 3 + 2] = Math.random() < .12 ? 1 : 0;            // 纯白格
      }
      bursts.push({ x: r.left, y: r.top, cell, cols, cells, start: now + delay, el, shown: false });
      el.classList.remove('shown');
    });
    loop();
  }
  const burst = (el, delay = 0) => burstAll([[el, delay]]);

  function scatter(x, y, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = .8 + Math.random() * 2.2;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 220 + Math.random() * 120, sz: 2 + Math.floor(Math.random() * 3) * 1.5, c: Math.random() < .3 });
    }
    loop();
  }

  function loop() { if (!raf) raf = requestAnimationFrame(draw); }
  let lastT = 0;
  function draw(now) {
    raf = 0; ensure();
    const dt = lastT ? Math.min(50, now - lastT) : 16; lastT = now;
    g.clearRect(0, 0, canvas.width, canvas.height);
    bursts = bursts.filter(b => {
      const p = (now - b.start) / DUR;
      if (p < 0) return true;
      if (!b.shown && p > .35) { b.shown = true; b.el.classList.add('shown'); }
      if (p >= 1) { if (!b.shown) b.el.classList.add('shown'); return false; }
      const { cells, cols, cell } = b, n = cells.length / 3;
      g.fillStyle = css('--像素色', 'rgba(206,206,204,.7)');
      for (let i = 0; i < n; i++) { const t0 = cells[i * 3]; if (p < t0 || p > cells[i * 3 + 1] || cells[i * 3 + 2]) continue; g.fillRect(b.x + (i % cols) * cell, b.y + Math.floor(i / cols) * cell, cell - 1, cell - 1); }
      g.fillStyle = css('--像素亮', 'rgba(255,255,255,.95)');
      for (let i = 0; i < n; i++) { const t0 = cells[i * 3]; if (p < t0 || p > cells[i * 3 + 1] || !cells[i * 3 + 2]) continue; g.fillRect(b.x + (i % cols) * cell, b.y + Math.floor(i / cols) * cell, cell - 1, cell - 1); }
      return true;
    });
    parts = parts.filter(q => {
      q.life += dt; if (q.life > q.max) return false;
      q.x += q.vx * dt / 16; q.y += q.vy * dt / 16; q.vx *= .95; q.vy *= .95;
      g.globalAlpha = 1 - q.life / q.max;
      g.fillStyle = q.c ? css('--像素亮', '#ffffff') : css('--像素色', '#bdbdba');
      g.fillRect(Math.round(q.x - q.sz / 2), Math.round(q.y - q.sz / 2), q.sz, q.sz);
      g.globalAlpha = 1;
      return true;
    });
    if (bursts.length || parts.length) loop(); else { lastT = 0; release(); }
  }
  addEventListener('resize', () => { if (sized) { sized = false; ensure(); } });
  return { burst, burstAll, scatter, origin };
}
