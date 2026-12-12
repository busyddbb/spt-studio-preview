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
  const flow = one("#flow");
  if (flow) {
    const stages = [
      [
        "脚本",
        "先听见海，再看见城。",
        "从海面的一点渔火开场。镜头靠近渔船，再从船舷切向今天的集装箱码头。",
        "SCRIPT",
      ],
      [
        "分镜",
        "用三个景别串起时间。",
        "远景交代海湾，近景落在渔民手上，最后拉开视野，让港口的规模进入画面。",
        "STORYBOARD",
      ],
      [
        "生成",
        "让光线穿过不同年代。",
        "以海面反光和清晨的暖色为线索，控制镜头运动，挑出能接在一起的画面。",
        "GENERATION",
      ],
      [
        "剪辑",
        "把两次起吊剪在一起。",
        "渔网升起，切到港口的起重机。让相似的动作衔接两个年代，再把节奏交给音乐。",
        "EDITING",
      ],
      [
        "成片",
        "从渔火到世界之城",
        "深圳城市形象片 · 01:54。查看完整作品，感受从渔村到现代港口的镜头变化。",
        "MASTER",
      ],
    ];
    flow.innerHTML =
      '<div class="flowhead"><div><p class="kicker">SPT STUDIO　/　AI PIPELINE</p><h2 class="section-title">AI 影像工作流</h2></div><button class="run"></button></div><div class="line"><span class="beam"></span>' +
      stages
        .map(
          (s, i) => "<button><i>" + label(i + 1) + "</i>" + s[0] + "</button>",
        )
        .join("") +
      '</div><div class="cut"><div class="monitor"></div><article><p class="kicker"></p><h3></h3><p></p></article></div><div class="meter" aria-hidden="true"><i><b></b></i></div><div class="flow-foot"><span>流程示意 · 《从渔火到世界之城》</span><button data-film="270">播放正片　↗</button></div>';
    const steps = all(".line button", flow),
      run = one(".run", flow),
      screen = one(".monitor", flow),
      meter = one(".meter b", flow);
    let index = 0,
      auto = !reduced.matches,
      visible = false,
      progress = 0,
      last = 0,
      frame = 0;
    function show(i) {
      index = i;
      progress = 0;
      meter.style.transform = "scaleX(0)";
      const s = stages[i],
        img = (n) => '<img src="' + still(270, n) + '" alt="">';
      steps.forEach((b, n) => b.setAttribute("aria-current", String(i === n)));
      flow.style.setProperty("--progress", String(i / 4));
      one("article .kicker", flow).textContent = label(i + 1) + "　/　" + s[3];
      one("article h3", flow).textContent = s[1];
      one("article p:last-child", flow).textContent = s[2];
      const motion =
        '<video muted loop playsinline poster="' +
        still(270, 1) +
        '" src="' +
        clip(1) +
        '"></video>';
      screen.innerHTML = [
        img(1) + '<div class="script">天亮前，渔船从湾口出发。</div>',
        '<div class="frames">' + img(1) + img(2) + img(3) + "</div>",
        motion,
        motion +
          '<div class="timebar">' +
          Array.from(
            { length: 60 },
            (_, k) =>
              '<i style="height:' +
              (12 + Math.abs(Math.sin(k * 13) * Math.cos(k * 0.2)) * 87) +
              '%"></i>',
          ).join("") +
          "</div>",
        img(4) + '<button class="script" data-film="270">▶　播放正片</button>',
      ][i];
      animate(screen);
      animate(one("article", flow));
      sync();
    }
    function tick(t) {
      frame = 0;
      if (!visible || !auto || document.hidden || one("dialog[open]")) return;
      progress += Math.min(t - last, 90) / 6000;
      last = t;
      if (progress >= 1) {
        show((index + 1) % 5);
        return;
      }
      meter.style.transform = "scaleX(" + progress + ")";
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      run.textContent = auto ? "Ⅱ　暂停" : "▷　演示";
      run.setAttribute("aria-pressed", String(auto));
      const active =
          visible && auto && !document.hidden && !one("dialog[open]"),
        v = one("video", flow);
      if (v) {
        if (
          active ||
          (!auto &&
            visible &&
            !reduced.matches &&
            !one("dialog[open]") &&
            v.currentTime === 0)
        )
          v.play().catch(() => {});
        else v.pause();
      }
      if (active && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    run.onclick = () => {
      auto = !auto;
      sync();
    };
    steps.forEach(
      (b, i) =>
        (b.onclick = () => {
          auto = false;
          show(i);
        }),
    );
    new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        sync();
      },
      { threshold: 0.14 },
    ).observe(flow);
    document.addEventListener("visibilitychange", sync);
    reel.addEventListener("close", sync);
    document.addEventListener("briefclosed", sync);
    show(0);
  }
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
