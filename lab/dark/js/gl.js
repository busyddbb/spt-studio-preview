// 暗场的 WebGL 层：入口和服务屏的点阵背景、片云、弯曲片墙
import * as THREE from './vendor/three.module.min.js';

const HASH = `float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`;

const BG_VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`;
const BG_FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uA,uB;uniform float uMix,uAspA,uAspB,uZoomA,uZoomB,uGrayA,uGrayB;uniform vec2 uPanA,uPanB;
uniform vec2 uRes;uniform float uTime,uCell,uDim,uResolve,uShimmer,uWarm,uDiss,uHT;
${HASH}
float bayer2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
vec2 cover(vec2 uv,float ta,float z,vec2 pan){float sa=uRes.x/uRes.y;vec2 s=vec2(1.);if(sa>ta)s.y=ta/sa;else s.x=sa/ta;return (uv-.5)*s/z+.5+pan;}
vec3 img(vec2 uv){
  vec3 a=texture2D(uA,cover(uv,uAspA,uZoomA,uPanA)).rgb;a=mix(a,vec3(dot(a,vec3(.299,.587,.114))),uGrayA);
  vec3 b=texture2D(uB,cover(uv,uAspB,uZoomB,uPanB)).rgb;b=mix(b,vec3(dot(b,vec3(.299,.587,.114))),uGrayB);
  vec3 c=mix(a,b,uMix);float L=dot(c,vec3(.299,.587,.114));return mix(c,vec3(L)*vec3(1.1,.97,.82),uWarm);}
void main(){
  vec2 px=vUv*uRes;
  float rs=clamp(uResolve,0.,1.);
  float cell=uCell*mix(7.,1.,smoothstep(0.,.85,rs))*(1.+2.2*uDiss);
  vec2 c=floor(px/cell);vec2 cc=(c+.5)*cell/uRes;
  vec3 col=img(cc)*uDim;
  vec3 full=img(vUv)*uDim;
  float l=dot(col,vec3(.299,.587,.114));
  vec2 f=fract(px/cell)-.5;float d=max(abs(f.x),abs(f.y))*.55+length(f)*.45;
  float r=sqrt(clamp(l*2.4,0.,1.))*.6+.06;
  float dm=1.-smoothstep(r-.1,r+.03,d);
  vec3 ht=mix(col*.2,col*1.4,dm);
  vec3 o=mix(full,ht,uHT);
  // 彩色点阵闪烁：一片片显出又散掉
  float field=sin(c.x*.035+uTime*.55)*sin(c.y*.05-uTime*.4)+.6*sin((c.x-c.y)*.018+uTime*.27);
  float h=hash(c+floor(uTime*7.));
  float on=h<(uShimmer*smoothstep(.35,1.45,field)+uDiss*.45)?1.:0.;
  vec3 q=step(vec3(bayer4(c)),col*2.6);
  o=mix(o,q*.55+col*.4,on*dm*(.3+.7*uHT));
  // 进场：像素块随机点亮
  float rv=hash(c*1.37+3.1);
  o*=smoothstep(rv-.08,rv,rs*1.12);
  gl_FragColor=vec4(o,1.);
}`;

const PLANE_FS = `precision highp float;
varying vec2 vUv;varying float vShade;
uniform sampler2D uTex,uLabel;uniform float uTexAsp,uRad,uBright,uResolve,uSeed,uHasLabel;uniform vec4 uCrop;uniform vec2 uSize;
${HASH}
float sdr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 p=(vUv-.5)*uSize;float d=sdr(p,uSize*.5,uRad);float a=1.-smoothstep(-1.2,.4,d);
  if(a<=0.)discard;
  float pa=uSize.x/uSize.y;vec2 s=vec2(1.);if(pa>uTexAsp)s.y=uTexAsp/pa;else s.x=pa/uTexAsp;
  vec2 uv=(vUv-.5)*s+.5;
  float rs=clamp(uResolve,0.,1.);
  if(rs<.999){float n=mix(5.,120.,rs*rs);vec2 g=vec2(n,n/pa);uv=(floor(uv*g)+.5)/g;}
  vec3 c=texture2D(uTex,uCrop.xy+uv*uCrop.zw).rgb;
  if(uHasLabel>.5){vec4 L=texture2D(uLabel,vUv);c=mix(c,L.rgb,L.a);}
  if(rs<.999){vec2 cl=floor(vUv*vec2(26.,26./pa));float hv=hash(cl+uSeed);c*=smoothstep(hv-.1,hv,rs*1.15);}
  c*=uBright*vShade;
  gl_FragColor=vec4(c,a);
}`;

