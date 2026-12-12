(() => {
  const c = document.querySelector(".sparks"),
    ctx = c.getContext("2d"),
    host = c.parentElement;
  let w,
    h,
    request,
    visible = false,
    last = 0;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const dust = Array.from({ length: 78 }, () => [
    Math.random(),
    Math.random(),
    0.6 + Math.random() * 1.2,
    Math.random() * 5,
  ]);
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (const [x, y, r, o] of dust) {
      const row = (y + 1 - ((t * 0.000022 * r) % 1)) % 1;
      ctx.beginPath();
      ctx.arc(
        x * w + Math.sin(o + t * 0.0007) * 15,
        row * h,
        r * 0.8,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle =
        "rgba(255,207,131," + (0.16 + 0.15 * Math.sin(t * 0.001 + o)) + ")";
      ctx.fill();
    }
  }
  function loop(t) {
    request = 0;
    if (!visible || reduced.matches) return;
    if (t - last > 36) {
      draw(t);
      last = t;
    }
    request = requestAnimationFrame(loop);
  }
  new ResizeObserver(() => {
    w = c.width = host.clientWidth;
    h = c.height = host.clientHeight;
    draw(0);
  }).observe(host);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !request) request = requestAnimationFrame(loop);
  }).observe(host);
})();
