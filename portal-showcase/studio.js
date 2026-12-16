(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const { photos, labels } = window.SPT_DATA,
    get = (id) => photos.find((p) => p.id === id),
    by = (key) => photos.filter((p) => p.category === key);
  const books = {
    visual: photos.filter((p) =>
      ["fashion", "life", "product"].includes(p.category),
    ),
    shoot: by("shoot"),
    course: by("course"),
  };
  const tag = (p) =>
    books.visual.includes(p)
      ? labels[p.category][0] + " · AI 生成"
      : labels[p.category][0] + " · 实拍";
  function press(sel, key, value) {
    all(sel).forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset[key] === value)),
    );
  }
  function photo(p, full = false) {
    const img = new Image();
    img.alt = p.title;
    img.decoding = "async";
    img.src = full ? p.src : p.thumb;
    img.draggable = false;
    return img;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches;
  const menu = $("#menu");
  function toggleMenu(open) {
    menu.setAttribute("aria-expanded", open);
    menu.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    $("#nav").classList.toggle("open", open);
  }
  menu.onclick = () =>
    toggleMenu(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") toggleMenu(false);
  });
  matchMedia("(max-width: 820px)").addEventListener("change", () =>
    toggleMenu(false),
  );

  const reel = $("#reel"),
    picks = [
      27, 92, 25, 70, 97, 66, 29, 24, 64, 30, 83, 59, 28, 96, 22, 87, 78,
    ].map(get);
  let selected = 0,
    inView = false,
    timer,
    hover = false;
  const loop = (i) => (i + picks.length) % picks.length;
  function schedule() {
    clearTimeout(timer);
    if (inView && !paused && !hover && !document.hidden && !$("dialog[open]"))
      timer = setTimeout(() => move(1), 5700);
  }
  function heroPanel(i, slot) {
    const p = picks[loop(i)],
      b = document.createElement("button");
    b.dataset.slot = slot;
    b.dataset.id = p.id;
    b.append(photo(p, true));
    b.onclick = () => {
      if (blockClick) return;
      const n = Number(b.dataset.slot);
      if (!n) show(picks, selected);
      else move(n);
    };
    return b;
  }
  function update() {
    const p = picks[selected];
    $("#name").textContent = p.title;
    $("#kind").textContent = tag(p);
    $("#position").textContent = String(selected + 1).padStart(2, "0");
    $(".meter i").style.width = ((selected + 1) / picks.length) * 100 + "%";
    for (const el of reel.children) {
      const i = Number(el.dataset.slot),
        title = get(+el.dataset.id).title;
      el.setAttribute("aria-label", (i ? "切换到" : "放大") + title);
      el.tabIndex = i ? -1 : 0;
      el.setAttribute("aria-hidden", String(Math.abs(i) > 1));
    }
    schedule();
  }
  function move(dir) {
    const focused = reel.contains(document.activeElement);
    selected = loop(selected + dir);
    const old = [...reel.children];
    const next = heroPanel(selected + 2 * dir, 3 * dir);
    dir > 0 ? reel.append(next) : reel.prepend(next);
    next.getBoundingClientRect();
    for (const b of [...old, next]) {
      const n = Number(b.dataset.slot) - dir;
      if (Math.abs(n) > 2) b.remove();
      else b.dataset.slot = n;
    }
    if (focused)
      reel.querySelector('[data-slot="0"]').focus({ preventScroll: true });
    update();
  }
  for (let n = -2; n <= 2; n++) reel.append(heroPanel(n, n));
  update();
  let blockClick = false;
  function swipe(el, action) {
    let start = null;
    el.addEventListener("pointerdown", (e) => {
      start = [e.clientX, e.clientY];
      blockClick = false;
    });
    el.addEventListener("pointercancel", () => (start = null));
    el.addEventListener("pointerup", (e) => {
      if (!start) return;
      const dx = e.clientX - start[0],
        dy = e.clientY - start[1];
      start = null;
      if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
        blockClick = true;
        action(dx > 0 ? -1 : 1);
        setTimeout(() => (blockClick = false), 350);
      }
    });
  }
  swipe(reel, move);
  function arrows(e, fn) {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      fn(e.key === "ArrowLeft" ? -1 : 1);
    }
  }
  reel.onkeydown = (e) => arrows(e, move);
  reel.onpointerenter = (e) => {
    hover = e.pointerType === "mouse";
    schedule();
  };
  reel.onpointerleave = () => {
    hover = false;
    schedule();
  };
  $("#prev").onclick = () => move(-1);
  $("#next").onclick = () => move(1);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(reel);
  function motion() {
    document.body.classList.toggle("paused", paused);
    $("#motion").setAttribute("aria-pressed", String(paused));
    $("#motion").setAttribute("aria-label", paused ? "播放动效" : "暂停动效");
    schedule();
  }
  $("#motion").onclick = () => {
    paused = !paused;
    motion();
  };
  reduced.onchange = () => {
    paused = reduced.matches;
    motion();
  };
  motion();
  document.addEventListener("visibilitychange", schedule);
  new MutationObserver(schedule).observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });

  let category = "all",
    doc = "shoot",
    book = "visual",
    sequence = [],
    pos = 0;
  function tile(p, list, i, detail = true) {
    const b = document.createElement("button");
    b.className = "tile";
    b.dataset.photo = p.id;
    b.setAttribute("aria-label", "放大" + p.title);
    const img = photo(p);
    img.loading = "lazy";
    b.append(img);
    if (detail) {
      const line = document.createElement("span");
      line.textContent = p.title;
      b.append(line);
    }
    b.onclick = () => show(list, i);
    return b;
  }
  const covers = {
    all: [59, 65, 96, 35, 28, 78, 70, 83],
    fashion: [34, 22, 59, 25, 35, 27, 28, 29],
    life: [78, 66, 65, 70, 64, 77, 68, 69],
    product: [97, 83, 91, 96, 87, 92, 88, 95],
  };
  function draw() {
    const pool = books.visual.filter(
      (p) => category === "all" || category === p.category,
    );
    const list = covers[category].map(get).filter((p) => pool.includes(p));
    for (const p of pool)
      if (list.length < 8 && !list.includes(p)) list.push(p);
    press("[data-filter]", "filter", category);
    $("#grid").replaceChildren(...list.map((p, i) => tile(p, list, i)));
    $("#browse").textContent = "查看全部 " + pool.length + " 张　↗";
  }
  all("[data-filter]").forEach(
    (b) =>
      (b.onclick = () => {
        category = b.dataset.filter;
        draw();
      }),
  );
  draw();
  function docs() {
    press("[data-doc]", "doc", doc);
    const ids = doc === "shoot" ? [4, 12, 8] : [98, 17, 21];
    $("#documentary").replaceChildren(
      ...ids.map((id) =>
        tile(get(id), books[doc], books[doc].indexOf(get(id)), false),
      ),
    );
    $("#docCaption").textContent =
      doc === "shoot" ? "布光、监看与外景拍摄" : "课堂分享、交流与户外实践";
    $("#visit").firstChild.nodeValue =
      doc === "shoot" ? "拍摄相册 " : "教学相册 ";
  }
  all("[data-doc]").forEach(
    (b) =>
      (b.onclick = () => {
        doc = b.dataset.doc;
        docs();
      }),
  );
  docs();
  const album = $("#album"),
    viewer = $("#viewer"),
    theme = $("#theme"),
    shape = $("#shape");
  function library() {
    press("[data-book]", "book", book);
    theme.hidden = book !== "visual";
    const list = books[book].filter(
      (p) =>
        (book !== "visual" ||
          theme.value === "all" ||
          p.category === theme.value) &&
        (shape.value === "all" ||
          (shape.value === "wide" ? p.width > p.height : p.width < p.height)),
    );
    $("#albumTitle").textContent = "相册 · " + list.length;
    $("#shelf").replaceChildren(...list.map((p, i) => tile(p, list, i, false)));
    if (!list.length) $("#shelf").textContent = "此分类暂无所选画幅。";
    album.scrollTop = 0;
  }
  function openBook(k) {
    book = k;
    theme.value = k === "visual" ? category : "all";
    shape.value = "all";
    library();
    if (!album.open) album.showModal();
  }
  $("#browse").onclick = () => openBook("visual");
  $("#visit").onclick = () => openBook(doc);
  all("[data-book]").forEach(
    (b) => (b.onclick = () => openBook(b.dataset.book)),
  );
  shape.onchange = theme.onchange = library;
  function show(list, i) {
    sequence = list;
    pos = i;
    slide(0);
    viewer.showModal();
  }
  function slide(n) {
    pos = (pos + n + sequence.length) % sequence.length;
    const p = sequence[pos];
    $("#stage").replaceChildren(photo(p, true));
    $("#vTitle").textContent = p.title;
    $("#vTag").textContent = tag(p);
    $("#vCount").textContent = pos + 1 + " / " + sequence.length;
  }
  viewer.onkeydown = (e) => arrows(e, slide);
  swipe($("#stage"), slide);
  $("#forward").onclick = () => slide(1);
  $("#back").onclick = () => slide(-1);
  all("[data-close]").forEach(
    (b) => (b.onclick = () => b.closest("dialog").close()),
  );
  all("dialog").forEach((d) =>
    d.addEventListener("click", (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          d.close();
      }
    }),
  );

  const services = [
    ["品牌视觉设计", "根据品牌定位和投放场景，确定构图、色彩和光线。", 24],
    ["角色与场景创作", "用 AI 为 Kaia 和粉肠猫探索造型、动作和场景。", 64],
    ["商业短片制作", "从脚本到剪辑，用镜头与声音讲述品牌故事。", 70],
    ["AI 工作流搭建", "将分镜、审片和交付整理成团队可复用的流程。", 91],
  ];
  services.forEach(([title, text, id], i) => {
    const b = document.createElement("button");
    b.innerHTML = "<span>" + title + "</span><small>" + text + "</small>";
    b.setAttribute("aria-pressed", String(!i));
    b.onclick = () => {
      all("#options button").forEach((n) =>
        n.setAttribute("aria-pressed", String(n === b)),
      );
      $("#sample img").replaceWith(photo(get(id), true));
    };
    $("#options").append(b);
  });
  const paths = [
    "M6 3H18V21H6ZM9 8H15M9 12H15M9 16H12",
    "M2 5H22V19H2ZM10 5V19M10 12H22",
    "M2 4H22V20H2ZM2 16L9 10L15 16L18 13L22 17M16 8H17",
    "M2 9V15M7 6V18M12 2V22M17 6V18M22 9V15",
    "M2 5H22V19H2ZM6 11H18M6 15H10M13 15H18",
    "M2 5H9V10H2ZM15 5H22V10H15ZM5 14H19V19H5ZM12 2V22",
    "M2 12Q12 -3 22 12Q12 27 2 12ZM9 12L11 14L15 10",
    "M12 16V2M6 8L12 2L18 8M3 14V21H21V14",
  ];
  ["脚本", "分镜", "画面", "声音", "字幕", "剪辑", "审片", "交付"].forEach(
    (name, i) => {
      const el = document.createElement("li");
      el.style.setProperty("--i", i);
      el.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        paths[i] +
        '"/></svg>' +
        name;
      $("#workflow ol").append(el);
    },
  );
  all("[data-tool]").forEach(
    (b) =>
      (b.onclick = () => {
        const publish = b.dataset.tool === "1";
        press("[data-tool]", "tool", b.dataset.tool);
        $("#toolNote").textContent = publish
          ? "把素材放进发布日历，按平台安排内容。"
          : "把脚本拆成分镜，为每个镜头关联素材和制作进度。";
        $(".shots").hidden = publish;
        $(".planner").hidden = !publish;
      }),
  );
  all("[data-inquiry]").forEach(
    (b) =>
      (b.onclick = () => {
        $("#sheetTitle").textContent = "项目咨询";
        $("#description").textContent =
          "请在邮件中说明项目目标、交付内容和时间。";
        $("#copy").textContent = "复制邮箱";
        $("#sheet").showModal();
      }),
  );
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText("624392027@qq.com");
      $("#copy").textContent = "已复制";
    } catch {
      const s = getSelection();
      s.selectAllChildren($("#mail a span"));
      $("#copy").textContent = "请复制选中地址";
    }
  };
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) =>
        e.target.classList.toggle("visible", e.isIntersecting),
      ),
    { rootMargin: "40px" },
  );
  all("#workflow,.stamp").forEach((el) => io.observe(el));
})();
