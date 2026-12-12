(() => {
  "use strict";
  const { one, all, reduced } = SPT,
    { defs, tile } = window.SPTHardware;
  const root = one("#flow"),
    $ = (s) => one(s, root);
  const board = $(".loom-board"),
    svg = $(".loom-rails"),
    panel = $(".loom-nodes"),
    light = $(".loom-light"),
    ctx = light.getContext("2d");
  const toggle = $(".loom-toggle"),
    meter = $(".loom-ring"),
    playIcon = $(".loom-toggle path");
  const stack = matchMedia("(max-width:900px)");
  const phases = [
    ["项目简报", "先确定给谁看、要讲什么，再定片长和画幅。"],
    ["拆解脚本", "Kaia 把故事拆成镜头，给画面、声音和字幕分配同一套镜号。"],
    ["三路并行", "按同一版脚本，画分镜、录对白、排字幕。"],
    ["逐镜制作", "让分镜动起来，把人声和环境声混好，为字幕加上出入节奏。"],
    ["剪辑合成", "粉肠按镜号收齐三条轨道，逐帧对齐画面、声音和字幕。"],
    ["成片交付", "核对字幕、音量和画幅，输出各个平台需要的版本。"],
  ];
  // Coordinates are part of the circuit. Portrait keeps the same graph,
  // running the three production lanes down the screen.
  const spec = [
    ["brief", 0, "客户简报", "", [85, 257, 151], [195, 41, 83]],
    ["kaia", 1, "Kaia", "脚本统筹", [323, 257, 211], [195, 143, 106]],
    [
      "board",
      2,
      "AI 分镜",
      "",
      [572, 83, 149],
      [61, 253, 86],
      "画面组标记每个镜头的构图、景别和运动方向。",
    ],
    [
      "voice",
      2,
      "AI 配音",
      "",
      [572, 257, 149],
      [195, 253, 86],
      "声音组试读台词，为每句对白标出起止时间。",
    ],
    [
      "type",
      2,
      "字幕设计",
      "",
      [572, 431, 149],
      [329, 253, 86],
      "字幕组按停顿断句，确定字体、字号和字幕安全区。",
    ],
    [
      "shot",
      3,
      "镜头生成",
      "",
      [828, 83, 149],
      [61, 375, 86],
      "按分镜生成动态镜头，逐镜检查角色、光线和动作。",
    ],
    [
      "mix",
      3,
      "声音混录",
      "",
      [828, 257, 149],
      [195, 375, 86],
      "把人声、音乐和环境声叠成音轨，保留对白的清晰度。",
    ],
    [
      "motion",
      3,
      "动态包装",
      "",
      [828, 431, 149],
      [329, 375, 86],
      "把字幕、片名和标志的出现时机对齐到镜头节奏。",
    ],
    ["cat", 4, "粉肠", "剪辑合成", [1077, 257, 211], [195, 487, 106]],
    ["film", 5, "成片交付", "", [1315, 257, 151], [195, 586, 83]],
  ];
  const edges = [
    ["in", "brief"],
    ["brief", "kaia"],
    ["kaia", "board"],
    ["kaia", "voice"],
    ["kaia", "type"],
    ["board", "shot"],
    ["voice", "mix"],
    ["type", "motion"],
    ["shot", "cat"],
    ["mix", "cat"],
    ["motion", "cat"],
    ["cat", "film"],
    ["film", "out"],
  ];
  const machines = {};
  const stages = phases.length,
    span = 2.05,
    cycle = span * stages;
  let timeline = 0,
    narrow = false,
    width = 0,
    height = 0,
    units = 1,
    cables = [],
    visible = false,
    raf = 0,
    last = 0,
    paused = reduced.matches,
    focus = "",
    previous = -1,
    hover = "";
  const clamp = (x) => Math.max(0, Math.min(x, 1)),
    smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
    TAU = Math.PI * 2;
  const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const two = (x) => String(x).padStart(2, "0");
  const set = (node, key, val) => node.setAttribute(key, val);
  const point = (x, y) => x + " " + y;
  spec.forEach(([id, step, title, role, wide, tall, info]) => {
    const node = document.createElement("button");
    node.className = "loom-node" + (step === 2 || step === 3 ? " mid" : "");
    node.type = "button";
    node.dataset.node = id;
    const name = title + (role ? " · " + role : "");
    set(node, "aria-label", name + "，查看分工");
    set(node, "aria-pressed", "false");
    node.innerHTML =
      tile(id) +
      '<span class="ll-legend">' +
      (role ? "<b>" + title + "</b><small>" + role + "</small>" : title) +
      "</span>";
    panel.append(node);
    const find = (s) => one(s, node);
    const m = (machines[id] = {
      id,
      step,
      name,
      wide,
      tall,
      node,
      info: info || phases[step][1],
      deck: find(".deck"),
      charge: find(".charge"),
      glow: find(".capglow"),
      foot: find(".footlight"),
      core: id === "cat" || id === "kaia",
      energy: 0,
    });
    node.onclick = () => select(m);
    node.onpointerenter = (e) => {
      if (e.pointerType === "mouse") {
        hover = id;
        request();
      }
    };
    node.onpointerleave = () => {
      hover = "";
      request();
    };
  });
  const iris = $(".iris"),
    sound = all(".sound path", root),
    mic = $(".mic"),
    layers = all(".layer", root),
    caret = $(".caret");
  function route(a, b, o = 0) {
    // The start and end of each parallel fibre meet under a raised plate.
    if (narrow) {
      const y = a.y + a.w * 0.205,
        end = b.y - b.w * 0.2,
        mid = (y + end) * 0.5;
      const dir = Math.sign(b.x - a.x);
      if (!dir) return "M" + point(a.x + o, y) + "V" + end;
      const x = a.x + o,
        bx = b.x + o;
      const r = Math.min(13, (end - y) * 0.22),
        join = mid - o * dir;
      return (
        "M" +
        point(x, y) +
        "V" +
        (join - r) +
        "Q" +
        point(x, join) +
        " " +
        point(x + dir * r, join) +
        "H" +
        (bx - dir * r) +
        "Q" +
        point(bx, join) +
        " " +
        point(bx, join + r) +
        "V" +
        end
      );
    }
    const x = a.x + a.w * 0.27,
      end = b.x - b.w * 0.27,
      ay = a.y + o,
      by = b.y + o,
      dir = Math.sign(by - ay);
    if (!dir) return "M" + point(x, ay) + "H" + end;
    const dx = (end - x) * 0.48;
    return (
      "M" +
      point(x, ay) +
      "C" +
      point(x + dx, ay) +
      " " +
      point(end - dx, by) +
      " " +
      point(end, by)
    );
  }
  function layout() {
    narrow = stack.matches;
    width = narrow ? 390 : 1400;
    height = narrow ? 620 : 540;
    set(svg, "viewBox", "0 0 " + width + " " + height);
    for (const m of Object.values(machines)) {
      const [x, y, w] = narrow ? m.tall : m.wide;
      Object.assign(m, { x, y, w });
      Object.assign(m.node.style, {
        left: (x / width) * 100 + "%",
        top: (y / height) * 100 + "%",
        width: (w / width) * 100 + "%",
        height: ((w * 0.86) / height) * 100 + "%",
      });
      if (narrow && !m.node.classList.contains("mid")) {
        const extension = width * 0.23;
        m.node.style.setProperty("--device-size", (w / width) * 100 + "%");
        m.node.style.setProperty("--part", (w / (w + extension)) * 100 + "%");
        m.node.style.left =
          ((x + (m.core ? 1 : -1) * extension * 0.5) / width) * 100 + "%";
      }
      m.node.style.setProperty("--cap", (narrow ? 89 : 91) + "%");
    }
    const junction = {
      ...machines,
      in: narrow ? { x: 195, y: -10, w: 0 } : { x: -102, y: 257, w: 0 },
      out: narrow ? { x: 195, y: 636, w: 0 } : { x: 1502, y: 257, w: 0 },
    };
    const rail = edges
      .map(([a, b], i) => {
        const m = junction[a],
          n = junction[b],
          d = route(m, n),
          pitch = narrow ? 3.9 : 6.3;
        return `<g fill="none" stroke-linejoin="round"><path d="${d}" stroke="#040608" stroke-width="${narrow ? 6 : 8}"/><path d="${d}" stroke="#3b464b" stroke-width="${narrow ? 2 : 2.6}" class="conduit"/><path stroke="#738187" stroke-width=".85" d="${d}"/>${[-pitch, pitch].map((o) => `<path d="${route(m, n, o)}" stroke="#49535a" stroke-width=".9" opacity=".8"/>`).join("")}</g>`;
      })
      .join("");
    svg.innerHTML = defs + rail;
    cables = all(".conduit", svg).map((path, i) => {
      const [a, b] = edges[i],
        l = path.getTotalLength(),
        count = Math.ceil(l / 1.65);
      const points = Array.from({ length: count + 1 }, (_, j) => {
        const p = path.getPointAtLength((j * l) / count);
        return [p.x, p.y];
      });
      const lane =
        ["board", "shot"].includes(a) || b === "board"
          ? -1
          : ["motion", "type"].includes(a) || b === "type"
            ? 1
            : 0;
      const step = junction[a].step ?? -1;
      return { a, b, i, step, lane, points, count, l };
    });
    previous = -1;
    resize();
  }
  function resize() {
    const r = light.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1, 2150 / Math.max(r.width, 1));
    light.width = Math.max(1, Math.round(r.width * dpr));
    light.height = Math.max(1, Math.round(r.height * dpr));
    units = light.width / (width * 1.14);
    ctx.setTransform(
      units,
      0,
      0,
      light.height / (height * 1.08),
      (light.width * 0.07) / 1.14,
      (light.height * 0.04) / 1.08,
    );
    request();
  }
  function updateText(step) {
    if (previous === step && root.dataset.focus === focus) return;
    previous = step;
    root.dataset.step = String(step);
    root.dataset.focus = focus;
    const chosen = machines[focus],
      text = $(".loom-note");
    $(".loom-count").innerHTML =
      "<b>" + two(step + 1) + "</b> / " + two(stages);
    one("h3", text).textContent = chosen ? chosen.name : phases[step][0];
    one("p", text).textContent = chosen ? chosen.info : phases[step][1];
    for (const m of Object.values(machines)) {
      const on = focus ? m.id === focus : m.step === step;
      m.node.classList.toggle("working", on);
      set(m.node, "aria-pressed", String(m.id === focus));
    }
    if (!reduced.matches && visible)
      text.animate(
        [
          { opacity: 0.38, transform: "translateY(5px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 280, easing: "ease-out" },
      );
    if (focus) text.setAttribute("aria-live", "polite");
    else text.removeAttribute("aria-live");
  }
  function select(m) {
    if (focus === m.id) {
      focus = "";
      paused = false;
    } else {
      focus = m.id;
      paused = true;
      timeline = (m.step + 0.42) * span;
    }
    sync();
  }
  // Additive, premultiplied point sprites avoid a CSS blur layer per particle.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 96;
  const ink = sprite.getContext("2d"),
    g = ink.createRadialGradient(48, 48, 0, 48, 48, 48);
  [
    [0, "#f9ffd9"],
    [0.06, "#dcff83f7"],
    [0.15, "#cfff6899"],
    [0.38, "#b1fc3636"],
    [1, "#90fa0400"],
  ].forEach(([x, c]) => g.addColorStop(x, c));
  ink.fillStyle = g;
  ink.fillRect(0, 0, 96, 96);
  function flare(x, y, size, power = 1, ratio = 1) {
    if (power < 0.005) return;
    ctx.globalAlpha = clamp(power);
    ctx.drawImage(
      sprite,
      x - size,
      y - size * ratio,
      size * 2,
      size * 2 * ratio,
    );
  }
  function pos(c, t) {
    return c.points[Math.round(clamp(t) * c.count)];
  }
  function beam(c, start, end, size, color, opacity, offset = 0) {
    if (end <= 0 || start >= 1 || opacity < 0.005) return;
    const n1 = Math.floor(clamp(start) * c.count),
      n2 = Math.ceil(clamp(end) * c.count);
    const dx = narrow ? offset : 0,
      dy = narrow ? 0 : offset;
    ctx.globalAlpha = clamp(opacity);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(c.points[n1][0] + dx, c.points[n1][1] + dy);
    for (let i = n1 + 2; i < n2; i += 2)
      ctx.lineTo(c.points[i][0] + dx, c.points[i][1] + dy);
    ctx.lineTo(c.points[n2][0] + dx, c.points[n2][1] + dy);
    ctx.stroke();
  }
  function courier(c, u, amount, offset, major) {
    if (u < 0 || u > 1.44 || amount <= 0.01) return;
    const [x, y] = pos(c, u),
      dx = narrow ? offset : 0,
      dy = narrow ? 0 : offset;
    const length = Math.min(0.65, (major ? 112 : 60) / c.l);
    const alpha = amount * (1 - smooth((u - 1) / length));
    const k = (narrow ? 0.66 : 1) * (major ? 1.22 : 0.8);
    beam(c, u - length, u, 5 * k, "#aafd35", alpha * 0.13, offset);
    beam(c, u - length * 0.8, u, k * 1.8, "#bfff51", alpha * 0.33, offset);
    beam(c, u - length * 0.47, u, k * 1.8, "#dcff84", alpha * 0.68, offset);
    beam(c, u - length * 0.18, u, k * 2, "#ffffe2", alpha, offset);
    if (u > 1) return;
    flare(x + dx, y + dy, (major ? 25 : 12) * k, alpha);
    ctx.fillStyle = "#faffca";
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 2 * k, 0, TAU);
    ctx.fill();
  }
  function signal(c, t) {
    const selected = !!focus;
    const linked = focus === c.a || focus === c.b;
    const dispatch = (c.step + 1) * span;
    const delta = ((t - dispatch + cycle * 1.5) % cycle) - cycle * 0.5;
    const lead = c.step === -1 ? 0.85 : 1.42;
    const v = (delta + lead) / (lead + 0.05);
    // A fast circuit test on entry and at each new job. The next wave
    // carries the actual sequence more slowly, one numbered step at a time.
    const prime = (t - 0.155 * (c.step + 1) - Math.abs(c.lane) * 0.055) / 0.37;
    const ignition = !selected && t < 1.55 ? bell(prime, 0.68, 0.69) : 0;
    const active = selected
      ? +linked
      : Math.max(ignition, bell(delta, -0.38, 1.04));
    const pitch = narrow ? 3.9 : 6.3;
    const bright = c.a === hover || c.b === hover;
    const level = selected
      ? linked
        ? 0.92
        : 0.025
      : bright
        ? 0.9
        : 0.08 + 0.66 * active;
    beam(c, 0, 1, narrow ? 1.3 : 1.8, "#caff6a", level);
    if (level > 0.2) {
      beam(c, 0, 1, narrow ? 4 : 8, "#b7ff4d", level * 0.16);
      beam(c, 0, 1, narrow ? 8 : 17, "#abeb43", level * 0.065);
    }
    const f = (t * (0.72 + 0.05 * Math.cos(c.i)) + c.i * 0.273) % 1;
    courier(
      c,
      f,
      selected ? (linked ? 0.92 : 0.04) : 0.37 + active * 0.43,
      0,
      false,
    );
    courier(c, (t * 0.9 + 0.42 + c.i * 0.28) % 1, level * 0.8, pitch, false);
    courier(c, (t * 0.68 + 0.24 + c.i * 0.17) % 1, level * 0.78, -pitch, false);
    if (selected) return;
    if (prime >= 0 && prime < 1.4) {
      courier(c, prime, 1, 0, true);
      courier(c, prime - 0.15, 0.9, pitch, false);
      courier(c, prime - 0.22, 0.75, -pitch, false);
    }
    for (let j = 0; j < 3; j++) {
      const p = v - j * 0.09 - c.lane * 0.037;
      if (p >= 0 && p <= 1.35)
        courier(c, p, j === 0 ? 1 : 0.72, [0, pitch, -pitch][j], true);
    }
    // Narrow pulses arrive in a cluster, then fade from the previous branch.
    if (v > 0 && v < 1.3) {
      const alpha = clamp((1.3 - v) * 4);
      for (let n = 0; n < 19; n++) {
        const d = n / 19,
          p = v - d * 0.42;
        if (p < 0 || p > 1) continue;
        const [x, y] = pos(c, p),
          jitter =
            Math.sin(n * 36.4 + c.i * 5.8) *
            Math.sin(d * 3.14) *
            (narrow ? 8 : 14);
        ctx.fillStyle = "#e1ff9e";
        ctx.globalAlpha = alpha * (1 - d) * 0.86;
        const px = (n % 4 === 0 ? 2 : 1) * (narrow ? 0.8 : 1);
        ctx.fillRect(
          x + (narrow ? jitter : 0),
          y + (narrow ? 0 : jitter),
          px,
          px,
        );
      }
    }
  }
  function station(m, t) {
    const age = (t - m.step * span + cycle) % cycle;
    const arrival = age < 0.95 ? Math.sin((Math.PI * age) / 0.95) : 0;
    const distance = age > cycle - 0.44 ? age - cycle : age;
    let power = focus
      ? +(focus === m.id)
      : smooth((distance + 0.45) / 0.6) * (1 - smooth((distance - 1.21) / 0.9));
    if (!focus && !reduced.matches && t < 1.65)
      power = Math.max(power, 0.88 * bell(t, 0.26 + 0.155 * m.step, 0.2));
    if (hover === m.id) power = 1;
    const powerCode = Math.round(power * 100);
    if (m.power !== powerCode) {
      m.power = powerCode;
      set(m.foot, "opacity", String((m.core ? 0.16 : 0.04) + power * 0.37));
      set(
        m.charge,
        "opacity",
        String((m.core ? 0.56 : 0.14) + power * (m.core ? 0.44 : 0.86)),
      );
      set(m.glow, "opacity", String((m.core ? 0.3 : 0.025) + power * 0.46));
    }
    const lift = (m.core ? 13 : 9) + power * 12 + (focus ? 0 : arrival * 2.8);
    const level = Math.round(lift * 20) / 20;
    if (m.level !== level) {
      m.level = level;
      set(m.deck, "transform", "translate(0 " + -level + ")");
    }
    if (!focus && age < 1.16) {
      const f = age / 1.16,
        r = m.w * (0.32 + 0.55 * (1 - (1 - f) ** 3));
      ctx.globalAlpha = (1 - f) ** 2 * 0.72;
      ctx.strokeStyle = "#daff78";
      ctx.lineWidth = 1.5 * (1 - f) + 0.45;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + 4, r, r * 0.54, 0, 0, TAU);
      ctx.stroke();
      flare(m.x, m.y + 3, m.w * 0.92, (1 - f) ** 3 * 0.75, 0.6);
      for (let i = 0; i < 24; i++) {
        const a = i * 2.39,
          d = m.w * (0.42 + f * (0.17 + 0.22 * Math.cos(i * 0.84) ** 2)),
          x = m.x + Math.cos(a) * d,
          y = m.y + Math.sin(a) * d * 0.56 - 15 * f;
        flare(x, y, m.w * 0.036, (1 - f) ** 2 * 0.86);
      }
    }
  }
  function draw(t) {
    const step = Math.floor(t / span) % stages;
    updateText(step);
    meter.style.strokeDashoffset = 1 - t / cycle;
    ctx.clearRect(-width * 0.1, -height * 0.07, width * 1.2, height * 1.14);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const c of cables) signal(c, t);
    for (const m of Object.values(machines)) station(m, t);
    set(iris, "transform", "rotate(" + (t * 30).toFixed(1) + ")");
    set(mic, "opacity", (0.5 + 0.5 * Math.sin(t * 8) ** 2).toFixed(2));
    const caretAlpha = Math.sin(t * 7) > 0 ? "1" : ".12";
    if (caret.getAttribute("opacity") !== caretAlpha)
      set(caret, "opacity", caretAlpha);
    sound.forEach((p, i) =>
      set(
        p,
        "transform",
        "scale(1 " +
          (0.4 + 0.7 * Math.sin(i * 2.41 + t * 6.5) ** 2).toFixed(2) +
          ")",
      ),
    );
    layers.forEach((p, i) =>
      set(
        p,
        "transform",
        "translate(0 " + (-i * 4 * Math.sin(t * 2.8)).toFixed(1) + ")",
      ),
    );
  }
  function request() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const run = !root.classList.contains("is-paused");
    if (last && run)
      timeline = (timeline + Math.min(now - last, 100) / 1000) % cycle;
    last = now;
    draw(timeline);
    if (run) request();
  }
  function sync() {
    const run = visible && !paused && !document.hidden && !one("dialog[open]");
    root.classList.toggle("is-paused", !run);
    set(toggle, "aria-label", paused ? "继续演示" : "暂停演示");
    toggle.title = paused ? "继续演示" : "暂停演示";
    set(
      playIcon,
      "d",
      paused ? "M16 13L27 20L16 27Z" : "M15 14h3v12h-3zm7 0h3v12h-3z",
    );
    if (raf) cancelAnimationFrame(raf);
    last = raf = 0;
    if (visible && !document.hidden) draw(timeline);
    if (run) request();
  }
  toggle.onclick = () => {
    paused = !paused;
    focus = "";
    sync();
  };
  $(".loom-restart").onclick = () => {
    timeline = 0;
    focus = "";
    paused = false;
    previous = -1;
    sync();
  };
  stack.addEventListener("change", layout);
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    focus = "";
    sync();
  });
  new ResizeObserver(resize).observe(board);
  new IntersectionObserver(
    ([e]) => {
      const threshold = Math.min(
        0.28,
        (innerHeight / Math.max(e.boundingClientRect.height, 1)) * 0.28,
      );
      const active = e.isIntersecting && e.intersectionRatio >= threshold;
      if (visible !== active) {
        visible = active;
        sync();
      }
    },
    { threshold: [0, 0.1, 0.2, 0.28, 0.5] },
  ).observe(board);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("DOMContentLoaded", () =>
    all("dialog").forEach((d) =>
      new MutationObserver(sync).observe(d, {
        attributes: true,
        attributeFilter: ["open"],
      }),
    ),
  );
  layout();
  draw(timeline);
  sync();
})();
