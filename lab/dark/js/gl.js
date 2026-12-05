// 暗场的 WebGL 层：入口和服务屏的点阵背景、弯曲片墙
// 一个上下文、一个循环、只画当前这屏；没有变化就不画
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
  vec3 c=texture2D(uA,cover(uv,uAspA,uZoomA,uPanA)).rgb;c=mix(c,vec3(dot(c,vec3(.299,.587,.114))),uGrayA);
  if(uMix>0.){vec3 b=texture2D(uB,cover(uv,uAspB,uZoomB,uPanB)).rgb;b=mix(b,vec3(dot(b,vec3(.299,.587,.114))),uGrayB);c=mix(c,b,uMix);}
  float L=dot(c,vec3(.299,.587,.114));return mix(c,vec3(L)*.9,uWarm);}
void main(){
  vec2 px=vUv*uRes;
  float rs=clamp(uResolve,0.,1.);
  float cell=uCell*mix(7.,1.,smoothstep(0.,.85,rs))*(1.+2.2*uDiss);
  vec2 c=floor(px/cell);vec2 cc=(c+.5)*cell/uRes;
  vec3 col=img(cc)*uDim;
  vec3 full=uHT<.999?img(vUv)*uDim:col;
  float l=dot(col,vec3(.299,.587,.114));
  vec2 f=fract(px/cell)-.5;float d=max(abs(f.x),abs(f.y))*.55+length(f)*.45;
  float r=sqrt(clamp(l*2.4,0.,1.))*.6+.06;
  float dm=1.-smoothstep(r-.1,r+.03,d);
  vec3 ht=mix(col*.2,col*1.4,dm);
  vec3 o=mix(full,ht,uHT);
  // 点阵闪烁：在着色器里做有序抖动，一片片显出又散掉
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
  float k=uBright*vShade;c*=k;
  gl_FragColor=vec4(c,a);
}`;

const GRID_VS = `varying vec2 vUv;varying float vShade;uniform vec2 uSize,uCenter;uniform float uBend,uRmax;
void main(){vUv=uv;vec3 p=vec3(position.xy*uSize+uCenter,0.);float r2=dot(p.xy,p.xy);p.z=-uBend*r2;
vShade=1.-smoothstep(uRmax*.25,uRmax*1.05,sqrt(r2))*.7;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

const idle = window.requestIdleCallback ? (f => requestIdleCallback(f, { timeout: 400 })) : (f => setTimeout(() => f({ timeRemaining: () => 8 }), 60));

export async function createGL(canvas, cfg) {
  const { films, stills, introStills, entryImages, entryLook, sections, onTileClick, rm, phone, onLost } = cfg;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, alpha: true, powerPreference: 'high-performance' });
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
  await Promise.all(urls.map(([k, url]) => tex[k] !== undefined ? null : new Promise(res => {
    tex[k] = null;
    loader.load(url, t => { t.anisotropy = 2; tex[k] = t; res(); }, undefined, () => res());
  })));
  const asp = k => tex[k] && tex[k].image ? tex[k].image.width / tex[k].image.height : 16 / 9;

  // ---------- 7 秒片段：用到才建；贴图手动更新，最多 30 帧/秒 ----------
  const vids = {};
  function vid(f) {
    if (vids[f.clip]) return vids[f.clip];
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('preload', 'metadata');
    v.poster = `media/stills/${f.stills[0]}.webp`;
    v.src = `media/clips/${f.clip}.mp4`;
    // 用视频贴图的上传路径，但关掉它每帧自动上传，由下面按 30 帧/秒来推
    const t = new THREE.VideoTexture(v); t.update = () => {};
    const o = { v, t, ready: false, want: false, last: 0, lastTime: -1 };
    v.addEventListener('loadeddata', () => { o.ready = true; t.needsUpdate = true; });
    vids[f.clip] = o; return o;
  }
  const clipAsp = f => f.portrait ? 9 / 16 : (f.clipAsp || 16 / 9);
  const clipCrop = f => f.letterbox ? new THREE.Vector4(.13, .13, .74, .74) : new THREE.Vector4(0, 0, 1, 1);
  const NOCROP = () => new THREE.Vector4(0, 0, 1, 1);
  const MAXV = phone ? 1 : 2;

  const shared = { uResolve: { value: 1 }, uTime: { value: 0 } };
  let W = 1, H = 1, D = 1, OX = 0, OY = 0;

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
    return {
      scene, cam, u, list: () => getList(),
      resize() { u.uRes.value.set(W * PR, H * PR); u.uCell.value = Math.max(3, Math.round((W < 720 ? 3.5 : 4.5) * PR)); },
      update(t, dt, moving) {
        list = getList();
        if (list.length < 2) {
          u.uA.value = tex[list[0]]; u.uAspA.value = asp(list[0]); u.uMix.value = 0; u.uDiss.value = 0;
          const zk = opts.zoom == null ? .02 : opts.zoom / 2, z = 1.02 + (rm ? 0 : zk * Math.sin(t * .05)); u.uZoomA.value = z;
          // 焦点（等于 object-position）：宽屏、竖屏各一个
          const fc = opts.focus && (H > W ? opts.focus.tall : opts.focus.wide);
          if (fc) {
            const sa = W / H, ta = u.uAspA.value, sx = (sa > ta ? 1 : sa / ta) / z, sy = (sa > ta ? ta / sa : 1) / z;
            const cl = (v, s) => Math.min(Math.max(v, s / 2), 1 - s / 2);
            u.uPanA.value.set(cl(fc[0], sx) - .5, .5 - cl(fc[1], sy));
          }
          return moving;
        }
        const per = opts.per, fade = opts.fade || 1.6;
        const k = t / per; const i = Math.floor(k); const fr = (k - i) * per;
        const a = list[i % list.length], b = list[(i + 1) % list.length];
        u.uA.value = tex[a]; u.uAspA.value = asp(a); u.uB.value = tex[b]; u.uAspB.value = asp(b);
        u.uGrayA.value = opts.gray && (i % 2) ? 1 : 0; u.uGrayB.value = opts.gray && ((i + 1) % 2) ? 1 : 0;
        u.uMix.value = fr > per - fade ? THREE.MathUtils.smootherstep(fr, per - fade, per) : 0;
        u.uDiss.value = rm ? 0 : Math.sin(Math.PI * u.uMix.value);
        const zk = opts.zoom == null ? .1 : opts.zoom, z0 = opts.zoom == null ? 1.04 : 1;
        u.uZoomA.value = z0 + zk * (fr / per); u.uZoomB.value = z0;
        const pk = opts.zoom == null ? 1 : 0;
        u.uPanA.value.set(pk * .02 * Math.sin(i * 1.7) * (fr / per), pk * .015 * Math.cos(i * 2.3) * (fr / per));
        return moving;
      },
    };
  }
  // 竖屏用 tall 版
  const entry = entryImages.length ? bgScene(() => entryImages.map(e => (H > W && tex[e.tall]) ? e.tall : e.wide), Object.assign({ per: 8, fade: 1.5 }, entryLook)) : null;
  const intro = bgScene(introStills, { dim: .34, shimmer: .1, per: 5.5, gray: true, warm: .22 });

  // ---------- 片墙 ----------
  const grid = (() => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(35, 1, 10, 20000);
    const geo = new THREE.PlaneGeometry(1, 1, 24, 24);
    const st = { ox: 0, oy: 0, vx: 0, vy: 0, drag: false, ddx: 0, ddy: 0, dms: 16, tw: 400, th: 450, gap: 14, cols: 0, rows: 0, bend: 0, Rmax: 1, hover: null, active: null, settled: 0, mouse: null, pickNow: false,
      steer: [0, 0], hold: 0, lastIn: 0, drift: 0 };
    let tiles = [];
    const labels = [];
    function makeLabel(f) {
      const k = phone ? 1.5 : 2, w = Math.round(st.tw * k), h = Math.round(st.th * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, h * .5, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.72)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const pad = Math.max(14, st.tw * .045) * k;
      const fs = Math.max(20, Math.min(24, st.tw * .055)) * k;
      const ms = 11 * k;
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      // 下行：类型（Archivo 小字）· ▶ 时长（Archivo 等宽数字）
      const base = h - pad;
      g.fillStyle = 'rgba(163,163,160,.95)';
      g.font = `600 ${ms}px "Archivo","Noto Sans SC","PingFang SC",sans-serif`;
      try { g.letterSpacing = `${ms * .14}px`; } catch (e) {}
      const head = `${f.type} · `;
      g.fillText(head, pad, base);
      const hx = pad + g.measureText(head).width;
      g.fillStyle = '#f4f4f2';
      g.font = `600 ${ms}px "Archivo","Noto Sans SC",sans-serif`;
      try { g.letterSpacing = `${ms * .06}px`; } catch (e) {}
      g.fillText(`▶ ${f.len}`, hx, base);
      // 上行：片名（Noto Sans SC 700）
      g.font = `700 ${fs}px "Noto Sans SC","PingFang SC",sans-serif`;
      try { g.letterSpacing = `${-fs * .01}px`; } catch (e) {}
      g.fillText(f.title, pad, base - ms * 1.9);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 2; return t;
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
      const mat0 = new THREE.ShaderMaterial({ vertexShader: GRID_VS, fragmentShader: PLANE_FS, transparent: true, depthWrite: false, uniforms: {} });
      for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
        const u = {
          uTex: { value: null }, uLabel: { value: null }, uHasLabel: { value: 1 }, uTexAsp: { value: 1 }, uCrop: { value: NOCROP() },
          uSize: { value: new THREE.Vector2(st.tw, st.th) }, uCenter: { value: new THREE.Vector2() }, uRad: { value: 14 },
          uBright: { value: .5 }, uResolve: shared.uResolve, uSeed: { value: (r * 31 + c) * 1.3 }, uBend: { value: 0 }, uRmax: { value: 1 },
        };
        const mat = mat0.clone(); mat.uniforms = u;
        const m = new THREE.Mesh(geo, mat);
        m.frustumCulled = false; scene.add(m);
        tiles.push({ m, u, c: c - (st.cols >> 1), r: r - (st.rows >> 1), b: .5, gi: 0, gj: 0, fi: 0, x: 0, y: 0 });
      }
      mat0.dispose();
      st.Rmax = Math.hypot(W, H) / 2;
      st.bend = (mob ? .2 : .3) * D / (st.Rmax * st.Rmax);
      st.ox = Math.round(st.ox / cw) * cw; st.oy = Math.round(st.oy / ch) * ch;
      st.settled = 0;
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
    let lastTarget = null, lastOX = NaN, lastOY = NaN;
    return {
      scene, cam, st, labels, pick: (x, y) => pick(x, y),
      resize() { cam.aspect = W / H; cam.position.set(0, 0, D); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); build(); lastOX = NaN; },
      update(t, dt, moving, videoOn) {
        const cw = st.tw + st.gap, ch = st.th + st.gap;
        // 拖动的增量在这里落地
        if (st.ddx || st.ddy) {
          const k = 1.25; st.ox += st.ddx * k; st.oy += st.ddy * k;
          st.vx = st.ddx * k * 16 / st.dms; st.vy = st.ddy * k * 16 / st.dms; st.ddx = st.ddy = 0;
        }
        // 指针带着墙走（桌面）、闲着 3 秒自己斜着漂；都是把速度慢慢拉向目标，接手不跳
        const nowMs = performance.now(), modal = !!document.querySelector('dialog[open]');
        const steering = !st.drag && !modal && nowMs > st.hold && (st.steer[0] || st.steer[1]);
        const idleOn = !st.drag && !modal && !rm && videoOn && !steering && nowMs - st.lastIn > 3000;
        st.drift = idleOn ? Math.min(1, st.drift + dt / 1.5) : 0;
        if (!st.drag && (steering || st.drift > 0)) {
          const k = THREE.MathUtils.smootherstep(st.drift, 0, 1);
          const tx = steering ? st.steer[0] : -.42 * k, ty = steering ? st.steer[1] : -.3 * k;
          st.vx += (tx - st.vx) * .06; st.vy += (ty - st.vy) * .06;
          st.ox += st.vx; st.oy += st.vy;
          if (steering && st.mouse) st.pickNow = true;
        } else if (!st.drag) {
          st.ox += st.vx; st.oy += st.vy; st.vx *= .93; st.vy *= .93;
          if (Math.abs(st.vx) + Math.abs(st.vy) < .6) {
            const sx = Math.round(st.ox / cw) * cw - st.ox, sy = Math.round(st.oy / ch) * ch - st.oy;
            st.ox += Math.abs(sx) < .05 ? sx : sx * .07; st.oy += Math.abs(sy) < .05 ? sy : sy * .07;
            if (Math.abs(st.vx) + Math.abs(st.vy) < .01) st.vx = st.vy = 0;
          }
        }
        const speed = Math.abs(st.vx) + Math.abs(st.vy);
        if (st.pickNow && st.mouse && !st.drag) { st.pickNow = false; st.hover = speed < .8 ? pick(st.mouse[0], st.mouse[1]) : null; }
        st.settled = (!st.drag && speed < .8) ? st.settled + dt : 0;
        const movedGrid = st.ox !== lastOX || st.oy !== lastOY; lastOX = st.ox; lastOY = st.oy;
        let changed = movedGrid || st.settled < .3;
        let center = null, cd = 1e9;
        if (movedGrid) for (const tl of tiles) {
          let x = tl.c * cw + st.ox; x = mod(x + (st.cols * cw) / 2, st.cols * cw) - (st.cols * cw) / 2;
          let y = tl.r * ch + st.oy; y = mod(y + (st.rows * ch) / 2, st.rows * ch) - (st.rows * ch) / 2;
          tl.gi = Math.round((x - st.ox) / cw); tl.gj = Math.round((y - st.oy) / ch);
          tl.x = x; tl.y = -y;
          tl.fi = mod(tl.gi + tl.gj * 3, films.length);
          tl.u.uCenter.value.set(tl.x, tl.y); tl.u.uBend.value = st.bend; tl.u.uRmax.value = st.Rmax;
          tl.u.uLabel.value = labels[tl.fi];
        }
        for (const tl of tiles) { const d = Math.hypot(tl.x, tl.y); if (d < cd) { cd = d; center = tl; } }
        const target = st.hover || (st.settled > .25 ? center : null);
        st.active = target;
        if (target !== lastTarget) { changed = true; lastTarget = target; }
        for (const tl of tiles) {
          const f = films[tl.fi];
          const isAct = videoOn && tl === target;
          const o = isAct ? vid(f) : null;
          if (o) o.want = true;
          let tv, ta, live = false;
          if (o && o.ready) { tv = o.t; ta = clipAsp(f); live = true; }
          else { const sk = f.stills[mod(Math.floor(tl.gi / films.length) + tl.gj, f.stills.length)]; tv = tex[sk] || tex[f.stills[0]]; ta = asp(sk); }
          if (tl.u.uTex.value !== tv) { tl.u.uTex.value = tv; tl.u.uTexAsp.value = ta; if (live) tl.u.uCrop.value.copy(clipCrop(f)); else tl.u.uCrop.value.set(0, 0, 1, 1); changed = true; }
          const tb = tl === center ? 1 : (tl === st.hover ? .85 : .5);
          if (Math.abs(tb - tl.b) > .002) { tl.b += (tb - tl.b) * Math.min(1, dt * 6); tl.u.uBright.value = tl.b; changed = true; }
          else if (tl.b !== tb) { tl.b = tb; tl.u.uBright.value = tb; changed = true; }
        }
        return changed || st.drag || steering || st.drift > 0 || speed > .01;
      },
    };
  })();

  // ---------- 尺寸 ----------
  function resize() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); OX = r.left; OY = r.top;
    D = (H / 2) / Math.tan(THREE.MathUtils.degToRad(35 / 2));
    renderer.setSize(W, H, false);
    if (entry) entry.resize(); intro.resize(); grid.resize();
    dirty = true;
  }

  // ---------- 输入：事件里只记数，计算放到帧里 ----------
  // 桌面：指针离中心越远墙走得越快（中间 18% 不动）；拖动两个方向都行，松手有惯性
  let idleT = 0;
  window.__wall = grid.st;
  const touched = () => { grid.st.lastIn = performance.now(); clearTimeout(idleT); idleT = setTimeout(kick, 3050); };
  const STEER = 4.2, DEAD = .18;
  const steerOf = n => { const a = Math.abs(n); if (a <= DEAD) return 0; const k = Math.min(1, (a - DEAD) / (1 - DEAD)); return -Math.sign(n) * STEER * k * k; };
  function aimAt(x, y) { if (rm) return; grid.st.steer = [steerOf((x - W / 2) / (W / 2)), steerOf((y - H / 2) / (H / 2))]; }
  (function gridInput() {
    const el = sections.works; let last = null, start = null, id = null, moved = 0, lt = 0;
    el.addEventListener('pointerdown', e => {
      touched();
      if (e.button || e.target.closest('button')) return;
      id = e.pointerId; last = start = [e.clientX, e.clientY]; moved = 0; lt = performance.now();
      grid.st.drag = true; grid.st.vx = grid.st.vy = 0; grid.st.hover = null; el.classList.add('drag'); el.setPointerCapture(id); kick();
    });
    el.addEventListener('pointermove', e => {
      if (grid.st.drag && e.pointerId === id) {
        grid.st.ddx += e.clientX - last[0]; grid.st.ddy += e.clientY - last[1]; last = [e.clientX, e.clientY];
        moved = Math.max(moved, Math.hypot(e.clientX - start[0], e.clientY - start[1]));
        const now = performance.now(); grid.st.dms = Math.max(8, now - lt); lt = now;
      } else if (e.pointerType === 'mouse' && !e.target.closest('button')) {
        grid.st.mouse = [e.clientX - OX, e.clientY - OY]; grid.st.pickNow = true;
        aimAt(e.clientX - OX, e.clientY - OY);
      }
      touched(); kick();
    }, { passive: true });
    const up = e => {
      if (!grid.st.drag || e.pointerId !== id) return;
      grid.st.drag = false; el.classList.remove('drag'); grid.st.hold = performance.now() + 900; touched();
      if (moved < 6) { const t = grid.pick(e.clientX - OX, e.clientY - OY); if (t) onTileClick(films[t.fi], el); grid.st.vx = grid.st.vy = 0; grid.st.ddx = grid.st.ddy = 0; }
      id = null; kick();
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { grid.st.drag = false; el.classList.remove('drag'); });
    el.addEventListener('pointerleave', () => { grid.st.steer = [0, 0]; if (!grid.st.drag) { grid.st.hover = null; grid.st.mouse = null; kick(); } });
    // 横向滚轮、Shift+滚轮：左右移墙（竖向滚轮仍是换屏，在 main.js）
    el.addEventListener('wheel', e => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (dx) { grid.st.ox -= dx; grid.st.vx = Math.max(-12, Math.min(12, -dx * .2)); grid.st.hold = performance.now() + 900; touched(); kick(); }
    }, { passive: true });
  })();

  // ---------- 循环 ----------
  let current = null, raf = 0, last = 0, time = 0, paused = false, dirty = true, resolveT = 1, hidden = false, lost = false;
  const SC = { intro, works: grid }; if (entry) SC.enter = entry;
  // 只放该放的片段；新帧最多 30 帧/秒传一次
  function syncVideos(now) {
    Object.values(vids).forEach(o => o.want = false);
    if (!paused && !hidden) {
      if (current === 'works' && grid.st.active) vid(films[grid.st.active.fi]).want = true;
    }
    let up = false, playing = false;
    Object.values(vids).forEach(o => {
      if (o.want && o.v.paused) o.v.play().catch(() => {});
      else if (!o.want && !o.v.paused) o.v.pause();
      if (o.want && o.ready && !o.v.paused) {
        playing = true;
        if (now - o.last >= 32 && o.v.currentTime !== o.lastTime && o.v.readyState >= 2) { o.t.needsUpdate = true; o.last = now; o.lastTime = o.v.currentTime; up = true; }
      }
    });
    return { up, playing };
  }
  const stats = { frames: 0, renders: 0 };
  function frame(now) {
    raf = 0;
    if (!current || hidden || lost) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const moving = !paused && !rm;
    if (moving) time += dt;
    shared.uTime.value = time;
    let need = dirty;
    if (resolveT < 1) { resolveT = Math.min(1, resolveT + dt / 1.1); shared.uResolve.value = THREE.MathUtils.smootherstep(resolveT, 0, 1); need = true; }
    const s = SC[current];
    const busy = current === 'works' ? s.update(time, dt, moving, !paused) : s.update(time, dt, moving);
    const v = syncVideos(now);
    need = need || busy || v.up;
    stats.frames++;
    if (need) { renderer.render(s.scene, s.cam); stats.renders++; }
    dirty = false;
    if (busy || v.playing || resolveT < 1) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && current && !hidden && !lost) { last = 0; raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; syncVideos(performance.now()); if (!hidden) { dirty = true; kick(); } });
  let rT = 0; window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { resize(); kick(); }, 120); });
  resize();

  // ---------- 预热：先编译全部着色器，空闲时把贴图传上显卡 ----------
  [entry, intro, grid].filter(Boolean).forEach(s => { try { renderer.compile(s.scene, s.cam); } catch (e) {} });
  const queue = [];
  const enqueue = list => list.forEach(t => { if (t && !t.__up && !queue.includes(t)) queue.push(t); });
  function pump(dl) {
    while (queue.length && dl.timeRemaining() > 4) { const t = queue.shift(); if (!t.__up && !lost) { try { renderer.initTexture(t); } catch (e) {} t.__up = true; } }
    if (queue.length) idle(pump);
  }
  const sceneTex = name => name === 'enter' ? (entry ? entry.list().map(k => tex[k]) : []) : name === 'intro' ? introStills.map(k => tex[k])
    : name === 'works' ? films.flatMap(f => f.stills.map(k => tex[k])).concat(grid.labels) : [];
  function prewarm(name) {
    enqueue(sceneTex(name)); idle(pump);
  }
  const ORDER = ['enter', 'intro', 'cloud', 'works', 'tools', 'studio'];

  return {
    show(name, instant) {
      if (lost) return;
      current = SC[name] ? name : null;
      const want = phone && (name === 'enter' || name === 'intro') ? 1 : DPR;
      if (want !== PR) { PR = want; renderer.setPixelRatio(PR); renderer.setSize(W, H, false); if (entry) entry.resize(); intro.resize(); }
      resolveT = (instant || rm) ? 1 : 0; shared.uResolve.value = resolveT ? 1 : 0;
      if (!current) renderer.clear();
      if (current === 'works') { grid.st.lastIn = performance.now(); clearTimeout(idleT); idleT = setTimeout(kick, 3050); }
      dirty = true; syncVideos(performance.now()); kick();
    },
    // 当前屏停稳后：把下一屏和上一屏要用的贴图先传好
    settled(name) {
      const i = ORDER.indexOf(name);
      [ORDER[i + 1], ORDER[i - 1]].filter(Boolean).forEach(prewarm);
      Object.keys(SC).forEach(n => enqueue(sceneTex(n))); idle(pump);
    },
    setPaused(p) { paused = p; syncVideos(performance.now()); dirty = true; kick(); },
    fling(vx, vy) { if (current === 'works') { grid.st.vx = vx; grid.st.vy = vy; grid.st.hold = performance.now() + 900; touched(); kick(); } },
    // 方向键：挪一格（衰减 0.93 每帧，总距离约 v×14），停下后对齐格子
    nudge(cx, cy) { if (current !== 'works') return; const cw = grid.st.tw + grid.st.gap, ch = grid.st.th + grid.st.gap; grid.st.vx = -cx * cw / 14.3; grid.st.vy = -cy * ch / 14.3; grid.st.hold = performance.now() + 900; touched(); kick(); },
    grid: grid.st,
    stats,
  };
}
