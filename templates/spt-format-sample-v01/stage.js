(() => {
  const { one, all, data, path, poster, play, reduced } = SPT,
    v = one(".scope video"),
    c = one(".scope canvas"),
    ctx = c.getContext("2d"),
    sampler = document.createElement("canvas"),
    scratch = sampler.getContext("2d", { willReadFrequently: true }),
    keys = all(".bank button"),
    tools = all(".tools button");
  let visible = true,
    ascii = true,
    paused = reduced.matches,
    raf,
    last = 0,
    pos = 0;
  const alphabet = " .:;~+i!*=sxuk#%@";
  function resize() {
    const w = c.clientWidth,
      h = c.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(2, devicePixelRatio);
    c.width = w * scale;
    c.height = h * scale;
    sampler.width = Math.floor(w / (w < 500 ? 4.25 : 5.95));
    sampler.height = Math.floor(h / (w < 500 ? 6.8 : 9.4));
    render();
  }
  function render() {
    if (!v.videoWidth || v.readyState < 2 || !ascii || !c.width) return;
    const w = sampler.width,
      h = sampler.height,
      W = c.width,
      H = c.height,
      zoom = Math.max(W / v.videoWidth, H / v.videoHeight),
      sx = W / zoom,
      sy = H / zoom;
    scratch.drawImage(
      v,
      (v.videoWidth - sx) / 2,
      (v.videoHeight - sy) / 2,
      sx,
      sy,
      0,
      0,
      w,
      h,
    );
    const rgba = scratch.getImageData(0, 0, w, h).data;
    ctx.clearRect(0, 0, W, H);
    const boundary = (0.52 + 0.27 * Math.sin(v.currentTime * 0.53)) * W;
    const g = ctx.createLinearGradient(
      boundary - W * 0.17,
      0,
      boundary + W * 0.17,
      0,
    );
    g.addColorStop(0, "rgba(1,18,15,.92)");
    g.addColorStop(1, "rgba(1,18,15,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.font = "600 " + Math.round((1.03 * H) / h) + "px monospace";
    ctx.textBaseline = "top";
    const sweep = ((v.currentTime * 0.21) % 1.32) - 0.16;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const fade = Math.min(
          1,
          Math.max(0, (boundary + W * 0.15 - (x * W) / w) / (0.28 * W)),
        );
        if (!fade) break;
        ctx.globalAlpha = fade;
        const i = (y * w + x) * 4,
          light = Math.pow(
            (0.25 * rgba[i] + 0.66 * rgba[i + 1] + 0.09 * rgba[i + 2]) / 255,
            0.77,
          );
        const spark = Math.max(
          0,
          1 - 15 * Math.abs(x / w - sweep + (0.07 * y) / h),
        );
        ctx.fillStyle =
          spark > 0.45
            ? "#e3ffe7"
            : light > 0.75
              ? "#afffdb"
              : light > 0.48
                ? "#50efad"
                : light > 0.23
                  ? "#32b790"
                  : "#21876e";
        ctx.fillText(
          alphabet[
            Math.min(
              alphabet.length - 1,
              Math.floor((light + spark * 0.24) * alphabet.length),
            )
          ],
          (x * W) / w,
          (y * H) / h,
        );
      }
    ctx.globalAlpha = 1;
    one(".stamp").textContent =
      "SPT " +
      String(pos + 1).padStart(2, "0") +
      "  /  " +
      v.currentTime.toFixed(2) +
      "s";
  }
  function tick(t) {
    raf = 0;
    if (!visible || v.paused || !ascii || document.hidden) return;
    if (t - last > 62) {
      render();
      last = t;
    }
    raf = requestAnimationFrame(tick);
  }
  function update() {
    tools[2].textContent = paused ? "▷" : "Ⅱ";
    tools[2].setAttribute("aria-label", paused ? "播放" : "暂停");
    const run = visible && !paused && !document.hidden && !one("dialog[open]");
    if (run) v.play().catch(() => {});
    else v.pause();
    if (!raf && run && ascii) raf = requestAnimationFrame(tick);
  }
  v.onplaying = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  v.onloadeddata = render;
  v.onseeked = render;
  function choose(i) {
    pos = i;
    const f = data(keys[i].dataset.id);
    keys.forEach((k, n) => k.setAttribute("aria-current", String(n === i)));
    v.poster = poster(f.id);
    v.src = path(f.id);
    v.preload = "auto";
    one(".cap h2").textContent = f.title;
    one(".cap p").textContent = f.genre + "　 /　 " + f.duration;
    one("#watch").onclick = () => play(f.id);
    v.onloadedmetadata = () => {
      v.currentTime = Math.min(v.duration * 0.24, 8);
    };
    update();
  }
  tools[0].onclick = tools[1].onclick = (e) => {
    ascii = e.target === tools[0];
    tools[0].setAttribute("aria-pressed", ascii);
    tools[1].setAttribute("aria-pressed", !ascii);
    one(".scope").classList.toggle("ascii", ascii);
    one(".stamp").hidden = !ascii;
    resize();
    update();
  };
  tools[2].onclick = () => {
    paused = !paused;
    update();
  };
  keys.forEach((k, i) => (k.onclick = () => choose(i)));
  one(".scope").classList.add("ascii");
  new ResizeObserver(resize).observe(c);
  choose(3);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    update();
  }).observe(one(".scope"));
  document.addEventListener("visibilitychange", update);
})();
