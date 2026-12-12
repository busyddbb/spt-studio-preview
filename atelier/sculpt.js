/* The material is evaluated on a moving 3D surface. The second pass samples it on a glyph grid. */
(() => {
  const host = document.querySelector(".sculpt");
  if (!host) return;
  const canvas = host.querySelector("canvas"),
    keys = host.querySelectorAll("button"),
    night = host.dataset.shape === "night";
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    host.classList.add("no-gl");
    return;
  }
  const T = THREE,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.z = 7.9;
  const glyph = document.createElement("canvas"),
    chars = " .:-+~=i*oax#%@$";
  glyph.width = chars.length * 32;
  glyph.height = 48;
  const ctx = glyph.getContext("2d");
  ctx.font = "bold 41px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "white";
  [...chars].forEach((ch, i) => ctx.fillText(ch, i * 32 + 16, 24));
  const atlas = new T.CanvasTexture(glyph);
  const uniforms = {
    time: { value: 0 },
    night: { value: night ? 1 : 0 },
    morph: { value: 0 },
    pointer: { value: new T.Vector2(0.6, 0.45) },
    res: { value: new T.Vector2() },
    letters: { value: atlas },
  };
  const geometry = night
    ? new T.TorusKnotGeometry(1.18, 0.37, 400, 72, 3, 5)
    : new T.TorusKnotGeometry(1.16, 0.435, 360, 72, 2, 3);
  const piece = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
 varying vec3 N;varying vec3 P;varying vec3 Q;uniform float time;
 void main(){N=normalize(normalMatrix*normal);Q=position;vec4 pos=modelViewMatrix*vec4(position,1.);P=pos.xyz;gl_Position=projectionMatrix*pos;}`,
      fragmentShader: `varying vec3 N;varying vec3 P;varying vec3 Q;uniform float time;uniform float night;
 void main(){
 vec3 n=normalize(N);vec3 v=normalize(-P);vec3 r=reflect(-v,n);
 float f=pow(1.-abs(dot(n,v)),2.1);float t=time*.43;
 float k=r.y*.63+r.x*.32+sin(3.*r.z+t)*.24+Q.x*.14;
 vec3 indigo=mix(vec3(.14,.205,.68),vec3(.025,.05,.18),night);
 vec3 sky=mix(vec3(.49,.78,1.),vec3(.02,.61,1.),night);
 vec3 rose=mix(vec3(1.,.72,.77),vec3(.65,.44,1.),night);
 vec3 c=mix(indigo,sky,smoothstep(-.85,.34,k));
 c=mix(c,vec3(.91,.96,1.),smoothstep(.22,.58,k));
 c=mix(c,rose,smoothstep(.23,.95,r.x+.23*Q.y+sin(t)*.22)*.94);
 float stripe=r.y+sin(r.x*3.+Q.y*.5+t)*.3+r.z*.25;
 c=mix(c,vec3(.03,.05,.28),.67*exp(-abs(stripe+.37)*9.));
 c+=vec3(.54,.54,.55)*exp(-abs(stripe+.17)*15.);
 c+=vec3(.44,.34,.28)*exp(-abs(stripe-.5)*19.);
 c=mix(c,vec3(.65,.93,1.),f*.84);
 c+=.44*pow(1.-abs(dot(n,v)),12.);
 c+=vec3(.35,.21,.06)*exp(-abs(r.z+.48+Q.y*.11)*18.);
 c*=.88+.12*smoothstep(-1.95,1.4,Q.z);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  scene.add(piece);
  const texture = new T.WebGLRenderTarget(960, 820, { depthBuffer: true });
  uniforms.art = { value: texture.texture };
  const quad = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        vertexShader:
          "varying vec2 st;void main(){st=uv;gl_Position=vec4(position,1.);}",
        fragmentShader: `varying vec2 st;uniform sampler2D art;uniform sampler2D letters;uniform vec2 res;uniform vec2 pointer;uniform float morph;uniform float time;uniform float night;
void main(){
 vec2 grid=res/vec2(6.6,9.2);
 vec2 pix=st*grid;
 vec4 image=texture2D(art,st);
 vec2 uv=(floor(pix)+.5)/grid;
 vec4 block=texture2D(art,uv);
 float light=dot(block.rgb,vec3(.25,.55,.2));
 float key=mix(1.-light*.76,.24+light*.72,night);
 float ch=clamp(floor(16.*key),1.,15.);
 vec2 pos=fract(pix);
 float ink=texture2D(letters,vec2((ch+pos.x)/16.,pos.y)).a;
 float d=length((st-pointer)*vec2(res.x/res.y,1.));
 float m=max(morph,(1.-smoothstep(.05,.23,d))*.95);
 float scan=sin(uv.x*6.+uv.y*3.7+time*.87);
 m=max(m,(1.-smoothstep(.04,.39,abs(scan)))*.69);m=mix(m,m*(.32+.68*smoothstep(-.85,.55,scan)),night);
 vec3 type=mix(block.rgb*vec3(.39,.46,.87),block.rgb*1.32+vec3(.13,.13,.17),night);
 gl_FragColor=mix(image,vec4(type,block.a*(ink*.94+.055)),m);
}`,
      }),
    ),
  );
  let active = true,
    paused = matchMedia("(prefers-reduced-motion:reduce)").matches,
    ascii = night,
    clock = 0,
    last = 0,
    raf = 0,
    x = 0,
    y = 0,
    w = 0,
    h = 0;
  function size() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(1.75, devicePixelRatio, 1350 / Math.max(w, h));
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    texture.setSize(canvas.width, canvas.height);
    uniforms.res.value.set(w, h);
    camera.aspect = w / h;
    camera.position.z = (night ? 7.85 : 7.9) / Math.min(1, w / h);
    camera.updateProjectionMatrix();
    draw();
  }
  function draw() {
    piece.rotation.set(
      0.26 + Math.sin(clock * 0.36) * 0.19 + y,
      0.19 + Math.cos(clock * 0.31) * 0.38 + x,
      clock * 0.137 - 0.47,
    );
    uniforms.time.value = clock;
    renderer.setRenderTarget(texture);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quad, eye);
  }
  function loop(t) {
    raf = 0;
    if (!active || paused || document.hidden) return;
    if (t - last >= 38) {
      clock += Math.min(0.06, (t - last) / 1000);
      last = t;
      uniforms.morph.value += (Number(ascii) - uniforms.morph.value) * 0.15;
      draw();
    }
    start();
  }
  function start() {
    if (!raf && !paused && active && !document.hidden)
      raf = requestAnimationFrame(loop);
  }
  function state() {
    keys[0].setAttribute("aria-pressed", !ascii);
    keys[1].setAttribute("aria-pressed", ascii);
    keys[2].textContent = paused ? "▶" : "Ⅱ";
    keys[2].setAttribute("aria-label", paused ? "继续动画" : "暂停动画");
    if (paused) {
      uniforms.morph.value = Number(ascii);
      draw();
    }
    start();
  }
  keys[0].onclick = () => {
    ascii = false;
    state();
  };
  keys[1].onclick = () => {
    ascii = true;
    state();
  };
  keys[2].onclick = () => {
    paused = !paused;
    state();
  };
  canvas.onpointermove = (e) => {
    if (paused) return;
    const a = e.offsetX / w,
      b = 1 - e.offsetY / h;
    uniforms.pointer.value.set(a, b);
    x = (a - 0.5) * 0.38;
    y = (b - 0.5) * 0.32;
  };
  canvas.onpointerleave = () => uniforms.pointer.value.set(-1, -1);
  uniforms.morph.value = Number(ascii);
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting;
    start();
  }).observe(host);
  document.addEventListener("visibilitychange", start);
  size();
  state();
})();
