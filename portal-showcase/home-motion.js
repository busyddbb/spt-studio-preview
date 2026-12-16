(() => {
  const $ = (s) => document.querySelector(s);
  const viewport = $("#panorama"),
    ticks = $(".ticks");
  const ids = (window.ribbonIds = [
    25, 70, 24, 66, 96, 22, 28, 65, 83, 29, 91, 30, 64, 92, 23, 87, 27,
  ]);
  const items = ids.map((id) => SPT_DATA.photos.find((p) => p.id === id));
  const count = items.length;
  let active = 0,
    elapsed = 0,
    last = 0,
    visible = false,
    raf = 0,
    version = 0,
    drag = null;
  const controls = items.map((item, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "查看" + item.title);
    b.title = item.title;
    b.onclick = () => select(i);
    ticks.append(b);
    return b;
  });
  const imageAt = (i) => {
    const img = new Image();
    img.alt = items[i].title;
    img.style.objectPosition =
      {
        25: "53%",
        70: "39%",
        65: "61%",
        22: "53%",
        30: "35%",
        96: "50%",
        27: "63%",
      }[ids[i]] || "50%";
    img.src = items[i].src;
    return img;
  };
  function caption(i) {
    const item = items[i];
    $("#picTitle").textContent = item.title;
    $("#category").textContent =
      "AI 影像　/　" + SPT_DATA.labels[item.category][0];
    $("#frameIndex").textContent = String(i + 1).padStart(2, "0");
    controls.forEach((b, n) => {
      b.setAttribute("aria-pressed", String(n === i));
      b.style.removeProperty("--fill");
    });
    if (!paused && !reduce.matches)
      $(".cover-text").animate(
        [
          { opacity: 0.2, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 520, easing: "ease-out" },
      );
    imageAt((i + 1) % count);
  }
  let desired = 0;
  async function select(index) {
    const i = (desired = (index + count) % count),
      token = ++version;
    elapsed = 0;
    if (i === active) return;
    const img = imageAt(i);
    try {
      await img.decode();
    } catch {
      if (!img.naturalWidth) return;
    }
    if (version !== token) return;
    const prev = viewport.querySelector(".current");
    prev.classList.remove("current");
    img.className = "current";
    viewport.append(img);
    active = i;
    caption(i);
    if (paused || reduce.matches) {
      prev.remove();
      return;
    }
    const fade = img.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 720,
      easing: "cubic-bezier(.2,.65,.3,1)",
    });
    fade.onfinish = () => prev.remove();
  }
  function run(now) {
    if (!visible || document.hidden || paused || $("dialog[open]")) {
      raf = 0;
      last = 0;
      return;
    }
    if (last && !drag) elapsed += Math.min(now - last, 80);
    last = now;
    controls[active].style.setProperty("--fill", Math.min(elapsed / 6700, 1));
    if (elapsed >= 6700) select(desired + 1);
    raf = requestAnimationFrame(run);
  }
  function sync() {
    const idle = !visible || document.hidden || paused || !!$("dialog[open]");
    viewport.classList.toggle("rest", idle);
    if (!idle && !raf) raf = requestAnimationFrame(run);
  }
  function show() {
    const b = document.createElement("button");
    b.hidden = true;
    b.dataset.context = "ribbon";
    b.dataset.open = ids[active];
    viewport.append(b);
    b.click();
    b.remove();
    elapsed = 0;
  }
  viewport.addEventListener("click", (e) => {
    if (e.detail === 0 && e.target === viewport) show();
  });
  viewport.onpointerdown = (e) => {
    if (e.button === 0) {
      drag = e.clientX;
      viewport.setPointerCapture(e.pointerId);
    }
  };
  viewport.onpointercancel = () => (drag = null);
  viewport.onpointerup = (e) => {
    if (drag === null) return;
    const dx = e.clientX - drag;
    drag = null;
    if (Math.abs(dx) > 28) select(desired - Math.sign(dx));
    else if (Math.abs(dx) < 6) show();
  };
  viewport.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      if (e.key.startsWith("Arrow"))
        select(desired + (e.key === "ArrowLeft" ? -1 : 1));
      else show();
    }
  };
  viewport.addEventListener("resetpage", () => select(0));
  $("#left").onclick = () => select(desired - 1);
  $("#right").onclick = () => select(desired + 1);
  $("#fullGallery").onclick = () => {
    $('[data-case-filter="all"]').click();
    $("#load-work").click();
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("header") && nav.classList.contains("open"))
      closeMenu();
  });
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      sync();
    },
    { threshold: 0.2 },
  ).observe(viewport);
  new MutationObserver(sync).observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
  motion.addEventListener("click", sync);
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", sync);
  caption(0);
})();
(() => {
  const q = (s) => document.querySelector(s),
    qa = (s) => [...document.querySelectorAll(s)];
  const diagrams = qa(".tool-art");
  for (let k = 0; k < diagrams.length; k++) {
    const svg = diagrams[k];
    for (let i = 0; i < 19; i++) {
      const shell = k
        ? '<ellipse rx="105" ry="43"/>'
        : '<rect x="-85" y="-85" width="170" height="170" rx="28"/>';
      svg.insertAdjacentHTML(
        "beforeend",
        '<g style="--n:' + i + '">' + shell + "</g>",
      );
    }
  }
  let visible = new Set(),
    scheduled = false;
  function update() {
    scheduled = false;
    if (reduce.matches || paused) return;
    for (const el of visible) {
      const r = el.getBoundingClientRect(),
        s = Math.max(
          0,
          Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)),
        );
      el.style.setProperty("--phase", s.toFixed(4));
    }
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    update();
  });
  qa(
    ".tool-card,.about-visual,.contact,.section-heading,.section-head,.scene-gallery,.learning-feature,.direction-card,.entry-grid",
  ).forEach((el) => io.observe(el));
  addEventListener(
    "scroll",
    () => {
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  q("header .brand").addEventListener("click", () => {
    q("#panorama").dispatchEvent(new Event("resetpage"));
  });
})();

