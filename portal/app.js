"use strict";
const directions = [
  {
    title: "品牌视觉设计",
    category: "VISUAL EXPRESSION",
    group: "visual",
    image: "hero-c.webp",
    label: "商业视觉",
    text: "从品牌信息出发，探索画面的风格与表达。",
    description: "根据品牌定位和投放场景，确定构图、色彩和光线。",
  },
  {
    title: "角色与场景创作",
    category: "AI CREATIVE",
    group: "ai",
    image: "runway-c.webp",
    label: "AI 创意",
    text: "让角色、场景与创意，拥有更多组合方式。",
    description: "用 AI 为 Kaia 和粉肠猫尝试不同造型和场景。",
    dark: true,
  },
  {
    title: "短片制作",
    category: "STORY & CONTENT",
    group: "visual",
    image: "float-c.webp",
    label: "内容制作",
    text: "用节奏与叙事，把一个个画面连接起来。",
    description: "从脚本到剪辑，用镜头和声音讲述品牌故事。",
  },
  {
    title: "团队协作流程",
    category: "CONNECTED WORKFLOW",
    group: "workflow",
    image: "sphere-pc.webp",
    label: "AI 工作流",
    text: "连接需求、方法与工具，形成可复用的流程。",
    description: "将团队常用的分镜、审片和交付步骤整理成可复用的流程。",
  },
];
const grid = document.querySelector("#direction-grid");
directions.forEach((item, i) => {
  const button = document.createElement("button");
  button.className = "direction-card reveal";
  button.dataset.group = item.group;
  button.setAttribute("aria-label", "查看" + item.title);
  button.innerHTML = `<div class="direction-art ${item.dark ? "dark-art" : ""}"><img src="./assets/photo-${[23, 26, 70, 91][i]}-view.jpg" alt="${item.label}方向示意" loading="lazy"><span class="direction-label">${item.label}</span></div><div class="direction-body"><h3>${item.title}</h3><div class="direction-bottom"><span></span><span aria-hidden="true">＋</span></div></div>`;
  button.addEventListener("click", () =>
    showDialog(
      {
        title: item.title,
        kicker: item.label,
        description: item.description,
        image: item.image,
      },
      button,
    ),
  );
  grid.append(button);
});
document.querySelectorAll("#directions [data-filter]").forEach((button) =>
  button.addEventListener("click", () => {
    document.querySelectorAll("#directions [data-filter]").forEach((b) => {
      b.classList.toggle("active", b === button);
      b.setAttribute("aria-pressed", String(b === button));
    });
    let count = 0;
    document.querySelectorAll(".direction-card").forEach((card) => {
      card.hidden =
        button.dataset.filter !== "all" &&
        card.dataset.group !== button.dataset.filter;
      if (!card.hidden) {
        count++;
        card.classList.add("in");
      }
    });
    document.querySelector("#direction-count").textContent =
      count + " 个创作方向";
  }),
);
const detail = document.querySelector("#detail");
let opener;
function showDialog(content, button) {
  opener = button;
  document.querySelector("#detail-title").textContent = content.title;
  document.querySelector("#detail-kicker").textContent = content.kicker;
  document.querySelector("#detail-description").textContent =
    content.description;
  const image = document.querySelector("#detail-image");
  image.hidden = !content.image;
  if (content.image) {
    image.src = "./img/" + content.image;
    image.alt = content.title + "品牌角色示意";
  } else image.removeAttribute("src");
  document.querySelector("#detail-email").hidden = !content.contact;
  detail.showModal();
  document.body.classList.add("modal-open");
}
document
  .querySelector("#close-dialog")
  .addEventListener("click", () => detail.close());
detail.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  opener?.focus({ preventScroll: true });
});
detail.addEventListener("click", (e) => {
  if (e.target === detail) {
    const r = detail.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      detail.close();
  }
});
document.querySelectorAll("[data-contact]").forEach((button) =>
  button.addEventListener("click", () =>
    showDialog(
      {
        title: "聊聊项目",
        kicker: "SPT STUDIO",
        contact: true,
        description: "请在邮件里写上项目目标、交付内容和时间。",
      },
      button,
    ),
  ),
);
const tools = {
  canvas: {
    title: "SPT Canvas · 创作流程方向",
    kicker: "概念预览",
    image: "sphere-pc.webp",
    description: "将脚本拆成分镜，为每个镜头关联素材和制作进度。",
  },
  publish: {
    title: "SPT Publish · 内容运营方向",
    kicker: "概念预览",
    image: "runway-c.webp",
    description: "把素材放进发布日历，按平台安排内容。",
  },
};
document
  .querySelectorAll("[data-tool]")
  .forEach((button) =>
    button.addEventListener("click", () =>
      showDialog(tools[button.dataset.tool], button),
    ),
  );
const menu = document.querySelector("#menu"),
  nav = document.querySelector("#nav");
function closeMenu() {
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
  menu.setAttribute("aria-label", "打开导航");
}
menu.addEventListener("click", () => {
  const on = menu.getAttribute("aria-expanded") !== "true";
  menu.setAttribute("aria-expanded", String(on));
  menu.setAttribute("aria-label", on ? "关闭导航" : "打开导航");
  nav.classList.toggle("open", on);
});
nav
  .querySelectorAll("a")
  .forEach((a) => a.addEventListener("click", closeMenu));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});
window.matchMedia("(max-width:760px)").addEventListener("change", closeMenu);
const steps = [
  "编导定下主题，AI 起草脚本。",
  "导演选定景别，AI 预演每个镜头。",
  "视觉、配音和字幕团队同步制作。",
  "剪辑师对齐声画，调整节奏。",
  "团队审片，按发布平台导出成片。",
];
const tabs = [...document.querySelectorAll("[data-step]")],
  flowPanel = document.querySelector("#flow-panel");
function setStep(index, focus = false) {
  tabs.forEach((button, i) => {
    button.setAttribute("aria-selected", String(i === index));
    button.tabIndex = i === index ? 0 : -1;
  });
  const step = steps[index];
  flowPanel.textContent = step;
  document.querySelector(".studio").dataset.stage = index;
  flowPanel.setAttribute("aria-labelledby", "tab-" + index);

  if (focus) tabs[index].focus();
}
tabs.forEach((button, index) => {
  button.addEventListener("click", () => setStep(index));
  button.addEventListener("keydown", (e) => {
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? 4
          : (index +
              (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1) +
              5) %
            5;
    setStep(next, true);
  });
});
setStep(0);
const reduce = window.matchMedia("(prefers-reduced-motion:reduce)"),
  motion = document.querySelector("#motion");
let paused = reduce.matches;
function applyMotion() {
  document.body.classList.toggle("motion-paused", paused);
  motion.setAttribute("aria-pressed", String(paused));
  motion.textContent = paused ? "▶" : "Ⅱ";
  motion.setAttribute("aria-label", paused ? "播放动效" : "暂停动效");
}
motion.addEventListener("click", () => {
  paused = !paused;
  applyMotion();
});
reduce.addEventListener("change", () => {
  paused = reduce.matches;
  applyMotion();
});
applyMotion();
if ("IntersectionObserver" in window && !reduce.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.07 },
  );
  document.querySelectorAll(".reveal").forEach((e) => observer.observe(e));
  document.body.classList.add("enhanced");
}
