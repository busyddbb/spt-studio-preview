const SPT = (() => {
  const root = document.body.dataset.root || "",
    page = Number(document.body.dataset.page),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const films = window.SPT_FILMS.filter(
    (f) => !([5, 6].includes(page) && f.id === 268),
  );
  const one = (s, p = document) => p.querySelector(s),
    all = (s, p = document) => [...p.querySelectorAll(s)];
  const data = (id) => window.SPT_FILMS.find((f) => f.id === Number(id)),
    path = (id) => root + "film-library/films/" + id + ".mp4";
  const poster = (id) => root + "film-library/covers/" + id + ".webp";
  const still = (id, n = 1) =>
    root +
    "templates/spt-dark-film-wall-v01/media/stills/" +
    id +
    "-" +
    n +
    ".webp";
  const clip = (n) =>
    root + "templates/spt-dark-film-wall-v01/media/preview/film-0" + n + ".mp4";
  const label = (i) => String(i).padStart(2, "0");
  function animate(el) {
    if (!reduced.matches)
      el.animate(
        [
          { opacity: 0.25, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 540, easing: "cubic-bezier(.18,.76,.21,1)" },
      );
  }
  function dialog(cls, html) {
    const box = document.createElement("dialog");
    box.className = cls;
    box.setAttribute("aria-labelledby", cls + "-title");
    box.innerHTML =
      '<div class="between"><h2 id="' +
      cls +
      '-title"></h2><button class="quit" aria-label="关闭">×</button></div>' +
      html;
    one(".quit", box).onclick = () => box.close();
    box.onclick = (e) => {
      if (e.target === box) {
        const b = box.getBoundingClientRect();
        if (
          e.clientX < b.left ||
          e.clientX > b.right ||
          e.clientY < b.top ||
          e.clientY > b.bottom
        )
          box.close();
      }
    };
    document.body.append(box);
    return box;
  }
  const reel = dialog(
    "watch",
    '<video controls playsinline preload="none"></video><div class="between details"><span role="status"></span><button>下一部　→</button></div>',
  );
  const video = one("video", reel);
  let curr,
    paused = [];
  function play(id) {
    const f = data(id);
    if (!f) return;
    curr = f.id;
    if (!reel.open) {
      paused = all("video").filter((v) => !v.paused);
      paused.forEach((v) => v.pause());
      reel.showModal();
    }
    one("h2", reel).textContent = f.title;
    one("[role=status]", reel).textContent = f.genre + "　 /　 " + f.duration;
    video.poster = poster(curr);
    video.src = path(curr);
    video.play().catch(() => {});
  }
  video.onerror = () => {
    if (reel.open)
      one("[role=status]", reel).textContent = "暂时无法播放，请稍后再试。";
  };
  one(".details button", reel).onclick = () =>
    play(films[(films.findIndex((f) => f.id === curr) + 1) % films.length].id);
  reel.onclose = () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
    paused.forEach((v) => {
      if (v.isConnected) v.play().catch(() => {});
    });
  };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-film]");
    if (t) play(t.dataset.film);
  });
  return {
    one,
    all,
    films,
    data,
    path,
    clip,
    poster,
    still,
    play,
    animate,
    label,
    reduced,
  };
})();
