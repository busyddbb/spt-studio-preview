(() => {
  const { one, all, still, clip, reduced, label } = SPT;
  const flow = one("#flow"),
    find = (selector) => one(selector, flow);
  const steps = [
    [
      "脚本",
      "创意导演",
      "故事编辑",
      "AI 编剧",
      "从一盏渔火讲起",
      "Kaia 想从海上讲深圳。AI 编剧写了三个开场，粉肠选中从渔船切到港口的那一版。",
    ],
    [
      "分镜",
      "分镜导演",
      "场记",
      "AI 分镜师",
      "同一片海，两段时间",
      "Kaia 画出船头的轮廓，AI 分镜师把远处的吊机放进画面。粉肠标好下一镜的切入点。",
    ],
    [
      "生成",
      "美术指导",
      "选片师",
      "AI 动画师",
      "让第一束光落在船舷",
      "Kaia 给清晨定下金色和青绿。AI 动画师让船随浪起伏，粉肠挑出光向连贯的镜头。",
    ],
    [
      "剪辑",
      "导演",
      "剪辑师",
      "AI 声音助手",
      "用海浪声接上城市的节拍",
      "粉肠把渔船、码头和城市剪在一起。AI 声音助手铺上海浪与汽笛，Kaia 再听一遍转场。",
    ],
    [
      "成片",
      "导演审片",
      "成片交付",
      "AI 质检",
      "从渔火到世界之城",
      "Kaia 审画面，粉肠核对声画同步，AI 助手逐镜检查字幕。",
    ],
  ];
  const tabs = find(".crew-tabs"),
    toggle = find(".crew-toggle"),
    film = find(".crew-film");
  tabs.innerHTML = steps
    .map(
      ([name], index) =>
        `<button aria-label="第${index + 1}步，${name}"><i aria-hidden="true">${label(index + 1)}</i>${name}</button>`,
    )
    .join("");
  const buttons = all("button", tabs);
  find(".crew-sea").innerHTML = window.SPTHarbor;
  // Branches carry the storyboard and soundtrack to the same sequence.
  const route = (side) => {
    const wires = [
      "M0 70H27Q36 70 36 60V35Q36 25 46 25H140",
      "M0 70H140",
      "M0 70H27Q36 70 36 80V105Q36 115 46 115H140",
    ];
    return `<svg class="crew-route ${side}" viewBox="0 0 140 140" preserveAspectRatio="none" aria-hidden="true" fill="none">${wires.map((d, i) => `<path d="${d}"/><path class="signal" d="${d}" pathLength="100" style="animation-delay:${-1.27 * i}s"/>`).join("")}<circle cx="2" cy="70" r="3"/><circle cx="137" cy="25" r="3"/><circle cx="137" cy="115" r="3"/><circle cx="137" cy="70" r="3"/></svg>`;
  };
  find(".crew-set").insertAdjacentHTML(
    "afterbegin",
    route("pencil") + route("slate"),
  );
  const wave = Array.from({ length: 154 }, (_, i) => {
    const amp = (1 + Math.sin(i * 0.21)) * (1 + Math.cos(i * 1.2)) * 4.5 + 1.5;
    return `M${i * 4 + 12} ${22 - amp}v${amp * 2}`;
  }).join("");
  find(".crew-edit").innerHTML =
    `<div>${[1, 2, 3, 4].map((n) => `<img alt="" loading="lazy" src="${still(270, n)}">`).join("")}</div><svg viewBox="0 0 640 44" preserveAspectRatio="none"><path stroke="currentColor" stroke-width="2.25" d="${wave}"/></svg><i></i>`;
  const meter = find(".crew-meter");
  let index = 0,
    progress = 0,
    last = 0,
    raf = 0,
    visible = false,
    paused = reduced.matches;
  function frame(now) {
    raf = 0;
    if (last)
      progress += Math.min(125, now - last) / (index === 4 ? 9500 : 6300);
    last = now;
    if (progress >= 1) {
      choose((index + 1) % steps.length);
      return;
    }
    meter.style.strokeDashoffset = 1 - progress;
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    const run = visible && !paused && !document.hidden && !one("dialog[open]");
    flow.classList.toggle("is-paused", !run);
    find(".crew-toggle span").textContent = paused ? "继续" : "暂停";
    toggle.setAttribute("aria-label", paused ? "继续播放工作流" : "暂停工作流");
    find(".crew-toggle path").setAttribute(
      "d",
      paused ? "M18 15 29 22 18 29Z" : "M17 16h3.5v12H17zm6.5 0H27v12h-3.5z",
    );
    if (raf) cancelAnimationFrame(raf);
    last = raf = 0;
    if (run) raf = requestAnimationFrame(frame);
    if (index === 4 && run) {
      if (!film.src) film.src = clip(1);
      film.play().catch(() => {});
    } else film.pause();
  }
  function choose(i) {
    index = i;
    const [, director, editor, job, title, description] = steps[i];
    flow.dataset.scene = String(i);
    find(".director figcaption span").textContent = director;
    find(".editor figcaption span").textContent = editor;
    find(".crew-plate span").textContent = job;
    find(".crew-plate b").textContent = label(i + 1) + " / 05";
    find(".crew-text h3").textContent = title;
    find(".crew-text p").textContent = description;
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    if (i === 4 && film.readyState) film.currentTime = 0;
    progress = 0;
    meter.style.strokeDashoffset = "1";
    if (!reduced.matches && visible)
      find(".crew-text div").animate(
        [
          { opacity: 0.25, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 430, easing: "cubic-bezier(.2,.7,.25,1)" },
      );
    sync();
  }
  buttons.forEach((b, i) => {
    b.onclick = () => choose(i);
  });
  toggle.onclick = () => {
    paused = !paused;
    sync();
  };
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.18 },
  ).observe(find(".crew-set"));
  window.addEventListener("DOMContentLoaded", () =>
    all("dialog").forEach((d) =>
      new MutationObserver(sync).observe(d, {
        attributes: true,
        attributeFilter: ["open"],
      }),
    ),
  );
  choose(0);
})();
