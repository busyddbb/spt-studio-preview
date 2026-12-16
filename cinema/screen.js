const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const films = [
  [270, "从渔火到世界之城", "深圳城市形象片", "01:54"],
  [269, "巧娘 · 上集", "国风动画", "02:12"],
  [272, "致敬经典名场面", "创意广告", "00:30"],
  [282, "新中式女装", "时尚广告", "00:28"],
  [267, "母女的淋浴时光", "卫浴广告", "00:57"],
  [343, "巧娘 · 下集", "国风动画", "01:48"],
  [271, "管道里的古装喜剧", "剧情广告", "01:11"],
  [268, "安全卫士", "品牌动画", "00:21"],
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let selected = 0,
  paused = reduced,
  shown = true,
  clip,
  progress = 0;
const cinema = $("#cinema"),
  player = $("#cinema video"),
  brief = $("#brief"),
  dock = $("#reel");
function preview() {
  if (!clip) return;
  if (
    !paused &&
    shown &&
    !document.hidden &&
    !document.querySelector("dialog[open]")
  )
    clip.play().catch(() => {});
  else clip.pause();
  $("#motion").textContent = paused ? "▶" : "Ⅱ";
  $("#motion").setAttribute(
    "aria-label",
    paused ? "播放背景影片" : "暂停背景影片",
  );
}
function select(i, open = true) {
  if (open && progress < 0.98) expand();
  selected = (i + films.length) % films.length;
  const [id, name, cat, time] = films[selected];
  const last = clip;
  clip = document.createElement("video");
  clip.className = "bg";
  clip.dataset.id = id;
  clip.muted = true;
  clip.loop = true;
  clip.playsInline = true;
  clip.poster = "media/" + id + ".jpg";
  clip.style.objectPosition =
    (id === 270 ? (mobile() ? 28 : 41) : id === 269 ? 55 : 50) + "% center";
  clip.src = "media/" + id + "-loop.mp4";
  $("#still").append(clip);
  if (last) {
    last.pause();
    setTimeout(() => last.remove(), reduced ? 0 : 1220);
  }
  preview();
  $("#name").textContent = name;
  $("#index").textContent = "0" + (selected + 1) + " / 08";
  $("#genre").textContent = cat;
  $("#play small").textContent = time;
  if (!reduced)
    $("#name").animate(
      [
        { transform: "translateY(20px)", opacity: 0 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 620, easing: "cubic-bezier(.15,.7,.2,1)" },
    );
  const b = all("#reel button")[selected];
  all("#reel button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  dock.scrollTo({
    left:
      b.offsetLeft - dock.offsetLeft + b.offsetWidth / 2 - dock.offsetWidth / 2,
    behavior: reduced ? "instant" : "smooth",
  });
}
films.forEach(([id, title], i) => {
  let b = document.createElement("button");
  b.innerHTML = '<img alt="" src="media/' + id + '.jpg">';
  b.title = title;
  b.setAttribute("aria-label", title);
  b.onclick = () => select(i);
  dock.append(b);
});
$("#prev").onclick = () => select(selected - 1);
$("#next").onclick = () => select(selected + 1);
$("#motion").onclick = () => {
  paused = !paused;
  preview();
};
$("#play").onclick = () => {
  player.src = "../film-library/films/" + films[selected][0] + ".mp4";
  cinema.showModal();
  preview();
  player.play().catch(() => {});
};
cinema.onclose = () => {
  player.pause();
  player.removeAttribute("src");
  player.load();
  preview();
};
all(".close").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
document.addEventListener("visibilitychange", preview);
new IntersectionObserver(([e]) => {
  shown = e.isIntersecting;
  preview();
}).observe($(".frame"));
addEventListener("keydown", (e) => {
  if (!shown || $("dialog[open]")) return;
  if (e.key === "ArrowLeft") select(selected - 1);
  if (e.key === "ArrowRight") select(selected + 1);
});
let start;
$(".frame").addEventListener("touchstart", (e) => (start = e.touches[0]), {
  passive: true,
});
$(".frame").addEventListener(
  "touchend",
  (e) => {
    if (!start) return;
    let dx = e.changedTouches[0].clientX - start.clientX,
      dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy))
      select(selected - Math.sign(dx));
    start = null;
  },
  { passive: true },
);
function mobile() {
  return innerWidth <= 760;
}
function limit(x) {
  return Math.min(1, Math.max(x, 0));
}
function scrollScene() {
  const range = $(".track").offsetHeight - $(".screen").offsetHeight;
  progress = limit(scrollY / range);
  const a = progress * progress * (3 - 2 * progress),
    v = 1 - a,
    f = (n) => (n * v).toFixed(5);
  const path = mobile()
    ? "M0 " +
      f(0.57) +
      " C.23 " +
      f(0.57) +
      " .55 " +
      f(0.29) +
      " 1 " +
      f(0.29) +
      " V1 H0Z"
    : "M" +
      f(0.6) +
      " 0 H1 V1 H" +
      f(0.31) +
      " C" +
      f(0.31) +
      " .64 " +
      f(0.6) +
      " .40 " +
      f(0.6) +
      " 0Z";
  $("#shape").setAttribute("d", path);
  $(".frame").classList.toggle("wide", a > (mobile() ? 0.89 : 0.81));
  $("nav").style.color = a > (mobile() ? 0.88 : 0.59) ? "white" : "";
  $("header .contact").style.color = !mobile() || a > 0.82 ? "white" : "";

  all(".paper").forEach((p) => {
    p.style.opacity = limit(1 - 2 * a);
    p.style.transform = "translateY(" + -12 * a + "%)";
  });
  $(".expand").style.cssText =
    "opacity:" +
    limit(1 - 3 * a) +
    ";transform:scale(" +
    (1 - a) +
    ");visibility:" +
    (a > 0.33 ? "hidden" : "visible");
  if (!mobile()) $(".info").style.left = 54 - 50 * a * a + "%";
  else $(".info").style.left = "";
  const media = $("#still");
  media.style.top = (mobile() ? 28 * v : 0) + "%";
  media.style.left = (mobile() ? 0 : 30 * v) + "%";
  media.style.transform = "scale(" + (1 + 0.02 * v) + ")";
  all(".bg").forEach((el) => {
    let bias =
      el.dataset.id === "270"
        ? mobile()
          ? 28
          : 41
        : el.dataset.id === "269"
          ? 55
          : 50;
    el.style.objectPosition = bias + "% center";
  });
  $(".about").style.opacity = limit(1 - 5 * a);
}
function resize() {
  const h = $("h1");
  document.documentElement.style.setProperty("--fit", "1");
  let fit = mobile()
    ? Math.min(1, (innerWidth * 0.88) / h.offsetWidth)
    : Math.min(1.28, (innerWidth * 0.922) / h.offsetWidth);
  document.documentElement.style.setProperty("--fit", fit);
  scrollScene();
  flow();
}
function expand() {
  window.scrollTo({
    top: $(".track").offsetHeight - $(".screen").offsetHeight,
    behavior: reduced ? "instant" : "smooth",
  });
}
all(".works").forEach((b) => (b.onclick = expand));
addEventListener("scroll", scrollScene, { passive: true });
addEventListener("resize", resize);
const services = [
  [
    "AI 电影",
    "AI FILM",
    "品牌广告、城市形象片与动画短片。从分镜、角色到光影，统一每个镜头的风格。",
  ],
  ["剪辑", "EDITING", "整理实拍与生成素材，完成剪辑、配乐、字幕和多画幅输出。"],
  [
    "网站设计",
    "WEB DESIGN",
    "为品牌官网、专题页和互动作品集设计版面与动效，适配手机和电脑。",
  ],
  [
    "Agent 工作流",
    "AUTOMATION",
    "把素材整理、生成和审核串成流程，让团队在关键环节做选择。",
  ],
  [
    "定制工具",
    "CUSTOM TOOLS",
    "围绕团队日常使用习惯，开发素材管理、批处理和内容整理工具。",
  ],
];
services.forEach(([name, en, desc], i) => {
  $(".services").insertAdjacentHTML(
    "beforeend",
    '<details name="service"><summary>' +
      name +
      "<small>" +
      en +
      "</small></summary><p>" +
      desc +
      '</p><button class="contact" data-topic="' +
      i +
      '">咨询这个项目 ↗</button></details>',
  );
  $("select").add(new Option(name, name));
});
all(".contact").forEach(
  (b) =>
    (b.onclick = () => {
      if (b.dataset.topic) $("select").selectedIndex = +b.dataset.topic;
      brief.showModal();
      preview();
    }),
);
brief.onclose = preview;
$("#copy").onclick = async () => {
  let t = $("textarea"),
    p = $("#brief p");
  if (!t.value.trim()) {
    p.textContent = "请先写下项目需求。";
    t.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(
      $("select").value + "\n" + t.value.trim(),
    );
    p.textContent = "已复制。到 SPT 企业主页选择 Message 粘贴发送。";
  } catch {
    t.select();
    p.textContent = "请手动复制选中的文字，再到企业主页发送。";
  }
};
let stage = 0,
  auto = !reduced,
  inView = false;
