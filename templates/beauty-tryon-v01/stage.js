(() => {
  const one = (sel) => document.querySelector(sel);
  const many = (sel) => [...document.querySelectorAll(sel)];
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pin = one(".坠");
  const lights = many(".temperature button");
  lights.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        document.body.classList.toggle("warm", i === 0);
        document.body.classList.toggle("cool", i === 2);
        lights.forEach((l) =>
          l.setAttribute("aria-pressed", String(l === btn)),
        );
      }),
  );
  const opener = one(".rouge");
  const hero = one(".ad");
  const photo = one(".lookbook");
  const first = one(".switch");
  function measure() {
    if (!window.台) return;
    const use = one(".色码 i")?.style.getPropertyValue("--点");
    root.style.setProperty("--pigment", use || "#9d2033");
    one(".色排").classList.toggle(
      "compact",
      !one('.类钮[aria-selected=true][data-序="0"]'),
    );
  }
  new MutationObserver(measure).observe(one(".色名"), {
    childList: true,
    subtree: true,
  });
  // The cover look, applied with the same masks that drive every angle.
  if (window.台) {
    台.角("正");
    台.选("眼影", "大地");
    台.浓("眼影", 24);
    台.选("腮红", "奶杏");
    台.浓("腮红", 32);
    台.选("口红", "樱桃");
    台.浓("口红", 94);
  }
  measure();

  function light() {
    if (root.classList.contains("暗")) window.台?.开灯();
  }
  first.onclick = light;
  photo.onclick = light;
  pin.setAttribute("aria-label", "拉动灯绳试色");
  const rest = many(".跳,.镜区,.货架,.段,.底,.顶");
  function lighting() {
    const dark = root.classList.contains("暗");
    rest.forEach((item) => {
      item.inert = dark;
    });
    opener.inert = !dark;
    if (dark) {
      opener.style.removeProperty("--pull");
      opener.style.removeProperty("--foil");
    }
    if (!dark && document.activeElement === first)
      pin.focus({ preventScroll: true });
  }
  new MutationObserver(lighting).observe(root, {
    attributes: true,
    attributeFilter: ["class"],
  });
  lighting();
  let start = null;
  pin.addEventListener("pointerdown", (e) => {
    start = e.clientY;
  });
  pin.addEventListener("pointermove", (e) => {
    if (start === null || motion.matches) return;
    opener.style.setProperty(
      "--pull",
      Math.min(0.48, Math.max(0, (e.clientY - start) / 360)),
    );
  });
  pin.addEventListener("lostpointercapture", () => {
    start = null;
    opener.style.removeProperty("--pull");
  });
  opener.addEventListener("pointermove", (e) => {
    if (motion.matches || e.pointerType !== "mouse") return;
    const box = hero.getBoundingClientRect();
    hero.style.setProperty(
      "--shine",
      Math.min(100, (100 * e.clientX) / box.width) + "%",
    );
    hero.style.setProperty("--height", (100 * e.clientY) / box.height + "%");
    opener.style.setProperty(
      "--parallax",
      ((e.clientX / innerWidth - 0.6) * -8).toFixed(1) + "px",
    );
  });
  const base = one(".色表");
  for (const card of base.querySelectorAll(".色卡")) {
    const color = card.querySelector("code").textContent;
    if (/^#[a-f0-9]{6}$/i.test(color)) card.style.setProperty("--tone", color);
  }
  // Snap the chosen shade into view on very small screens.
  one(".色排").addEventListener("keydown", (e) => {
    if (e.key.startsWith("Arrow"))
      requestAnimationFrame(() =>
        one(".品[aria-checked=true]")?.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        }),
      );
  });
})();
