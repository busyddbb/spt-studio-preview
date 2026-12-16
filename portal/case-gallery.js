(() => {
  "use strict";
  const { photos, labels } = window.SPT_DATA,
    $ = (s) => document.querySelector(s),
    byId = new Map(photos.map((p) => [p.id, p]));
  const order = [
    60, 83, 78, 42, 25, 92, 29, 77, 59, 88, 55, 64, 27, 28, 97, 26, 87, 70, 96,
    31,
  ];
  const ai = photos
    .filter((p) => ["fashion", "life", "product"].includes(p.category))
    .sort((a, b) => {
      const i = order.indexOf(a.id),
        j = order.indexOf(b.id);
      return (i < 0 ? 100 + a.id : i) - (j < 0 ? 100 + b.id : j);
    });
  const shoots = [6, 12, 8, 1, 3, 5, 7, 9, 11, 13, 14, 4, 10, 2].map((id) =>
    byId.get(id),
  );
  const courses = [98, 19, 17, 18, 21, 20, 15, 16].map((id) => byId.get(id));
  const selected = {
    all: [60, 83, 25, 78, 92],
    fashion: [60, 25, 42, 29, 59],
    life: [78, 64, 77, 70, 65],
    product: [83, 92, 88, 97, 87],
  };
  const collections = { visual: ai, shoot: shoots, course: courses },
    titles = {
      visual: "AI视觉作品相册",
      shoot: "拍摄现场相册",
      course: "团课教学相册",
    };
  const album = $("#album"),
    lightbox = $("#lightbox");
  let homeCategory = "all",
    collection = "visual",
    albumCategory = "all",
    orientation = "all",
    current = [],
    position = 0,
    albumOpener,
    photoOpener;
  function syncLock() {
    document.body.classList.toggle(
      "modal-open",
      !!document.querySelector("dialog[open]"),
    );
  }
  function card(p, context = "feature") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "work-card";
    button.dataset.open = p.id;
    button.dataset.context = context;
    button.setAttribute("aria-label", `放大${p.kind}：${p.title}`);
    const visual = document.createElement("div");
    visual.className = "work-image";
    const img = document.createElement("img");
    img.src = context === "album" ? p.thumb : p.src;
    img.width = p.width;
    img.height = p.height;
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = `${p.kind}：${p.title}`;
    const overlay = document.createElement("span");
    overlay.className = "card-overlay";
    overlay.setAttribute("aria-hidden", "true");
    const plus = document.createElement("span");
    plus.className = "photo-plus";
    plus.textContent = "＋";
    overlay.append(plus);
    visual.append(img, overlay);
    const caption = document.createElement("div");
    caption.className = "card-caption";
    const title = document.createElement("h3");
    title.textContent = p.title;
    const label = document.createElement("span");
    label.textContent =
      p.kind === "AI 视觉" ? labels[p.category][0] + " / AI生成" : p.kind;
    caption.append(title, label);
    button.append(visual, caption);
    return button;
  }
  function drawHome() {
    $("#work-gallery").replaceChildren(
      ...selected[homeCategory].map((id) => card(byId.get(id))),
    );
    const total =
      homeCategory === "all"
        ? ai.length
        : ai.filter((p) => p.category === homeCategory).length;
    $("#gallery-caption").textContent =
      homeCategory === "all"
        ? "AI视觉作品 / AI-GENERATED"
        : labels[homeCategory][0] + " / SELECTED";
    $("#gallery-count").textContent = `精选 5 张 · 完整相册 ${total} 张`;
    $("#load-work b").textContent = total + " 张";
  }
  function filtered() {
    return collections[collection].filter(
      (p) =>
        (collection !== "visual" ||
          albumCategory === "all" ||
          p.category === albumCategory) &&
        (orientation === "all" ||
          (orientation === "landscape"
            ? p.width > p.height
            : p.height > p.width)),
    );
  }
  function renderAlbum() {
    const list = filtered();
    $("#album-grid").replaceChildren(...list.map((p) => card(p, "album")));
    $("#album-title").textContent = titles[collection];
    $("#album-count").textContent = `${list.length} 张图片`;
    $("#album-description").textContent =
      collection === "visual"
        ? "本相册图片均由 AI 生成 · 点击查看完整画幅"
        : collection === "shoot"
          ? "从摄影棚到户外，记录画面背后的现场。"
          : "课堂讲解、交流与实操的真实片刻。";
    $("#album-empty").hidden = list.length > 0;
    $("#album-categories").hidden = collection !== "visual";
    $(".album-end").hidden = !list.length;
    document
      .querySelectorAll("[data-collection]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(b.dataset.collection === collection),
        ),
      );
    document
      .querySelectorAll("[data-album-category]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(b.dataset.albumCategory === albumCategory),
        ),
      );
  }
  function openAlbum(kind) {
    albumOpener = document.activeElement;
    collection = kind;
    albumCategory = kind === "visual" ? homeCategory : "all";
    orientation = "all";
    $("#album-orientation").value = "all";
    renderAlbum();
    album.showModal();
    album.scrollTop = 0;
    syncLock();
    $("#close-album").focus({ preventScroll: true });
  }
  function showPhoto() {
    const p = current[position];
    $("#lightbox-image").src = p.src;
    $("#lightbox-image").alt = `${p.kind}：${p.title}`;
    $("#lightbox-title").textContent = p.title;
    $("#lightbox-kind").textContent = labels[p.category][1] + " / " + p.kind;
    $("#lightbox-description").textContent =
      p.kind === "AI 视觉"
        ? "本图片由 AI 生成 · 完整画幅"
        : labels[p.category][2] + " · 现场纪实";
    $("#lightbox-position").textContent = `${position + 1} / ${current.length}`;
    $("#previous").disabled = $("#next").disabled = current.length < 2;
  }
  function openPhoto(id, context) {
    const p = byId.get(id);
    if (!p) return;
    photoOpener =
      context === "ribbon" ? $("#panorama") : document.activeElement;
    current =
      context === "ribbon"
        ? window.ribbonIds.map((i) => byId.get(i))
        : context === "album"
          ? filtered()
          : p.category === "shoot"
            ? shoots
            : p.category === "course"
              ? courses
              : ai.filter(
                  (x) => homeCategory === "all" || x.category === homeCategory,
                );
    if (!current.some((x) => x.id === id)) current = ai;
    position = current.findIndex((x) => x.id === id);
    showPhoto();
    lightbox.showModal();
    syncLock();
    $("#close-lightbox").focus({ preventScroll: true });
  }
  function move(delta) {
    position = (position + delta + current.length) % current.length;
    showPhoto();
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
      $("#lightbox-image").animate(
        [
          { opacity: 0.5, transform: "translateX(" + delta * 18 + "px)" },
          { opacity: 1, transform: "translateX(0)" },
        ],
        { duration: 310, easing: "ease-out" },
      );
  }
  let touch;
  lightbox.addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  lightbox.addEventListener(
    "touchend",
    (e) => {
      if (!touch) return;
      const d = e.changedTouches[0].clientX - touch.clientX;
      if (
        Math.abs(d) > 48 &&
        Math.abs(e.changedTouches[0].clientY - touch.clientY) <
          Math.abs(d) * 0.7
      )
        move(d < 0 ? 1 : -1);
      touch = null;
    },
    { passive: true },
  );

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]");
    if (b) openPhoto(Number(b.dataset.open), b.dataset.context);
  });
  document.querySelectorAll("[data-case-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      homeCategory = b.dataset.caseFilter;
      document
        .querySelectorAll("[data-case-filter]")
        .forEach((t) => t.setAttribute("aria-pressed", String(t === b)));
      drawHome();
    }),
  );
  $("#load-work").addEventListener("click", () => openAlbum("visual"));
  $("#load-shoot").addEventListener("click", () => openAlbum("shoot"));
  $("#load-course").addEventListener("click", () => openAlbum("course"));
  document.querySelectorAll("[data-collection]").forEach((b) =>
    b.addEventListener("click", () => {
      collection = b.dataset.collection;
      albumCategory = "all";
      orientation = "all";
      $("#album-orientation").value = "all";
      renderAlbum();
      album.scrollTop = 0;
    }),
  );
  document.querySelectorAll("[data-album-category]").forEach((b) =>
    b.addEventListener("click", () => {
      albumCategory = b.dataset.albumCategory;
      renderAlbum();
      album.scrollTop = 0;
    }),
  );
  $("#album-orientation").addEventListener("change", (e) => {
    orientation = e.target.value;
    renderAlbum();
    album.scrollTop = 0;
  });
  $("#album-top").addEventListener("click", () => {
    album.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    $("#close-album").focus({ preventScroll: true });
  });
  $("#close-album").addEventListener("click", () => album.close());
  album.addEventListener("close", () => {
    syncLock();
    albumOpener?.focus({ preventScroll: true });
  });
  $("#close-lightbox").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("close", () => {
    syncLock();
    $("#lightbox-image").removeAttribute("src");
    photoOpener?.focus({ preventScroll: true });
  });
  lightbox.addEventListener("click", (e) => {
    if (e.target !== lightbox) return;
    const r = lightbox.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      lightbox.close();
  });
  $("#previous").addEventListener("click", () => move(-1));
  $("#next").addEventListener("click", () => move(1));
  lightbox.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      lightbox.close();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      move(-1);
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      move(1);
    }
  });
  album.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      album.close();
    }
  });
  $("#shoot-gallery").replaceChildren(
    ...shoots.slice(0, 3).map((p) => card(p)),
  );
  $("#course-gallery").replaceChildren(
    ...[17, 18].map((id) => card(byId.get(id))),
  );
  drawHome();
})();
