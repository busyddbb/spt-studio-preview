(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const viewport = $("#panorama"),
    canvas = viewport.querySelector("canvas"),
    backup = $("#fallback");
  const ids = [
    30, 35, 25, 29, 83, 26, 70, 59, 88, 97, 60, 28, 64, 34, 92, 78, 27,
  ];
  window.ribbonIds = ids;
  const items = ids.map((id) => SPT_DATA.photos.find((p) => p.id === id)),
    count = items.length;
  const wrap = (i) => ((i % count) + count) % count,
    clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  let gl,
    program,
    scale = 1,
    H,
    W,
    vis = true,
    drag = null,
    dist = 0,
    hover = false,
    position = 0,
    target = 0,
    v = 0,
    last = 0,
    change = 0,
    hold = 0,
    lastName = -1,
    entered = false,
    ready = false,
    started = 0,
    focus = -999,
    dirty = true;
  const strip = $(".filmstrip");
  const thumbs = items.map((item, i) => {
    const b = document.createElement("button");
    const img = new Image();
    img.src = "./img/ribbon-" + item.id + ".jpg";
    img.alt = "";
    b.setAttribute("aria-label", "查看第" + (i + 1) + "幅，" + item.title);
    b.append(img);
    b.onclick = () => {
      const diff = wrap(i - Math.round(position) + 8) - 8;
      target = position = Math.round(position) + diff;
      hold = performance.now() + 6800;
      dirty = true;
    };
    b.onfocus = () => {
      hold = performance.now() + 6800;
    };
    strip.append(b);
    return b;
  });
  function revealThumb(i) {
    thumbs.forEach((b, n) => b.setAttribute("aria-pressed", String(i === n)));
    const b = thumbs[i];
    strip.scrollTo({
      left: b.offsetLeft - (strip.clientWidth - b.clientWidth) / 2,
      behavior: paused || reduce.matches ? "instant" : "smooth",
    });
  }
  const values = {},
    pictures = [];
  function setup() {
    gl = canvas.getContext("webgl", {
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
    });
    if (!gl) throw Error("no WebGL");
    program = gl.createProgram();
    function shader(kind, code) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    shader(
      gl.VERTEX_SHADER,
      `
 attribute vec2 a;varying vec2 uv;
 uniform float offset,scale,gap,arrival;
 void main(){
 float n=offset+(a.x-.5)*(1.-gap);
 float x=n*scale;
 float y=a.y+arrival*.18;
 gl_Position=vec4(x,1.-2.*y,0.,1.);
 uv=a;}`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `
 precision mediump float;varying vec2 uv;uniform sampler2D img;
 uniform vec2 crop;uniform float center,zoom;
 void main(){vec2 t=uv*crop+(1.-crop)*vec2(center,.42);gl_FragColor=texture2D(img,(t-.5)/zoom+.5);}`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error("program");
    gl.useProgram(program);
    const arr = [];
    for (let i = 0; i <= 48; i++) arr.push(i / 48, 0, i / 48, 1);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const key of [
      "offset",
      "scale",
      "gap",
      "arrival",
      "crop",
      "center",
      "zoom",
    ])
      values[key] = gl.getUniformLocation(program, key);
    pictures.forEach((p) => {
      p.tex = null;
      upload(p);
    });
  }
  function upload(p) {
    if (!p.loaded || !gl) return;
    const tex = (p.tex = p.tex || gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.el);
    dirty = true;
  }
  function fallback() {
    document.body.classList.add("no-gpu");
    gl = null;
    canvas.hidden = true;
    backup.hidden = false;
    dirty = true;
  }
  backup.hidden = true;
  try {
    setup();
  } catch {
    fallback();
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fallback();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    try {
      setup();
      canvas.hidden = false;
      backup.hidden = true;
    } catch {
      fallback();
    }
  });
  items.forEach((item, i) => {
    const el = new Image(),
      p = { el, loaded: false, zoom: 1 };
    pictures.push(p);
    el.alt = "";
    el.draggable = false;
    el.onload = () => {
      p.loaded = true;
      try {
        upload(p);
      } catch {
        fallback();
      }
      dirty = true;
    };
    el.onerror = () => {
      if (el.getAttribute("src") !== item.thumb) el.src = item.thumb;
    };
    el.fetchPriority = i <= 2 || i >= count - 2 ? "high" : "low";
    el.src = "./img/ribbon-" + item.id + ".jpg";
    backup.append(el);
  });
  function resize() {
    W = viewport.clientWidth;
    H = viewport.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2, 3380 / W);
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    scale = 2;
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    dirty = true;
  }
  const unit = (name, n) => gl.uniform1f(values[name], n);
  const opening = $(".opening");
  const gutter = () => 0;
  let currentScale = 1;
  function draw(t) {
    const height = H;
    const sc = (currentScale = scale),
      width = (sc * W) / 2;
    if (gl) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      unit("scale", sc);
      unit("gap", gutter() / width);
    }
    let nearest = Math.round(position);
    if (lastName !== nearest) {
      $("#picTitle").textContent = items[wrap(nearest)].title;
      $("#frameIndex").textContent =
        String(wrap(nearest) + 1).padStart(2, "0") + " / " + count;
      revealThumb(wrap(nearest));
      lastName = nearest;
    }
    for (let j = -4; j <= 4; j++) {
      const offset = nearest + j - position,
        idx = wrap(nearest + j),
        pic = pictures[idx],
        item = items[idx];
      const arrival =
        paused || reduce.matches || scrollY > 20
          ? 0
          : Math.pow(
              1 - clamp((t - started - 55 * Math.abs(j)) / 1050, 0, 1),
              4,
            );
      const z = focus === nearest + j && !paused ? 1.025 : 1;
      pic.zoom += (z - pic.zoom) * 0.085;
      if (Math.abs(pic.zoom - z) > 0.001) dirty = true;
      if (!gl) {
        pic.el.style.left =
          W / 2 + (offset - 0.5) * width + gutter() / 2 + "px";
        pic.el.style.width = width - gutter() + "px";
        continue;
      }
      if (!pic.tex || Math.abs(offset * sc) > 1 + sc * 0.5) continue;
      if (Math.abs(offset) < 1.55 && !pic.hires) {
        const image = new Image();
        pic.hires = true;
        image.onload = () => {
          if (!gl || !pic.tex) return;
          gl.bindTexture(gl.TEXTURE_2D, pic.tex);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            image,
          );
          dirty = true;
        };
        image.src = item.src;
      }
      const aspect = (width - gutter()) / height,
        ratio = item.width / item.height;
      unit("offset", offset);
      unit("arrival", arrival);
      unit("zoom", pic.zoom);
      unit(
        "center",
        {
          29: 0.52,
          60: 0.52,
          78: 0.57,
          30: 0.255,
          26: 0.68,
          27: 0.66,
          64: 0.62,
        }[item.id] || 0.5,
      );
      gl.uniform2f(
        values.crop,
        Math.min(1, aspect / ratio),
        Math.min(1, ratio / aspect),
      );
      gl.bindTexture(gl.TEXTURE_2D, pic.tex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 98);
    }
  }
  function tick(t) {
    requestAnimationFrame(tick);
    const dt = Math.min(48, t - last);
    last = t;
    if (!vis || document.hidden || $("dialog[open]")) return;
    if (!entered) {
      started = t;
      change = t + 6200;
      entered = true;
    }
    if (
      !paused &&
      !drag &&
      !hover &&
      !strip.matches(":focus-within") &&
      !(matchMedia("(hover: hover)").matches && strip.matches(":hover")) &&
      t > change &&
      t > hold
    ) {
      target = Math.round(target) + 1;
      change = t + 6800;
    }

    if (!drag) {
      const diff = target - position;
      if (Math.abs(diff) > 0.0001) {
        position += diff * (reduce.matches ? 1 : 1 - Math.exp(-dt / 195));
        dirty = true;
      } else position = target;
    }
    if (dirty || t - started < 1600) {
      dirty = false;
      draw(t);
    }
  }
  function move(n) {
    target = Math.round(target) + n;
    hold = performance.now() + 4800;
    change = hold;
    dirty = true;
    focus = -999;
  }
  function at(e) {
    return Math.round(
      position +
        (((e.clientX - viewport.getBoundingClientRect().left) / W - 0.5) * 2) /
          currentScale,
    );
  }
  function show(i) {
    const b = document.createElement("button");
    b.hidden = true;
    b.dataset.open = items[wrap(i)].id;
    b.dataset.context = "ribbon";
    viewport.append(b);
    b.click();
    b.remove();
    hold = performance.now() + 4800;
  }
  viewport.addEventListener("resetpage", () => {
    target = position = 0;
    hold = performance.now() + 4000;
    dirty = true;
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("header") && nav.classList.contains("open"))
      closeMenu();
  });
  viewport.onpointerdown = (e) => {
    if (e.button !== 0) return;
    viewport.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, p: position, t: e.timeStamp };
    dist = 0;
    v = 0;
    focus = -999;
    dirty = true;
  };
  viewport.onpointermove = (e) => {
    if (!drag) {
      if (e.pointerType === "mouse") {
        focus = at(e);
        dirty = true;
      }
      return;
    }
    const dx = e.clientX - drag.x;
    dist = Math.max(dist, Math.abs(dx));
    const next = drag.p - dx / (W * Math.min(currentScale, 1.55) * 0.5);
    v = (next - position) / Math.max(12, e.timeStamp - drag.t);
    drag.t = e.timeStamp;
    target = position = next;
    dirty = true;
  };
  viewport.onpointerup = (e) => {
    if (!drag) return;
    drag = null;
    if (dist < 5) show(at(e));
    target = Math.round(position + clamp(v * 130, -1.4, 1.4));
    hold = performance.now() + 4500;
    dirty = true;
  };
  viewport.onpointercancel = () => {
    drag = null;
    target = Math.round(position);
    dirty = true;
  };
  viewport.onpointerenter = (e) => {
    if (e.pointerType === "mouse") hover = true;
  };
  viewport.onpointerleave = () => {
    hover = false;
    focus = -999;
    dirty = true;
  };
  viewport.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      if (e.key === "ArrowLeft") move(-1);
      else if (e.key === "ArrowRight") move(1);
      else show(Math.round(position));
    }
  };
  $("#left").onclick = () => move(-1);
  $("#right").onclick = () => move(1);
  $("#motion").addEventListener("click", () => {
    target = position;
    change = performance.now() + 2400;
    dirty = true;
  });
  $("#fullGallery").onclick = () => {
    $('[data-case-filter="all"]').click();
    $("#load-work").click();
  };
  new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe(viewport);
  addEventListener("scroll", () => (dirty = true), { passive: true });
  addEventListener("resize", resize);
  resize();
  new ResizeObserver(resize).observe(opening);
  requestAnimationFrame(tick);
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
        backgroundColor: "#faf9f8",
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
