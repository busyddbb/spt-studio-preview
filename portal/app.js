"use strict";
const directions = [
  {
    title: "让品牌，有自己的画面",
    category: "VISUAL EXPRESSION",
    group: "visual",
    image: "hero-c.webp",
    label: "商业视觉",
    text: "从品牌信息出发，探索画面的风格与表达。",
    description:
      "围绕品牌定位、传播场景与内容目标，组织视觉表达。图中为 SPT 角色创意示意。",
  },
  {
    title: "把想象，带到画面里",
    category: "AI CREATIVE",
    group: "ai",
    image: "runway-c.webp",
    label: "AI 创意",
    text: "让角色、场景与创意，拥有更多组合方式。",
    description:
      "结合AI创作方式探索人物、场景与视觉语言。角色视觉保留品牌原色，供创意方向参考。",
    dark: true,
  },
  {
    title: "从灵感，走向完整叙事",
    category: "STORY & CONTENT",
    group: "visual",
    image: "float-c.webp",
    label: "内容制作",
    text: "用节奏与叙事，把一个个画面连接起来。",
    description:
      "从传播目标出发，梳理脚本、镜头、素材与剪辑，让内容形成完整表达。此处是视觉方向示意，尚未接入视频文件。",
  },
  {
    title: "让创作，有自己的节奏",
    category: "CONNECTED WORKFLOW",
    group: "workflow",
    image: "sphere-pc.webp",
    label: "AI 工作流",
    text: "连接需求、方法与工具，形成可复用的流程。",
    description:
      "从一个真实工作任务开始，明确输入、步骤、工具和交付方式，逐步形成适合团队的工作流。具体搭建范围与功能需结合项目确认。",
  },
];
const grid = document.querySelector("#direction-grid");
directions.forEach((item, i) => {
  const button = document.createElement("button");
  button.className = "direction-card reveal";
  button.dataset.group = item.group;
  button.setAttribute("aria-label", "查看" + item.title);
  button.innerHTML = `<div class="direction-art ${item.dark ? "dark-art" : ""}"><img src="./assets/photo-${[23, 26, 70, 91][i]}-view.jpg" alt="${item.label}方向示意" loading="lazy"><span class="direction-label">${item.label}</span></div><div class="direction-body"><div class="direction-category">${item.category}</div><h3>${item.title}</h3><p>${item.text}</p><div class="direction-bottom"><span>方向示意 · SPT STUDIO</span><span aria-hidden="true">＋</span></div></div>`;
  button.addEventListener("click", () =>
    showDialog(
      {
        title: item.title,
        kicker: item.category,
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
document
  .querySelectorAll("[data-contact]")
  .forEach((button) =>
    button.addEventListener("click", () =>
      showDialog(
        {
          title: "聊聊你的下一次创作",
          kicker: "LET’S CREATE TOGETHER",
          contact: true,
          description:
            "可以通过邮箱624392027@qq.com联系。请整理项目目标、使用场景、期望交付和时间安排，一起讨论适合的创作方式。点击邮箱将打开本机邮件客户端。",
        },
        button,
      ),
    ),
  );
const tools = {
  canvas: {
    title: "SPT Canvas · 创作流程方向",
    kicker: "CREATIVE WORKFLOW",
    image: "sphere-pc.webp",
    description:
      "围绕脚本、分镜、素材与制作流程组织协作。目前为概念展示，实际功能和开放时间待确认。",
  },
  publish: {
    title: "SPT Publish · 内容运营方向",
    kicker: "CONTENT OPERATIONS",
    image: "runway-c.webp",
    description:
      "围绕内容整理、发布排期和运营记录探索工作方法。本页面未连接任何社交账号，不能执行真实发布；功能与开放状态需另行确认。",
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
  {
    title: "先把想法，写成清晰的表达。",
    kicker: "SCRIPT / INTENT",
    helper: "先把想法说清楚。",
    html: '<div class="script-lines"><p><b>BRIEF</b> 明确传播目标与使用场景</p><p><b>STORY</b> 梳理叙事结构与核心信息</p><p><b>STYLE</b> 确定画面与情绪的方向</p></div>',
  },
  {
    title: "让文字，开始变成镜头。",
    kicker: "STORYBOARD / FRAMES",
    helper: "看看镜头之间怎么连接。",
    html: '<div class="flow-story"><div><img src="./img/hero-c.webp" alt="角色画面：开场示意"><small>开场 / 建立场景</small></div><div><img src="./img/float-c.webp" alt="胶片画面：叙事示意"><small>主体 / 展开表达</small></div><div><img src="./img/sphere-pc.webp" alt="角色画面：收束示意"><small>收束 / 留下记忆</small></div></div>',
  },
  {
    title: "为创意，选择合适的制作方式。",
    kicker: "PRODUCTION / MAKING",
    helper: "把方向，落实成素材。",
    html: '<div class="flow-generated"><img src="./img/runway-c.webp" alt="角色视觉制作示意"><div><span>✳</span>素材组织示意<br>非实时生成</div></div>',
  },
  {
    title: "在节奏里，组织完整的内容。",
    kicker: "EDIT / RHYTHM",
    helper: "找到属于画面的节奏。",
    html: '<div class="flow-timeline"><div class="clip-track"><i></i><i></i><i></i><i></i></div><div class="clip-track"><i></i><i></i><i></i></div><div class="sound-track"></div></div>',
  },
  {
    title: "检查版本，准备交付。",
    kicker: "DELIVERY / REVIEW",
    helper: "交付前，再核对一遍。",
    html: '<div class="delivery-list"><div><span>画面与声音</span><small>QUALITY REVIEW</small></div><div><span>尺寸与版本</span><small>VERSION CHECK</small></div><div><span>文件与说明</span><small>FILE HANDOVER</small></div></div>',
  },
];
const tabs = [...document.querySelectorAll("[data-step]")],
  flowPanel = document.querySelector("#flow-panel");
function setStep(index, focus = false) {
  tabs.forEach((button, i) => {
    button.setAttribute("aria-selected", String(i === index));
    button.tabIndex = i === index ? 0 : -1;
  });
  const step = steps[index];
  flowPanel.innerHTML = `<p class="panel-kicker">${step.kicker}</p><h3>${step.title}</h3>${step.html}`;
  flowPanel.setAttribute("aria-labelledby", "tab-" + index);
  document.querySelector("#helper-text").textContent = step.helper;
  if (focus) tabs[index].focus();
}
tabs.forEach((button, index) => {
  button.addEventListener("click", () => setStep(index));
  button.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? 4
          : (index + (e.key === "ArrowRight" ? 1 : -1) + 5) % 5;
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
