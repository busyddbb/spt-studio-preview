(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const viewport = $("#panorama"),
    canvas = viewport.querySelector("canvas"),
    backup = $("#fallback");
  const ids = [
    29, 28, 97, 60, 88, 26, 70, 25, 83, 30, 64, 34, 92, 35, 78, 27, 59,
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
 uniform float offset,scale,curve,gap,arrival;
 void main(){
 float n=offset+(a.x-.5)*(1.-gap);
 float x=n*scale;
 float f=x*x;
 float y=mix(.22-.20*f,.92-.015*f,a.y);
 y=mix(.05+.91*a.y,y,curve);
 y+=arrival*(.7+abs(x)*.23);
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
      "curve",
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
    H = opening.clientHeight * 0.9;
    const ratio = Math.min(devicePixelRatio, 2, 3380 / W);
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    scale = W < 720 ? 1.04 : W < 1000 ? 0.61 : 0.414;
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    dirty = true;
  }
  const unit = (name, n) => gl.uniform1f(values[name], n);
  const pin = $(".pin"),
    opening = $(".opening"),
    intro = $(".intro");
  function travel() {
    const span = pin.clientHeight - opening.offsetHeight;
    return !gl || reduce.matches || span < 1 ? 0 : clamp(scrollY / span, 0, 1);
  }
  let currentScale = 1;
  function draw(t) {
    const raw = travel(),
      progress = raw * raw * (3 - 2 * raw);
    const top = (W <= 760 ? 0.46 : 0.41) * (1 - progress);
    intro.style.transform = "translateY(" + -progress * 78 + "%)";
    intro.style.opacity = 1 - clamp(progress * 2, 0, 1);
    intro.style.visibility = progress > 0.53 ? "hidden" : "visible";
    viewport.style.top = top * 100 + "%";
    viewport.style.height = (0.9 - top) * 100 + "%";
    const height = opening.clientHeight * (0.9 - top);
    const sc = (currentScale = scale + (2.02 - scale) * progress ** 1.6),
      width = (sc * W) / 2;
    if (gl) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      unit("scale", sc);
      unit("gap", (Math.max(5, W * 0.007) * (1 - progress)) / width);
      unit("curve", 1 - progress * 0.93);
    }
    let nearest = Math.round(position);
    if (lastName !== nearest) {
      $("#picTitle").textContent = items[wrap(nearest)].title;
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
      const z = !raw && focus === nearest + j && !paused ? 1.065 : 1;
      pic.zoom += (z - pic.zoom) * 0.085;
      if (Math.abs(pic.zoom - z) > 0.001) dirty = true;
      if (!gl) {
        pic.el.style.left = W / 2 + (offset - 0.5) * width + "px";
        pic.el.style.width = width - 7 + "px";
        pic.el.style.transform =
          "translateY(" + -Math.pow(offset * sc, 2) * 10 + "%)";
        continue;
      }
      if (!pic.tex || Math.abs(offset * sc) > 1 + sc * 0.5) continue;
      if (progress > 0.24 && Math.abs(offset) < 0.52 && !pic.hires) {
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
      const aspect =
          (width - Math.max(5, W * 0.007)) /
          (height * (0.7 + 0.17 * (offset * sc) ** 2 + progress * 0.196)),
        ratio = item.width / item.height;
      unit("offset", offset);
      unit("arrival", arrival);
      unit("zoom", pic.zoom);
      unit(
        "center",
        { 29: 0.52, 60: 0.52, 78: 0.57, 30: 0.56, 27: 0.66, 64: 0.62 }[
          item.id
        ] || 0.5,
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
      change = t + 4400;
      entered = true;
    }
    if (
      !paused &&
      (!travel() || travel() > 0.99) &&
      !drag &&
      !hover &&
      t > change &&
      t > hold
    ) {
      target = Math.round(target) + 1;
      change = t + 5400;
    }
    if (travel() > 0.05 && !drag && target % 1 !== 0)
      target = Math.round(target);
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
    return Math.round(position + ((e.clientX / W - 0.5) * 2) / currentScale);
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
  let stage = 0,
    auto = !reduce.matches,
    inFlow = false;
  const toggle = $("#flow-toggle");
  function state(on) {
    auto = on;
    $(".studio").classList.toggle("still", !auto);
    toggle.textContent = auto ? "暂停 Ⅱ" : "继续 ▷";
  }
  state(auto);
  toggle.onclick = () => state(!auto);
  tabs.forEach((b, i) =>
    b.addEventListener("click", () => {
      stage = i;
      state(false);
    }),
  );
  $(".flow-tabs").addEventListener("keydown", () => state(false));
  new IntersectionObserver(([e]) => (inFlow = e.isIntersecting), {
    threshold: 0.48,
  }).observe($(".workflow-window"));
  setInterval(() => {
    if (inFlow && auto && !paused && !document.hidden && !$("dialog[open]")) {
      stage =
        (tabs.findIndex((x) => x.getAttribute("aria-selected") === "true") +
          1) %
        5;
      setStep(stage);
    }
  }, 3900);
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
  const score = q(".score"),
    tracks = q(".tracks");
  function draw() {
    const vertical = matchMedia("(max-width:700px)").matches;
    const box = score.getBoundingClientRect();
    const point = (el) => {
      const r = el.getBoundingClientRect();
      return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
    };
    const [a, b, c, d, e] = tabs.map((t) => point(t.querySelector("i")));
    const curve = ([x, y], [u, v]) =>
      vertical
        ? "C" + [x, (y + v) / 2, u, (y + v) / 2, u, v]
        : "C" + [(x + u) / 2, y, (x + u) / 2, v, u, v];
    let html = "";
    const link = (points, color, end, index) => {
      const id = "stream" + index;
      const path =
        "M" +
        points[0] +
        points
          .slice(1)
          .map((p, i) => curve(points[i], p))
          .join("");
      html +=
        '<defs><linearGradient id="' +
        id +
        '" gradientUnits="userSpaceOnUse" x1="' +
        points[0][0] +
        '" y1="' +
        points[0][1] +
        '" x2="' +
        points.at(-1)[0] +
        '" y2="' +
        points.at(-1)[1] +
        '"><stop stop-color="' +
        color +
        '"/><stop offset="1" stop-color="' +
        end +
        '"/></linearGradient></defs><g class="line line' +
        index +
        '" stroke="url(#' +
        id +
        ')"><path d="' +
        path +
        '"/><path class="pulse" d="' +
        path +
        '" pathLength="100"/></g>';
    };
    link([a, b], "#137aff", "#7952ff", 0);
    link([b, point(q(".audio")), d], "#8957ff", "#ff7253", 1);
    link([b, c, d], "#576bff", "#00bca1", 2);
    link([b, point(q(".captions")), d], "#ce50cf", "#ff9c32", 3);
    link([d, e], "#00bb9a", "#267afa", 4);
    tracks.innerHTML = html;
    q(".flow-tabs").setAttribute(
      "aria-orientation",
      vertical ? "vertical" : "horizontal",
    );
  }
  new ResizeObserver(draw).observe(score);
  draw();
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