const CLOUD_VS = `varying vec2 vUv;varying float vShade;uniform vec2 uSize;uniform float uNear,uFar;
void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position.xy*uSize,0.,1.);float dp=-mv.z;
vShade=1.-smoothstep(uNear,uFar,dp)*.82;gl_Position=projectionMatrix*mv;}`;

const GRID_VS = `varying vec2 vUv;varying float vShade;uniform vec2 uSize,uCenter;uniform float uBend,uRmax;
void main(){vUv=uv;vec3 p=vec3(position.xy*uSize+uCenter,0.);float r2=dot(p.xy,p.xy);p.z=-uBend*r2;
vShade=1.-smoothstep(uRmax*.25,uRmax*1.05,sqrt(r2))*.7;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

export async function createGL(canvas, cfg) {
  const { films, stills, introStills, entryImages, entryLook, sections, onTileClick, rm, phone, onLost } = cfg;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no webgl');
  renderer.setClearColor(0x000000, 0);
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  let PR = DPR;
  renderer.setPixelRatio(PR);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; current = null; Object.values(vids).forEach(o => o.v.pause()); onLost && onLost(); });

  // ---------- 贴图 ----------
  const loader = new THREE.TextureLoader();
  const tex = {};
  const urls = stills.map(k => [k, `media/stills/${k}.webp`]).concat(entryImages.flatMap(e => [[e.wide, e.wide], [e.tall, e.tall]]));
  await Promise.all(urls.map(([k, url]) => tex[k] ? null : new Promise(res => {
    tex[k] = null;
    loader.load(url, t => { t.anisotropy = 4; tex[k] = t; res(); }, undefined, () => res());
  })));
  const asp = k => tex[k] && tex[k].image ? tex[k].image.width / tex[k].image.height : 16 / 9;

  // 7 秒片段，用到才建
  const vids = {};
  function vid(f) {
    if (vids[f.clip]) return vids[f.clip];
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('preload', 'metadata');
    v.poster = `media/stills/${f.stills[0]}.webp`;
    v.src = `media/clips/${f.clip}.mp4`;
    const t = new THREE.VideoTexture(v);
    const o = { v, t, ready: false, want: false };
    v.addEventListener('loadeddata', () => { o.ready = true; });
    vids[f.clip] = o; return o;
  }
  const clipAsp = f => f.portrait ? 9 / 16 : (f.clipAsp || 16 / 9);
  const clipCrop = f => f.letterbox ? new THREE.Vector4(.13, .13, .74, .74) : new THREE.Vector4(0, 0, 1, 1);
  const NOCROP = () => new THREE.Vector4(0, 0, 1, 1);

  const shared = { uResolve: { value: 1 }, uTime: { value: 0 } };
  let W = 1, H = 1, D = 1;

  // ---------- 背景（入口 / 服务） ----------
  function bgScene(listSrc, opts) {
    const getList = () => typeof listSrc === 'function' ? listSrc() : listSrc;
    let list = getList();
    const scene = new THREE.Scene(); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const u = {
      uA: { value: tex[list[0]] }, uB: { value: tex[list[1 % list.length]] }, uMix: { value: 0 },
      uAspA: { value: asp(list[0]) }, uAspB: { value: asp(list[1 % list.length]) },
      uZoomA: { value: 1 }, uZoomB: { value: 1 }, uGrayA: { value: 0 }, uGrayB: { value: 0 },
      uPanA: { value: new THREE.Vector2() }, uPanB: { value: new THREE.Vector2() },
      uRes: { value: new THREE.Vector2(1, 1) }, uTime: shared.uTime, uCell: { value: 4 }, uDim: { value: opts.dim }, uWarm: { value: opts.warm || 0 }, uDiss: { value: 0 }, uHT: { value: opts.ht == null ? .86 : opts.ht },
      uResolve: shared.uResolve, uShimmer: { value: rm ? 0 : opts.shimmer },
    };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: BG_VS, fragmentShader: BG_FS, uniforms: u, depthTest: false }));
    m.frustumCulled = false; scene.add(m);
    const st = { i: 0, t0: 0 };
    return {
      scene, cam, u,
      resize() { u.uRes.value.set(W * PR, H * PR); u.uCell.value = Math.max(3, Math.round((W < 720 ? 3.5 : 4.5) * PR)); },
      update(t, dt) {
        list = getList();
        if (list.length < 2) { u.uA.value = tex[list[0]]; u.uAspA.value = asp(list[0]); u.uMix.value = 0; u.uDiss.value = 0; u.uZoomA.value = 1.02 + (rm ? 0 : .02 * Math.sin(t * .05)); return; }
        const per = opts.per, fade = opts.fade || 1.6;
        const k = t / per; const i = Math.floor(k); const fr = (k - i) * per;
        if (i !== st.i) { st.i = i; }
        const a = list[i % list.length], b = list[(i + 1) % list.length];
        u.uA.value = tex[a]; u.uAspA.value = asp(a); u.uB.value = tex[b]; u.uAspB.value = asp(b);
        u.uGrayA.value = opts.gray && (i % 2) ? 1 : 0; u.uGrayB.value = opts.gray && ((i + 1) % 2) ? 1 : 0;
        u.uMix.value = fr > per - fade ? THREE.MathUtils.smootherstep(fr, per - fade, per) : 0;
        u.uDiss.value = rm ? 0 : Math.sin(Math.PI * u.uMix.value);
        const zk = opts.zoom == null ? .1 : opts.zoom, z0 = opts.zoom == null ? 1.04 : 1;
        u.uZoomA.value = z0 + zk * (fr / per); u.uZoomB.value = z0;
        const pk = opts.zoom == null ? 1 : 0;
        u.uPanA.value.set(pk * .02 * Math.sin(i * 1.7) * (fr / per), pk * .015 * Math.cos(i * 2.3) * (fr / per));
      },
    };
  }
  // 竖屏用 tall 版
  const entry = bgScene(() => entryImages.map(e => (H > W && tex[e.tall]) ? e.tall : e.wide), Object.assign({ per: 8, fade: 1.5 }, entryLook));
  const intro = bgScene(introStills, { dim: .34, shimmer: .1, per: 5.5, gray: true });

  // ---------- 片云 ----------
  const cloud = (() => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(35, 1, 10, 20000);
    const group = new THREE.Group(); scene.add(group);
    const geo = new THREE.PlaneGeometry(1, 1);
    const pool = [];
    films.forEach((f, fi) => f.stills.forEach((s, si) => pool.push({ f, s, k: si * 10 + fi })));
    pool.sort((a, b) => a.k - b.k);
    let rnd = 7;
    const rng = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    const items = [];
    const N = phone ? 12 : 24;
    const ARS = [3 / 4, 4 / 5, 1, 4 / 3, 16 / 10, 3 / 4];
    for (let i = 0; i < N; i++) {
      const p = pool[i % pool.length];
      const portrait = p.f.portrait;
      const ar = portrait ? 9 / 16 : ARS[i % ARS.length];
      const u = {
        uTex: { value: tex[p.s] }, uLabel: { value: null }, uHasLabel: { value: 0 }, uTexAsp: { value: asp(p.s) }, uCrop: { value: NOCROP() },
        uSize: { value: new THREE.Vector2(1, 1) }, uRad: { value: 10 }, uBright: { value: 1 }, uResolve: shared.uResolve, uSeed: { value: i * 3.7 },
        uNear: { value: 1 }, uFar: { value: 2 },
      };
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: CLOUD_VS, fragmentShader: PLANE_FS, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      const it = { m, u, ar, f: p.f, base: { x: rng() * 2 - 1, y: rng() * 2 - 1, z: rng(), w: rng(), ry: rng() * 2 - 1, rx: rng() * 2 - 1, ph: rng() * 6.28 } };
      if (i % 5 === 2) it.base.ry = it.base.ry > 0 ? 1.38 : -1.38; // 近乎侧对
      items.push(it); group.add(m);
    }
    const st = { rotY: 0, rotX: 0, vY: 0, vX: 0, px: 0, py: 0, cx: 0, cy: 0, drag: false, auto: 0 };
    let near = [];
    function layout() {
      const sc = W < 720 ? .62 : Math.min(1.15, W / 1440 + .1);
      items.forEach(it => {
        const b = it.base;
        let x = b.x * W * .78, y = b.y * H * .66, z = -1500 + b.z * 1750;
        if (Math.abs(x) < W * .2 && Math.abs(y) < H * .17 && z > -700) { x += Math.sign(x || 1) * W * .22; }
        const w = (150 + b.w * 190) * sc;
        it.w = w; it.h = w / it.ar;
        if (it.f.portrait && it.w > 230 * sc) { it.w = 200 * sc; it.h = it.w / it.ar; }
        it.pos = { x, y, z };
        it.u.uSize.value.set(it.w, it.h); it.m.scale.set(1, 1, 1);
        it.m.position.set(x, y, z);
        it.m.rotation.set(b.rx * .22, b.ry * 1.05, (b.w - .5) * .08);
        it.u.uNear.value = D * .7; it.u.uFar.value = D + 1700;
      });
      // 最近的几张换成活动片段
      near = items.slice().sort((a, b) => b.pos.z - a.pos.z).slice(0, phone ? 1 : 5);
    }
    return {
      scene, cam, items, st,
      resize() { cam.aspect = W / H; cam.fov = 35; cam.position.set(0, 0, D); cam.updateProjectionMatrix(); layout(); },
      setVideos(on) {
        near.forEach(it => {
          const o = vid(it.f); o.want = on;
          if (on && o.ready) { it.u.uTex.value = o.t; it.u.uTexAsp.value = clipAsp(it.f); it.u.uCrop.value = clipCrop(it.f); }
        });
      },
      update(t, dt, moving) {
        near.forEach(it => { const o = vids[it.f.clip]; if (o && o.want && o.ready && it.u.uTex.value !== o.t) { it.u.uTex.value = o.t; it.u.uTexAsp.value = clipAsp(it.f); it.u.uCrop.value = clipCrop(it.f); } });
        if (!st.drag) { st.rotY += st.vY; st.rotX += st.vX; st.vY *= .94; st.vX *= .94; if (moving) st.rotY += dt * .018; }
        st.rotX = Math.max(-.35, Math.min(.35, st.rotX)); if (!st.drag) st.rotX *= .985;
        group.rotation.y = st.rotY; group.rotation.x = st.rotX;
        items.forEach(it => { if (moving) it.m.position.y = it.pos.y + Math.sin(t * .35 + it.base.ph) * 10; });
        st.cx += (st.px * 70 - st.cx) * .05; st.cy += (st.py * 45 - st.cy) * .05;
        cam.position.set(st.cx, -st.cy, D); cam.lookAt(0, 0, -300);
      },
    };
  })();

  // ---------- 片墙 ----------
  const grid = (() => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(35, 1, 10, 20000);
    const geo = new THREE.PlaneGeometry(1, 1, 24, 24);
    const st = { ox: 0, oy: 0, vx: 0, vy: 0, drag: false, tw: 400, th: 450, gap: 14, cols: 0, rows: 0, bend: 0, Rmax: 1, hover: null, active: null, settled: 0 };
    let tiles = [];
    const labels = [];
    function makeLabel(f) {
      const k = phone ? 1.5 : 2, w = Math.round(st.tw * k), h = Math.round(st.th * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, h * .55, 0, h); gr.addColorStop(0, 'rgba(10,8,6,0)'); gr.addColorStop(1, 'rgba(10,8,6,.62)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const pad = Math.max(12, st.tw * .04) * k;
      const fs = Math.max(15, Math.min(24, st.tw * .05)) * k;
      g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
      g.font = `600 ${fs}px "Inter Tight","PingFang SC","Hiragino Sans GB",sans-serif`;
      try { g.letterSpacing = `${-fs * .03}px`; } catch (e) {}
      g.fillText(f.title, pad, h - pad);
      const ms = Math.max(8.5, Math.min(10.5, st.tw * .024)) * k;
      g.font = `500 ${ms}px "JetBrains Mono","PingFang SC",monospace`;
      try { g.letterSpacing = '0px'; } catch (e) {}
      g.textAlign = 'right'; g.fillStyle = 'rgba(243,239,232,.78)';
      g.fillText(f.type, w - pad, h - pad - ms * 1.25);
      g.fillText(f.len, w - pad, h - pad);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
    }
    function build() {
      tiles.forEach(t => { scene.remove(t.m); t.m.material.dispose(); });
      labels.forEach(l => l && l.dispose()); labels.length = 0;
      const mob = W < 720;
      st.tw = mob ? Math.round(W * .64) : Math.round(Math.min(470, Math.max(300, W * .33)));
      st.th = Math.round(st.tw * 1.12); st.gap = mob ? 10 : 14;
      films.forEach((f, i) => { labels[i] = makeLabel(f); });
      const cw = st.tw + st.gap, ch = st.th + st.gap;
      st.cols = Math.ceil(W / cw) + 3; st.rows = Math.ceil(H / ch) + 3;
      if (st.cols % 2 === 0) st.cols++; if (st.rows % 2 === 0) st.rows++;
      tiles = [];
      for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
        const u = {
          uTex: { value: null }, uLabel: { value: null }, uHasLabel: { value: 1 }, uTexAsp: { value: 1 }, uCrop: { value: NOCROP() },
          uSize: { value: new THREE.Vector2(st.tw, st.th) }, uCenter: { value: new THREE.Vector2() }, uRad: { value: mob ? 12 : 16 },
          uBright: { value: .5 }, uResolve: shared.uResolve, uSeed: { value: (r * 31 + c) * 1.3 }, uBend: { value: 0 }, uRmax: { value: 1 },
        };
        const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: GRID_VS, fragmentShader: PLANE_FS, uniforms: u, transparent: true, depthWrite: false }));
        m.frustumCulled = false; scene.add(m);
        tiles.push({ m, u, c: c - (st.cols >> 1), r: r - (st.rows >> 1), b: .5, gi: 0, gj: 0, fi: 0, x: 0, y: 0 });
      }
      st.Rmax = Math.hypot(W, H) / 2;
      st.bend = (mob ? .2 : .3) * D / (st.Rmax * st.Rmax);
      st.ox = Math.round(st.ox / cw) * cw; st.oy = Math.round(st.oy / ch) * ch;
    }
    const mod = (a, n) => ((a % n) + n) % n;
    const v3 = new THREE.Vector3();
    function proj(x, y) { v3.set(x, y, -st.bend * (x * x + y * y)).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
    function pick(sx, sy) {
      let best = null;
      for (const t of tiles) {
        const hw = st.tw / 2, hh = st.th / 2;
        const pts = [proj(t.x - hw, t.y - hh), proj(t.x + hw, t.y - hh), proj(t.x - hw, t.y + hh), proj(t.x + hw, t.y + hh), proj(t.x, t.y - hh), proj(t.x, t.y + hh)];
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        if (sx >= Math.min(...xs) && sx <= Math.max(...xs) && sy >= Math.min(...ys) && sy <= Math.max(...ys)) {
          const d = Math.hypot(t.x, t.y); if (!best || d < best.d) best = { t, d };
        }
      }
      return best && best.t;
    }
    return {
      scene, cam, st, pick: (x, y) => pick(x, y),
      resize() { cam.aspect = W / H; cam.position.set(0, 0, D); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); build(); },
      update(t, dt, moving, videoOn) {
        const cw = st.tw + st.gap, ch = st.th + st.gap;
        if (!st.drag) {
          st.ox += st.vx; st.oy += st.vy; st.vx *= .93; st.vy *= .93;
          if (Math.abs(st.vx) + Math.abs(st.vy) < .6) {
            st.ox += (Math.round(st.ox / cw) * cw - st.ox) * .07; st.oy += (Math.round(st.oy / ch) * ch - st.oy) * .07;
          }
        }
        const spanX = st.cols * cw, spanY = st.rows * ch;
        const speed = Math.abs(st.vx) + Math.abs(st.vy);
        st.settled = (!st.drag && speed < .8) ? st.settled + dt : 0;
        let center = null, cd = 1e9;
        for (const tl of tiles) {
          let x = tl.c * cw + st.ox; x = mod(x + spanX / 2, spanX) - spanX / 2;
          let y = tl.r * ch + st.oy; y = mod(y + spanY / 2, spanY) - spanY / 2;
          tl.gi = Math.round((x - st.ox) / cw); tl.gj = Math.round((y - st.oy) / ch);
          tl.x = x; tl.y = -y;
          tl.fi = mod(tl.gi + tl.gj * 3, films.length);
          const d = Math.hypot(x, y); if (d < cd) { cd = d; center = tl; }
        }
        const target = st.hover || (st.settled > .25 ? center : null);
        st.active = target;
        for (const tl of tiles) {
          const f = films[tl.fi];
          const sk = f.stills[mod(Math.floor(tl.gi / films.length) + tl.gj, f.stills.length)];
          const isAct = videoOn && tl === target;
          const o = isAct ? vid(f) : null;
          if (o) o.want = true;
          if (o && o.ready) { tl.u.uTex.value = o.t; tl.u.uTexAsp.value = clipAsp(f); tl.u.uCrop.value.copy(clipCrop(f)); }
          else { tl.u.uTex.value = tex[sk] || tex[f.stills[0]]; tl.u.uTexAsp.value = asp(sk); tl.u.uCrop.value.set(0, 0, 1, 1); }
          tl.u.uLabel.value = labels[tl.fi];
          const tb = tl === center ? 1 : (tl === st.hover ? .85 : .5);
          tl.b += (tb - tl.b) * Math.min(1, dt * 6);
          tl.u.uBright.value = tl.b;
          tl.u.uCenter.value.set(tl.x, tl.y); tl.u.uBend.value = st.bend; tl.u.uRmax.value = st.Rmax;
        }
      },
    };
  })();

  // ---------- 尺寸 ----------
  function resize() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    D = (H / 2) / Math.tan(THREE.MathUtils.degToRad(35 / 2));
    renderer.setSize(W, H, false);
    entry.resize(); intro.resize(); cloud.resize(); grid.resize();
    dirty = true;
  }

  // ---------- 输入：片云拖转、片墙拖动 ----------
  const edgeTouch = e => { if (e.pointerType !== 'touch') return false; const r = canvas.getBoundingClientRect(); const k = (e.clientY - r.top) / r.height; return k < .18 || k > .82; };
  const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  (function cloudInput() {
    const el = sections.cloud; let last = null, id = null;
    el.addEventListener('pointerdown', e => { if (e.button || edgeTouch(e)) return; id = e.pointerId; last = [e.clientX, e.clientY]; cloud.st.drag = true; el.setPointerCapture(id); });
    el.addEventListener('pointermove', e => {
      const [x, y] = local(e); cloud.st.px = x / W * 2 - 1; cloud.st.py = y / H * 2 - 1;
      if (cloud.st.drag && e.pointerId === id) {
        const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
        cloud.st.vY = dx * .0035; cloud.st.vX = dy * .002; cloud.st.rotY += cloud.st.vY; cloud.st.rotX += cloud.st.vX; dirty = true;
      } else if (paused) dirty = true;
    });
    const up = () => { cloud.st.drag = false; id = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  })();
  (function gridInput() {
    const el = sections.works; let last = null, start = null, id = null, moved = 0, lt = 0;
    el.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('button') || edgeTouch(e)) return;
      id = e.pointerId; last = start = [e.clientX, e.clientY]; moved = 0; lt = performance.now();
      grid.st.drag = true; grid.st.vx = grid.st.vy = 0; grid.st.hover = null; el.classList.add('drag'); el.setPointerCapture(id);
    });
    el.addEventListener('pointermove', e => {
      if (grid.st.drag && e.pointerId === id) {
        const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
        moved = Math.max(moved, Math.hypot(e.clientX - start[0], e.clientY - start[1]));
        const k = 1.25; grid.st.ox += dx * k; grid.st.oy += dy * k;
        const now = performance.now(), dtm = Math.max(8, now - lt); lt = now;
        grid.st.vx = dx * k * 16 / dtm; grid.st.vy = dy * k * 16 / dtm; dirty = true;
      } else if (e.pointerType === 'mouse' && !e.target.closest('button')) {
        const [x, y] = local(e); const t = grid.pick(x, y); if (t !== grid.st.hover) { grid.st.hover = t; dirty = true; }
      }
    });
    const up = e => {
      if (!grid.st.drag || e.pointerId !== id) return;
      grid.st.drag = false; el.classList.remove('drag');
      if (moved < 6) { const [x, y] = local(e); const t = grid.pick(x, y); if (t) onTileClick(films[t.fi], el); grid.st.vx = grid.st.vy = 0; }
      id = null;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', e => { grid.st.drag = false; el.classList.remove('drag'); });
    el.addEventListener('pointerleave', () => { if (!grid.st.drag) grid.st.hover = null; });
    el.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { grid.st.ox -= e.deltaX; dirty = true; } }, { passive: true });
  })();

  // ---------- 循环 ----------
  let current = null, raf = 0, last = 0, time = 0, paused = false, dirty = true, resolveT = 1, hidden = false, lost = false;
  const SC = { enter: entry, intro, cloud, works: grid };
  function syncVideos() {
    Object.values(vids).forEach(o => o.want = false);
    if (!paused && !hidden) {
      if (current === 'cloud') cloud.setVideos(true);
      if (current === 'works' && grid.st.active) vid(films[grid.st.active.fi]).want = true;
    }
    Object.values(vids).forEach(o => {
      if (o.want && o.v.paused) { o.v.play().catch(() => {}); }
      else if (!o.want && !o.v.paused) o.v.pause();
    });
  }
  function frame(now) {
    raf = 0;
    if (!current || hidden || lost) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const moving = !paused && !rm;
    if (moving) time += dt;
    shared.uTime.value = time;
    if (resolveT < 1) { resolveT = Math.min(1, resolveT + dt / 1.1); shared.uResolve.value = THREE.MathUtils.smootherstep(resolveT, 0, 1); dirty = true; }
    const s = SC[current];
    if (current === 'works') { s.update(time, dt, moving, !paused); }
    else s.update(time, dt, moving);
    syncVideos();
    renderer.render(s.scene, s.cam);
    dirty = false;
    const busy = moving || resolveT < 1 || (current === 'works') || (current === 'cloud' && (cloud.st.drag || Math.abs(cloud.st.vY) > 1e-4));
    if (busy || dirty) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && current && !hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  const origDirtySetter = () => kick();
  ['pointermove', 'pointerdown', 'wheel'].forEach(ev => canvas.parentElement.addEventListener(ev, origDirtySetter, { passive: true }));
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; syncVideos(); if (!hidden) kick(); });
  let rT = 0; window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { resize(); kick(); }, 120); });
  resize();

  return {
    show(name, instant) {
      if (lost) return;
      current = SC[name] ? name : null;
      const want = phone && (name === 'enter' || name === 'intro') ? 1 : DPR;
      if (want !== PR) { PR = want; renderer.setPixelRatio(PR); renderer.setSize(W, H, false); entry.resize(); intro.resize(); }
      resolveT = (instant || rm) ? 1 : 0; shared.uResolve.value = resolveT ? 1 : 0;
      if (!current) { renderer.clear(); }
      syncVideos(); kick();
    },
    setPaused(p) { paused = p; syncVideos(); dirty = true; kick(); },
  };
}
