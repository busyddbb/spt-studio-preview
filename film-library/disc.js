(() => {
  "use strict";
  const films = window.SPT_FILMS,
    stage = document.querySelector("#stage"),
    screen = document.querySelector("#screen"),
    movie = screen.querySelector("video"),
    reduced = matchMedia("(prefers-reduced-motion:reduce)"),
    T = window.THREE;
  const clamp = (n, l, h) => Math.max(l, Math.min(h, n)),
    mix = (a, b, k) => a + (b - a) * k,
    smooth = (x) => {
      x = clamp(x, 0, 1);
      return x * x * (3 - 2 * x);
    },
    pi = Math.PI;
  let active = 3,
    target = 3,
    position = 3,
    selected = -1,
    open = 0,
    hover = -1,
    pointer = null,
    wheelTimer,
    spin = 0,
    speed = 0,
    mouseX = 0,
    mouseY = 0,
    mx = 0,
    my = 0,
    tap = null;
  let renderer,
    camera,
    scene,
    ray,
    fallback,
    frame = 0,
    last = 0,
    width = 1,
    height = 1,
    wide = true,
    viewW = 8,
    viewH = 5,
    started = 0;
  let cases = [],
    hits = [],
    glints = [];
  const note = document.getElementById("film");
  function describe() {
    const f = films[active];
    const state = selected === -1 ? "browse" : "open";
    if (
      stage.dataset.active !== String(active) ||
      stage.dataset.view !== state
    ) {
      stage.dataset.active = String(active);
      stage.dataset.view = state;
      note.textContent =
        active +
        1 +
        " / " +
        films.length +
        "，" +
        f.title +
        "，" +
        f.genre +
        "，" +
        f.duration +
        (selected === -1 ? "，按回车开盒" : "，按回车播放");
      stage.style.setProperty("--wash", f.color + "85");
      if (fallback) {
        fallback.src = "covers/" + f.id + ".webp";
        fallback.alt = f.title;
      }
    }
    request();
  }
  function request() {
    if (!frame && !document.hidden && !screen.open && renderer)
      frame = requestAnimationFrame(draw);
  }
  function focusFilm(i) {
    active = clamp(i, 0, films.length - 1);
    target = active;
    describe();
  }
  function inspect(i) {
    clearTimeout(wheelTimer);
    hover = -1;
    selected = i;
    spin = 0;
    speed = 0;
    focusFilm(i);
  }
  function rack() {
    selected = -1;
    hover = -1;
    speed = 0;
    spin = 0;
    describe();
  }
  function project() {
    const f = films[active];
    screen.setAttribute("aria-label", f.title);
    screen.querySelector("p").textContent = "";
    movie.src = "films/" + f.id + ".mp4";
    movie.poster = "covers/" + f.id + ".webp";
    screen.showModal();
    movie.play().catch(() => {});
  }
  movie.onended = () => screen.close();
  movie.onerror = () => {
    if (screen.open)
      screen.querySelector("p").textContent = "影片载入失败，请关闭后重试。";
  };
  screen.onclose = () => {
    movie.pause();
    movie.removeAttribute("src");
    movie.load();
    last = 0;
    stage.focus({ preventScroll: true });
    rack();
  };
  screen.onclick = (e) => {
    if (e.target === screen) screen.close();
  };
  screen.ontouchstart = (e) => {
    tap = e.touches[0].clientY;
  };
  screen.ontouchend = (e) => {
    if (tap !== null && e.changedTouches[0].clientY - tap > 80) screen.close();
    tap = null;
  };
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
    const object = new T.Mesh(geo, mat);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function rounded(w, h, r) {
    const x = w / 2,
      y = h / 2,
      s = new T.Shape();
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  }
  function texture(w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(6, renderer.capabilities.getMaxAnisotropy());
    const paint = (im) => {
      ctx.save();
      draw(ctx, im);
      ctx.restore();
      map.needsUpdate = true;
      request();
    };
    paint();
    return { map, paint };
  }
  const serial = (i) => "0" + (i + 1);
  function label(f, i) {
    const t = texture(1024, 1024, (c, img) => {
      c.fillStyle = f.color;
      c.fillRect(0, 0, 1024, 1024);
      if (img) {
        const s = Math.min(img.width, img.height);
        c.drawImage(
          img,
          (img.width - s) / 2,
          (img.height - s) / 2,
          s,
          s,
          0,
          0,
          1024,
          1024,
        );
      }
      const shade = c.createLinearGradient(0, 0, 0, 1024);
      shade.addColorStop(0, "#03071544");
      shade.addColorStop(0.25, "#080a1008");
      shade.addColorStop(0.49, "#12182700");
      shade.addColorStop(0.78, "#060c19ad");
      shade.addColorStop(1, "#080c16bc");
      c.fillStyle = shade;
      c.fillRect(0, 0, 1024, 1024);
      c.textAlign = "center";
      c.fillStyle = "#fffff8";
      c.font = '600 58px "PingFang SC",sans-serif';
      c.fillText(f.title, 512, 758, 725);
      c.font = "500 20px Code,monospace";
      c.fillText(
        "SPT  STUDIO     /     VOL. " + serial(i) + "     /     " + f.duration,
        512,
        809,
      );
      c.translate(512, 512);
      c.strokeStyle = "#ffffff90";
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(0, 0, 480, 0, 2 * pi);
      c.stroke();
      c.font = "500 16px Code,monospace";
      const line =
        "S P T   S T U D I O    •    D I G I T A L   C I N E M A    /    " +
        serial(i);
      c.rotate(-line.length * 0.013);
      for (const a of line) {
        c.fillText(a, 0, -451);
        c.rotate(0.026);
      }
    });
    const im = new Image();
    im.onload = () => t.paint(im);
    im.src = "covers/" + (f.id === 270 ? "bay" : f.id) + ".webp";
    return t.map;
  }
  function spine(f, i) {
    return texture(1024, 78, (c) => {
      c.fillStyle = f.color;
      c.fillRect(0, 0, 1024, 78);
      c.fillStyle = "#131a23";
      c.textAlign = "left";
      c.font = "900 48px Forma,Arial";
      c.fillText("SPT", 18, 57);
      c.font = "600 34px sans-serif";
      c.fillText(f.title, 157, 52, 532);
      c.font = "500 25px monospace";
      c.fillText("FILM — " + serial(i), 738, 49);
      for (let a = 0; a < 27; a++) {
        c.fillRect(900 + a * 3.8, 8, a % 3 === 1 ? 2.5 : 1.3, 62);
      }
    }).map;
  }
  // The ribs and catches are molded geometry. Thin spectral highlights roll over the metal as the case turns.
  function spectral(disc) {
    const mat = new T.ShaderMaterial({
      uniforms: { phase: { value: 0 }, foil: { value: disc ? 1 : 0 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p; varying vec3 n; void main(){p=position.xy;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; varying vec3 n; uniform float phase,foil;
 void main(){
 float a=atan(p.y,p.x),r=length(p),b=sin(phase*.73)*.47+n.x*.85+n.y*.58;
 float t=p.x*.47+p.y*.19+b;
 float edge=pow(max(cos(8.*t),0.),28.);
 float glow=pow(max(cos(6.*(t+.13)),0.),6.);
 float angle=a+b*.6;
 vec3 prism=.58+.42*cos(vec3(0.,2.1,4.18)+7.*angle+14.*r);
 float streak=pow(abs(cos(angle*1.99)),14.);
 if(foil>.5){
 float rim=smoothstep(.765,.803,r)+1.-smoothstep(.15,.205,r);
 vec3 col=mix(vec3(.79,.82,.89),prism,.34+.32*streak)+edge*.16+.06*sin(r*676.);
 gl_FragColor=vec4(col,.012+.148*streak+rim*.66+.052*glow);
 }else{
 float sharp=pow(max(cos(7.*t+.53),0.),185.);
 gl_FragColor=vec4(mix(vec3(.86,.93,1.),vec3(1.),edge),.016+.095*edge+.09*glow+.14*sharp);
 }}`,
    });
    glints.push(mat);
    return mat;
  }
  function etching(f, i) {
    // A two-colour silkscreen on the inside of the hinged lid.
    const t = texture(768, 768, (c) => {
      c.fillStyle = "#2e3542";
      c.textAlign = "left";
      c.font = "bold 26px Forma,Arial";
      c.fillText("SPT Studio", 38, 65);
      c.font = "21px Code,monospace";
      c.textAlign = "right";
      c.fillText("DIGITAL  /  " + serial(i), 729, 65);
      c.fillRect(38, 87, 691, 1.45);
      c.textAlign = "left";
      c.font = "bold 314px Forma,Arial";
      c.fillText(serial(i), 25, 396);
      c.fillStyle = "#354150";
      c.font = '600 37px "PingFang SC",sans-serif';
      c.fillText(f.title, 36, 552, 657);
      c.font = '500 21px "PingFang SC",sans-serif';
      c.fillText(f.genre, 38, 606);
      c.textAlign = "right";
      c.font = "24px Code,monospace";
      c.fillText(f.duration, 730, 606);
      c.fillRect(38, 646, 691, 1.45);
      c.textAlign = "left";
      c.font = "18px Code,monospace";
      c.fillText("SPT  /  GUANGZHOU", 38, 710);
      for (let a = 0; a < 55; a++)
        c.fillRect(508 + 4 * a, 676, a % 3 === 1 ? 3 : 1.5, 45);
    });
    return new T.MeshBasicMaterial({
      map: t.map,
      transparent: true,
      side: T.FrontSide,
      depthWrite: false,
    });
  }
  function setup() {
    renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.max(1,2300/innerWidth)));
    renderer.setClearColor(0, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    stage.append(renderer.domElement);
    scene = new T.Scene();
    camera = new T.OrthographicCamera(-4, 4, 2.5, -2.5, 0.1, 65);
    camera.position.z = 20;
    ray = new T.Raycaster();
    scene.add(new T.HemisphereLight(0xf5faff, 0x778599, 1.6));
    for (const [x, y, z, intensity] of [
      [-3, 4, 4, 2.2],
      [4, 1, 2, 1.3],
      [1, -5, 1, 0.8],
    ]) {
      const light = new T.DirectionalLight(0xffffff, intensity);
      light.position.set(x, y, z);
      scene.add(light);
    }
    const steel = new T.MeshStandardMaterial({
        color: 0xc7d0d5,
        metalness: 0.32,
        roughness: 0.22,
      }),
      charcoal = new T.MeshStandardMaterial({
        color: 0x3a424e,
        roughness: 0.38,
        metalness: 0.55,
      }),
      clear = new T.MeshPhongMaterial({
        color: 0xc1d5e5,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        shininess: 100,
        specular: 0xffffff,
      }),
      edge = new T.LineBasicMaterial({
        color: 0x697483,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
      white = new T.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      }),
      glass = spectral(false),
      foil = spectral(true),
      empty = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }),
      album = new T.RingGeometry(0.11, 0.846, 144),
      silver = new T.TorusGeometry(0.851, 0.009, 6, 128),
      hub = new T.RingGeometry(0.08, 0.147, 48),
      center = new T.CylinderGeometry(0.076, 0.076, 0.04, 40),
      tooth = new T.BoxGeometry(0.024, 0.049, 0.014),
      peg = new T.CylinderGeometry(0.027, 0.027, 0.192, 12),
      track = new T.BoxGeometry(0.016, 1.79, 0.018),
      stop = new T.TorusGeometry(0.16, 0.012, 6, 22, pi * 0.86);
    const plate = (w, h) =>
      new T.ExtrudeGeometry(rounded(w, h, 0.034), {
        depth: 0.019,
        bevelThickness: 0.008,
        bevelSize: 0.009,
        bevelSegments: 2,
        curveSegments: 6,
        steps: 1,
      });
    const back = plate(2.1, 1.88),
      cover = plate(1.924, 1.88),
      backEdges = new T.EdgesGeometry(back, 32),
      lidEdges = new T.EdgesGeometry(cover, 32);
    const rim = (parent, geo, mat, z) => {
      let lines = new T.LineSegments(geo, mat);
      lines.position.z = z;
      parent.add(lines);
    };
    const shadowMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 p;void main(){vec2 q=abs(p)-vec2(.84,.73);float d=length(max(q,0.))-.08;gl_FragColor=vec4(.12,.17,.23,.28*exp(-max(d,0.)*4.2));}`,
    });
    const trayShadow = new T.PlaneGeometry(3.8, 3.6);
    for (let i = 0; i < films.length; i++) {
      const f = films[i],
        body = group(scene);
      mesh(body, trayShadow, shadowMat, 0.048, -0.125, -0.15).renderOrder = -2;
      const tray = mesh(body, back, clear, 0, 0, -0.113);
      rim(tray, backEdges, edge, 0);
      rim(tray, backEdges, white, 0.019);
      mesh(
        body,
        new T.BoxGeometry(0.155, 1.858, 0.157),
        charcoal,
        -0.967,
        0,
        -0.013,
      );
      mesh(
        body,
        new T.PlaneGeometry(1.82, 0.13),
        new T.MeshBasicMaterial({ map: spine(f, i) }),
        -0.969,
        0,
        0.076,
      ).rotation.z = pi / 2;
      for (let k = 0; k < 3; k++)
        mesh(body, track, steel, -1.046 + 0.009 * k, 0, 0.077);
      for (const sign of [-1, 1])
        mesh(body, peg, steel, -0.885, sign * 0.73, 0.075);
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          mesh(
            body,
            stop,
            steel,
            0.078 + x * 0.722,
            y * 0.72,
            -0.022,
          ).rotation.z = Math.atan2(y, x) - pi * 0.43;
        }
      const spindle = group(body, 0.08, 0, -0.024);
      mesh(spindle, silver, steel, 0, 0, 0.008);
      mesh(spindle, hub, steel, 0, 0, 0.011);
      mesh(spindle, center, charcoal, 0, 0, 0.026).rotation.x = pi / 2;
      for (let j = 0; j < 14; j++) {
        const a = (j * pi) / 7;
        mesh(
          spindle,
          tooth,
          steel,
          0.092 * Math.cos(a),
          0.092 * Math.sin(a),
          0.051,
        ).rotation.z = a - pi / 2;
      }
      const disc = group(body, 0.08, 0, 0.02);
      mesh(
        disc,
        album,
        new T.MeshBasicMaterial({ map: label(f, i), side: T.DoubleSide }),
      );
      mesh(disc, album, foil, 0, 0, 0.004).renderOrder = 1;
      mesh(disc, new T.TorusGeometry(0.841, 0.006, 5, 112), steel, 0, 0, 0.004);
      mesh(disc, new T.TorusGeometry(0.116, 0.006, 5, 48), steel, 0, 0, 0.007);
      const lid = group(body, -0.879, 0, 0.099);
      const shell = mesh(lid, cover, clear, 0.964, 0, 0);
      rim(shell, lidEdges, edge, 0);
      rim(shell, lidEdges, white, 0.02);
      mesh(
        lid,
        new T.ShapeGeometry(rounded(1.915, 1.868, 0.036)),
        glass,
        0.963,
        0,
        0.023,
      ).renderOrder = 2;
      for (const sign of [-1, 1]) {
        const rail = mesh(lid, track, steel, 0.966, sign * 0.915, -0.024);
        rail.rotation.z = pi / 2;
        rail.scale.set(1.42, 1.04, 2.7);
        for (const x of [0.3, 1.55])
          mesh(
            lid,
            new T.BoxGeometry(0.18, 0.035, 0.045),
            clear,
            x,
            sign * 0.881,
            -0.034,
          );
      }
      const bounds = mesh(body, new T.BoxGeometry(2.12, 1.91, 0.216), empty);
      const platter = mesh(
        disc,
        new T.CircleGeometry(0.85, 64),
        empty,
        0,
        0,
        0.011,
      );
      const leaf = mesh(
        lid,
        new T.PlaneGeometry(1.94, 1.91),
        empty,
        0.963,
        0,
        0.03,
      );
      for (const [obj, type] of [
        [bounds, "box"],
        [platter, "disc"],
        [leaf, "lid"],
      ]) {
        obj.userData = { index: i, type };
        hits.push(obj);
      }
      const insert = mesh(
        lid,
        new T.PlaneGeometry(1.75, 1.75),
        etching(f, i),
        0.962,
        0,
        -0.015,
      );
      insert.rotation.y = pi;
      insert.renderOrder = 3;
      cases.push({ body, disc, lid, insert, hover: 0 });
    }
    renderer.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      flat();
    });
    new ResizeObserver(resize).observe(stage);
    resize();
  }
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    wide = width / height > 1.03;
    const ratio = width / Math.max(height, 1);
    viewH = wide ? Math.max(4.37, 7.25 / ratio) : Math.max(5.0, 3.3 / ratio);
    viewW = ratio * viewH;
    if (renderer) {
      renderer.setSize(width, height, false);
      Object.assign(camera, {
        left: -viewW / 2,
        right: viewW / 2,
        top: viewH / 2,
        bottom: -viewH / 2,
      });
      camera.updateProjectionMatrix();
      request();
    }
  }
  function flat() {
    renderer = null;
    stage.querySelector("canvas")?.remove();
    const box = document.createElement("div");
    box.className = "fallback";
    fallback = new Image();
    box.append(fallback);
    stage.append(box);
    fallback.src = "covers/" + films[active].id + ".webp";
    fallback.alt = films[active].title;
    resize();
    window.addEventListener("resize", resize);
  }
  function draw(now) {
    frame = 0;
    if (!renderer || document.hidden || screen.open) return;
    if (!started) started = now;
    // At rest the table drifts very slowly; reserve full refresh for direct manipulation.
    if (
      !reduced.matches &&
      now - started > 1900 &&
      Math.abs(position - target) < 0.001 &&
      (open === 0 || open === 1) &&
      !pointer &&
      Math.abs(speed) < 0.12 &&
      Math.abs(mx - mouseX) < 0.01 &&
      Math.abs(my - mouseY) < 0.01 &&
      now - last < 32
    ) {
      request();
      return;
    }
    const dt = last ? clamp((now-last)/1000,0.001,0.24) : 0.016;
    last = now;
    const instant = reduced.matches,
      delta = (k) => (instant ? 1 : 1 - Math.exp(-k * dt));
    position = mix(position, target, delta(pointer ? 24 : 9.5));
    mx = mix(mx, mouseX, delta(4));
    my = mix(my, mouseY, delta(4));
    const expanding = selected >= 0;
    open = instant
      ? +expanding
      : clamp(open + (expanding ? 1 : -1) * dt * 1.33, 0, 1);
    const isolate = smooth(open * 1.65),
      unfolding = smooth((open - 0.27) / 0.73),
      lift = smooth((open - 0.57) / 0.43);
    const time = instant ? 0 : (now - started) * 0.001;
    if (!pointer) {
      spin += speed * dt;
      speed *= Math.exp(-3.2 * dt);
      if (Math.abs(speed) < 0.12)
        spin = mix(spin, Math.round(spin / (2 * pi)) * 2 * pi, delta(3.6));
    }
    for (const m of glints)
      m.uniforms.phase.value = time * 0.57 + mx * 1.23 + my * 0.77;
    const center = selected === -1 ? active : selected;
    cases.forEach((a, i) => {
      const d = i - position,
        dist = Math.abs(d),
        current = i === center;
      const motion = instant ? 0 : Math.sin(time * 0.85 + i * 0.55) * 0.032;
      a.hover = mix(a.hover, hover === i && selected < 0 ? 1 : 0, delta(8));
      const front = Math.exp(-d * d * 2.4),
        f = front + 0.44 * a.hover;
      const pose = wide
        ? Math.max(0.86, Math.min(1.22, viewW / 7.35))
        : Math.min(1, viewW / 3.28);
      const enter = instant
        ? 1
        : smooth((time + 0.15 - 0.048 * Math.abs(i - 3)) / 0.94);
      let x = pose * (d * 1.075 + Math.tanh(d) * 0.53),
        yy = pose * (d * 0.476 + Math.tanh(d) * 0.12);
      if (!wide) {
        x = pose * (d * 0.524 + Math.tanh(d) * 0.29);
        yy = pose * (d * 0.96 + Math.tanh(d) * 0.58);
      }
      let z = -d * 1.055 + 0.32 * front,
        scale = pose * (1.018 + f * 0.14 - 0.043 * Math.min(dist, 4));
      let rx = -0.19 + my * 0.082 + motion,
        ry = -0.59 + 0.28 * front + mx * 0.138 + 0.12 * a.hover,
        rz = -0.115 + 0.075 * front + motion * 0.42;
      x += mx * 0.063;
      yy += motion + 0.13 * a.hover + my * 0.052;
      if (current) {
        const size = Math.min(viewH * 0.351, viewW * (wide ? 0.223 : 0.423));
        x = mix(x, (wide ? 0.855 : 0.03) * size * unfolding, isolate);
        yy = mix(yy, motion, isolate);
        z = mix(z, 6, isolate);
        scale = mix(scale, size, isolate);
        rx = mix(rx, -0.08 + my * 0.13, isolate);
        ry = mix(ry, -0.105 + mx * 0.23, isolate);
        rz = mix(rz, -0.034, isolate);
      } else {
        const side = i < center ? -1 : 1;
        x += isolate * side * viewW * 0.79;
        yy += isolate * side * viewH * 0.47;
      }
      a.body.position.set(x + (1 - enter) * 1.35, yy + (1 - enter) * 0.65, z);
      a.body.visible = current || (isolate < 1 && Math.abs(x) < viewW * .5 + 1.8*scale && Math.abs(yy) < viewH * .5 + 1.8*scale);
      a.body.rotation.set(rx, ry - 0.59 * (1 - enter), rz);
      a.body.scale.setScalar(scale);
      a.insert.visible = current && wide && unfolding > 0.58;
      a.insert.material.opacity = 0.78 * smooth((unfolding - 0.58) / 0.42);
      a.lid.rotation.y = current ? -unfolding * (wide ? 2.945 : 1.72) : 0;
      a.disc.position.z = 0.02 + (current ? 0.34 * lift : 0);
      a.disc.rotation.set(
        current ? -0.09 * lift : 0,
        current ? 0.08 * lift : 0,
        current ? spin + 2 * pi * smooth((open - 0.45) / 0.55) : 0,
      );
    });
    renderer.render(scene, camera);
    if (
      !instant ||
      Math.abs(position - target) > 0.002 ||
      Math.abs(speed) > 0.02
    )
      request();
  }
  function pick(e) {
    if (!renderer)
      return e.target.closest(".fallback")
        ? { index: active, type: "disc" }
        : null;
    const bounds = stage.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - bounds.left)) / bounds.width - 1,
        y: 1 - (2 * (e.clientY - bounds.top)) / bounds.height,
      },
      camera,
    );
    return (
      ray
        .intersectObjects(hits, false)
        .find((h) => selected === -1 || h.object.userData.index === selected)
        ?.object.userData || null
    );
  }
  function moveTo(amount) {
    target = clamp(amount, 0, films.length - 1);
    active = Math.round(target);
    describe();
  }
  stage.addEventListener(
    "wheel",
    (e) => {
      if (selected !== -1) return;
      e.preventDefault();
      clearTimeout(wheelTimer);
      hover = -1;
      const amount =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      moveTo(
        target +
          (amount * (e.deltaMode === 1 ? 19 : e.deltaMode === 2 ? height : 1)) /
            240,
      );
      wheelTimer = setTimeout(() => focusFilm(Math.round(target)), 140);
    },
    { passive: false },
  );
  stage.onpointerdown = (e) => {
    if (e.button !== 0 || pointer) return;
    const hit = pick(e);
    clearTimeout(wheelTimer);
    speed = 0;
    pointer = {
      id: e.pointerId,
      start: target,
      x: e.clientX,
      y: e.clientY,
      drag: false,
      hit,
      spin,
      lastX: e.clientX,
      time: e.timeStamp,
    };
    hover = -1;
    if (stage.hasPointerCapture && e.isTrusted)
      stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    const m = pointer;
    if (!reduced.matches) {
      mouseX = (2 * e.clientX) / width - 1;
      mouseY = (2 * e.clientY) / height - 1;
    }
    if (!m) {
      if (e.pointerType === "mouse") {
        const hit = pick(e);
        hover = hit ? hit.index : -1;
        stage.style.cursor = hit
          ? "pointer"
          : selected === -1
            ? "grab"
            : "zoom-out";
        request();
      }
      return;
    }
    if (m.id !== e.pointerId) return;
    const dx = e.clientX - m.x,
      dy = e.clientY - m.y;
    if (Math.hypot(dx, dy) > 6) m.drag = true;
    if (!m.drag) return;
    if (selected < 0) {
      const axis = Math.abs(dx) > Math.abs(dy) ? -dx : dy;
      moveTo(
        m.start + axis / Math.max(96, Math.min(width * 0.2, height * 0.2)),
      );
    } else {
      const k = 7 / Math.max(220, width * 0.42);
      spin = m.spin + dx * k;
      speed = reduced.matches
        ? 0
        : clamp(
            (1000 * k * (e.clientX - m.lastX)) /
              Math.max(8, e.timeStamp - m.time),
            -10,
            10,
          );
      m.lastX = e.clientX;
      m.time = e.timeStamp;
      request();
    }
  };
  stage.onpointerup = (e) => {
    const m = pointer;
    if (!m || m.id !== e.pointerId) return;
    pointer = null;
    const hit = m.hit;
    mouseX = mouseY = 0;
    if (m.drag) {
      if (selected === -1) focusFilm(Math.round(target));
      else if (Math.abs(e.clientY - m.y) > height * 0.18) rack();
      request();
      return;
    }
    if (selected === -1) {
      if (hit) inspect(hit.index);
    } else if (hit && hit.type === "disc") project();
    else rack();
  };
  stage.onpointercancel = () => {
    pointer = null;
    focusFilm(active);
  };
  stage.onpointerleave = () => {
    hover = -1;
    mouseX = mouseY = 0;
    request();
  };
  document.addEventListener("keydown", (e) => {
    if (screen.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (
      [
        "ArrowLeft",
        "ArrowUp",
        "ArrowRight",
        "ArrowDown",
        "Home",
        "End",
      ].includes(e.key)
    ) {
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? films.length - 1
            : clamp(
                active + (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1),
                0,
                films.length - 1,
              );
      if (selected === -1) focusFilm(next);
      else inspect(next);
    } else if (e.key === "Enter" || e.key === " ") {
      if (e.repeat) return;
      selected === -1 ? inspect(active) : project();
    } else if (e.key === "Escape") rack();
    else return;
    e.preventDefault();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (screen.open) movie.pause();
    } else request();
  });
  reduced.addEventListener("change", request);
  try {
    setup();
  } catch (error) {
    console.warn("使用平面唱片视图", error);
    flat();
  }
  describe();
})();