const labels = ["分镜", "画面", "声音", "字幕", "合成", "成片"],
  notes = [
    "把创意拆成镜头，标注景别、时长与对白。",
    "依照分镜生成画面，逐镜核对角色和光线。",
    "按镜头节奏安排配音、音效与音乐。",
    "核对台词、专有名词和阅读时长。",
    "将三路素材合入时间线，调整节奏与声画同步。",
    "复看成片，检查画幅、音量和字幕。",
  ];
labels.forEach((l, i) => {
  let b = document.createElement("button");
  b.textContent = l;
  b.onclick = () => {
    auto = false;
    stage = i;
    flow();
  };
  $(".pipeline").append(b);
});
function flow() {
  let svg = $(".pipeline svg"),
    pts = [
      [9, 50],
      [37, 15],
      [37, 50],
      [37, 85],
      [65, 50],
      [91, 50],
    ];
  svg.innerHTML = "";
  all(".pipeline button").forEach((b, i) => {
    let [x, y] = pts[i];
    b.style.left = (mobile() ? y : x) + "%";
    b.style.top = (mobile() ? x : y) + "%";
    b.classList.toggle("active", i === stage);
    b.setAttribute("aria-pressed", i === stage);
  });
  for (let [a, b] of [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 4],
    [2, 4],
    [3, 4],
    [4, 5],
  ]) {
    let [x, y] = pts[a],
      [u, v] = pts[b],
      m = (x + u) / 2,
      pt = (x, y) => (mobile() ? [y * 10, x * 3.2] : [x * 10, y * 3.2]),
      d = "M" + pt(x, y) + " C" + pt(m, y) + " " + pt(m, v) + " " + pt(u, v);
    let hot = a === stage || b === stage;
    svg.insertAdjacentHTML(
      "beforeend",
      '<path d="' +
        d +
        '" stroke="' +
        (hot ? "#ff7548" : "#756e63") +
        '"/>' +
        (hot && auto
          ? '<circle r="5" fill="#ffb092" stroke="none"><animateMotion dur="1.7s" repeatCount="indefinite" path="' +
            d +
            '"/></circle>'
          : ""),
    );
  }
  $(".step p").textContent = notes[stage];
  $("#run").textContent = auto ? "Ⅱ" : "▶";
  $("#run").setAttribute("aria-label", auto ? "暂停流程演示" : "继续流程演示");
}
$("#run").onclick = () => {
  auto = !auto;
  flow();
};
new IntersectionObserver(([e]) => (inView = e.isIntersecting)).observe(
  $(".pipeline"),
);
setInterval(() => {
  if (auto && inView && !document.hidden) {
    stage = (stage + 1) % 6;
    flow();
  }
}, 3400);
select(0, false);
resize();
document.fonts.ready.then(resize);
