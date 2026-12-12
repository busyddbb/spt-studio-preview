(() => {
  const { all, one, data, label, play, reduced } = SPT;
  const keys = all(".choices button"),
    screen = one(".projection"),
    pause = one(".freeze");
  let pos = 0,
    paused = reduced.matches,
    shown = true,
    v;
  function update() {
    pause.textContent = paused ? "▷" : "Ⅱ";
    pause.setAttribute("aria-label", paused ? "播放预览" : "暂停预览");
    if (!paused && shown && !document.hidden && !one("dialog[open]")) {
      let el = v;
      v.play().catch(() => {
        if (el === v && el.paused && shown && !one("dialog[open]")) {
          paused = true;
          update();
        }
      });
    } else v.pause();
  }
  function show(n) {
    pos = (n + keys.length) % keys.length;
    const btn = keys[pos],
      film = data(btn.dataset.key),
      no = btn.dataset.index;
    keys.forEach((k) => k.setAttribute("aria-current", String(k === btn)));
    const scroll = btn.parentElement;
    if (scroll.scrollWidth > scroll.clientWidth)
      scroll.scrollTo({
        left:
          scroll.scrollLeft +
          btn.getBoundingClientRect().left -
          (innerWidth - btn.offsetWidth) / 2,
        behavior: reduced.matches ? "instant" : "smooth",
      });
    one("h1").textContent = film.title;
    one(".kicker").textContent = film.genre + "　 /　 " + film.duration;
    one(".story").textContent = stories[film.id];
    one(".rail small").textContent = label(pos + 1) + " / 07";
    one("#watch").onclick = () => play(film.id);
    if (v) v.pause();
    v = document.createElement("video");
    v.loop = v.muted = v.playsInline = true;
    v.poster = "media/posters/film-0" + no + ".webp";
    v.src = "media/clips/film-0" + no + (innerWidth < 640 ? "-m" : "") + ".mp4";
    screen.replaceChildren(v);
    SPT.animate(one(".film-detail"));
    update();
  }
  keys.forEach((b, i) => (b.onclick = () => show(i)));
  all(".rail .between button").forEach(
    (b, i) => (b.onclick = () => show(pos + (i ? 1 : -1))),
  );
  pause.onclick = () => {
    paused = !paused;
    update();
  };
  document.addEventListener("keydown", (e) => {
    if (
      !one("dialog[open]") &&
      shown &&
      ["ArrowLeft", "ArrowRight"].includes(e.key)
    )
      show(pos + (e.key === "ArrowLeft" ? -1 : 1));
  });
  show(0);
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    update();
  }).observe(one(".theatre"));
  document.addEventListener("visibilitychange", update);
})();
