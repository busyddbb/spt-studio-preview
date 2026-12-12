(() => {
  const { one, all, reduced } = SPT,
    clips = all(".mask video"),
    freeze = one(".stopreel"),
    hero = one(".reelwall"),
    ribbon = one(".ribbon>div");
  let paused = reduced.matches,
    visible = true,
    running = false,
    frame = 0,
    last = 0;
  // Follow the featured subject as each preview cuts to a different shot.
  function align(video, anchor, target) {
    const ratio = video.videoWidth / video.videoHeight || 16 / 9;
    const width = video.clientWidth,
      sourceWidth = video.clientHeight * ratio;
    const offset = Math.max(
      0,
      Math.min(
        1,
        (sourceWidth * anchor - width * target) / (sourceWidth - width),
      ),
    );
    const x = sourceWidth > width ? offset : 0.5;
    const placement = (100 * x).toFixed(2) + "% center";
    if (video.style.objectPosition !== placement)
      video.style.objectPosition = placement;
  }
  // Times are local to the short, silent extracts. The discontinuities follow edits.
  function frameFocus() {
    const [s, p, t] = clips,
      sec = s.currentTime;
    const narrow = s.clientWidth < s.clientHeight * 0.64;
    if (sec < 1.77)
      align(s, Math.max(0.459, 0.562 - 0.069 * sec), narrow ? 0.197 : 0.245);
    else if (sec < 2.77) align(s, narrow ? 0.571 : 0.522, narrow ? 0.21 : 0.24);
    else if (sec < 3.97)
      align(s, Math.min(0.465, 0.32 + (sec - 2.75) * 0.145), 0.218);
    else if (sec < 5.46) align(s, 0.34, 0.214);
    else align(s, 0.403, 0.215);
    align(p, 0.2, 0.211);
    const x = t.currentTime;
    if (x < 1.18) align(t, 0.394 - 0.012 * x, 0.462);
    else if (x < 1.91) align(t, 0.435 + (x - 1.18) * 0.074, 0.46);
    else if (x < 3.19) align(t, 0.49 + (x - 1.91) * 0.045, 0.46);
    else if (x < 3.78) align(t, 0.427, 0.486);
    else if (x < 4.64) align(t, 0.497 - (x - 3.78) * 0.077, 0.477);
    else align(t, 0.389, 0.49);
  }
  function tick(time) {
    frame = 0;
    if (!running) return;
    if (time - last > 45) {
      frameFocus();
      last = time;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    freeze.setAttribute("aria-pressed", String(paused));
    freeze.setAttribute("aria-label", paused ? "播放预览" : "暂停预览");
    freeze.querySelector("span").textContent = paused ? "播放" : "暂停";
    running = !paused && visible && !document.hidden && !one("dialog[open]");
    for (const v of clips) {
      if (!running) v.pause();
      else
        v.play().catch(() => {
          if (running && v.paused && v.readyState >= 2) {
            paused = true;
            sync();
          }
        });
    }
    if (running && !frame) frame = requestAnimationFrame(tick);
  }
  function shift(x) {
    ribbon.style.setProperty(
      "--shift",
      Math.min(0, ribbon.parentNode.clientWidth - ribbon.scrollWidth) * x +
        "px",
    );
  }
  const size = new ResizeObserver(() => {
    frameFocus();
    shift(0.35);
  });
  size.observe(hero);
  clips.forEach((v) => v.addEventListener("loadedmetadata", frameFocus));
  hero.onpointermove = (e) => {
    if (e.pointerType === "mouse" && !reduced.matches && !paused)
      shift(e.clientX / innerWidth);
  };
  hero.onpointerleave = () => shift(0.35);
  freeze.onclick = () => {
    paused = !paused;
    sync();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    sync();
  });
  function watchModals() {
    all("dialog").forEach((d) =>
      new MutationObserver(sync).observe(d, {
        attributes: true,
        attributeFilter: ["open"],
      }),
    );
  }
  document.addEventListener("DOMContentLoaded", watchModals);
  sync();
  all(".workpiece").forEach((el) => {
    const v = one("video", el);
    function enter() {
      if (reduced.matches || one("dialog[open]")) return;
      if (!v.src) v.src = v.dataset.preview;
      v.play()
        .then(() => {
          if (!v.paused) el.classList.add("preview");
        })
        .catch(() => {});
    }
    function leave() {
      el.classList.remove("preview");
      v.pause();
    }
    el.onpointerenter = (e) => {
      if (e.pointerType === "mouse") enter();
    };
    el.onpointerleave = leave;
    el.onfocus = () => {
      if (el.matches(":focus-visible")) enter();
    };
    el.onblur = el.onclick = leave;
  });
})();