(() => {
  const ring = document.querySelector(".hello-ring");
  const words = [...ring.querySelectorAll("textPath")];
  let visible = false,
    phase = 0,
    last = 0,
    frame = 0;
  function animate(now) {
    if (!visible || paused || reduce.matches || document.hidden) {
      last = 0;
      frame = 0;
      return;
    }
    if (last) phase = (phase + Math.min(now - last, 80) / 55000) % (1 / 3);
    last = now;
    words.forEach((word, i) =>
      word.setAttribute("startOffset", ((i - 1) / 3 + phase) * 100 + "%"),
    );
    frame = requestAnimationFrame(animate);
  }
  function resume() {
    if (!frame) frame = requestAnimationFrame(animate);
  }
  new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    resume();
  }).observe(ring);
  motion.addEventListener("click", resume);
  reduce.addEventListener("change", resume);
  document.addEventListener("visibilitychange", resume);
})();

// The eight steps share a clock. A row break hands focus to the next icon.
(() => {
  const track = document.querySelector(".pipeline");
  if (!track || !Element.prototype.animate) return;
  const steps = [...track.querySelectorAll("li")];
  const pace = 850,
    duration = pace * steps.length + 700;
  let effects = [],
    visible = false;
  const sync = () => {
    const play =
      visible &&
      !paused &&
      !document.hidden &&
      !document.querySelector("dialog[open]");
    effects.forEach((effect) => (play ? effect.play() : effect.pause()));
  };
  function setup() {
    const time = effects[0]?.currentTime || 0;
    effects.forEach((effect) => effect.cancel());
    effects = [];
    track.querySelectorAll(".runner").forEach((el) => el.remove());
    track.classList.toggle("is-animated", !reduce.matches);
    if (reduce.matches) return;
    const animate = (el, frames) => {
      const effect = el.animate(frames, { duration, iterations: Infinity });
      effect.pause();
      effect.currentTime = time;
      effects.push(effect);
    };
    steps.forEach((li, i) => {
      const svg = li.querySelector("svg");
      const color = getComputedStyle(svg).stroke;
      const at = (ms) => (i * pace + ms) / duration;
      const idle = {
        backgroundColor: "#ffffff",
        stroke: color,
        transform: "none",
        boxShadow: getComputedStyle(svg).boxShadow,
      };
      const active = {
        backgroundColor: color,
        stroke: "#fff",
        transform: "translateY(-3px) scale(1.06)",
        boxShadow:
          "0 0 0 6px " +
          color +
          ", 0 8px 20px " +
          color.replace("rgb(", "rgba(").replace(")", ",.22)"),
      };
      animate(svg, [
        { ...idle, offset: at(0), easing: "ease-out" },
        { ...active, offset: at(220) },
        { ...active, offset: at(465), easing: "ease-in-out" },
        { ...idle, offset: at(920) },
      ]);
      const next = steps[i + 1];
      if (!next || next.offsetTop !== li.offsetTop) return;
      const distance =
        next.offsetLeft +
        next.offsetWidth / 2 -
        li.offsetLeft -
        li.offsetWidth / 2;
      const edge = svg.clientWidth / 2 + 9;
      const runner = document.createElement("span");
      runner.className = "runner";
      runner.setAttribute("aria-hidden", "true");
      runner.style.setProperty("--trail", Math.min(28, distance * 0.22) + "px");
      li.append(runner);
      const point = (ms, fraction, opacity) => ({
        offset: at(ms),
        opacity,
        transform:
          "translateX(" +
          (edge - 2.5 + (distance - 2 * edge) * fraction) +
          "px)",
      });
      animate(runner, [
        point(400, 0, 0),
        point(490, 0.12, 1),
        point(800, 0.88, 1),
        point(900, 1, 0),
      ]);
    });
    sync();
  }
  new ResizeObserver(setup).observe(track);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.35 },
  ).observe(track);
  reduce.addEventListener("change", setup);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("click", sync);
  new MutationObserver(sync).observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
})();
