/* 开灯试色：灯绳、开灯、WebGL 上妆、对比、转角度、色号表、妆容、预约。
   一个 requestAnimationFrame 循环管所有动；画面只在有变化时重画。 */
(() => {
  'use strict';
  const 内容 = window.内容 || {};
  const 列 = 内容.列表 || {};
  const 字 = 内容.字 || {};
  const 根 = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const 少动 = matchMedia('(prefers-reduced-motion: reduce)');
  const 变 = n => getComputedStyle(根).getPropertyValue(n).trim();
  const 毫秒 = n => { const v = 变(n); return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000 || 300; };
  const 夹 = (x, a, b) => Math.min(b, Math.max(a, x));
  const 缓出 = t => 1 - Math.pow(1 - t, 3);
  const 缓入出 = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const 十六 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const 调色 = (h, k) => { const c = 十六(h).map(v => k > 0 ? v + (1 - v) * k : v * (1 + k)); return '#' + c.map(v => Math.round(夹(v, 0, 1) * 255).toString(16).padStart(2, '0')).join(''); };
  const 质码 = { 哑光: 0, 缎光: 1, 水光: 2, 珠光: 3 };
  const 质英 = { 哑光: 'Matte', 缎光: 'Satin', 水光: 'Gloss', 珠光: 'Shimmer' };
  /* 画面里固定的五个化妆区，按类别的形和名字对上 */
  const 区序 = 类 => ({ 管: 0, 盒: 3, 笔: 4 })[类.形] ?? (/眼/.test(类.中) ? 2 : 1);

  const 类别 = (列.类别 || []).map((c, i) => ({ ...c, 序: i, 区: 区序(c) }));
  const 角度 = 列.角度 || [];
  const 正 = Math.max(0, 角度.findIndex(a => !a.横 && !a.纵));
  const 横排 = 角度.map((a, i) => ({ a, i })).filter(x => !x.a.纵).sort((x, y) => x.a.横 - y.a.横).map(x => x.i);
  const 竖排 = 角度.map((a, i) => ({ a, i })).filter(x => !x.a.横).sort((x, y) => x.a.纵 - y.a.纵).map(x => x.i);

  /* ---------- 妆：每类 {色序, 浓} ---------- */
  const 空妆 = () => 类别.map(c => ({ 色: -1, 浓: (c.浓度 ?? 70) / 100 }));
  const 抄 = 妆 => 妆.map(x => ({ ...x }));
  function 解妆(项) {
    const 妆 = 空妆();
    for (const [类名, 色名] of Object.entries(项.配 || {})) {
      const c = 类别.find(x => x.中 === 类名); if (!c) continue;
      const i = c.色.findIndex(s => s.名 === 色名); if (i >= 0) 妆[c.序].色 = i;
    }
    for (const [类名, v] of Object.entries(项.浓度 || {})) { const c = 类别.find(x => x.中 === 类名); if (c) 妆[c.序].浓 = v / 100; }
    return 妆;
  }
  const 状 = { 妆: 空妆(), 对比妆: 空妆(), 对比名: 字.素颜 || '', 类: 0, 对比: false, 分: .5 };

  /* 两边各五区的颜色、浓度渐变（换色约 300ms） */
  const 渐 = [0, 1].map(() => [0, 1, 2, 3, 4].map(() => ({ c: [0, 0, 0], k: 0, f: 0, tc: [0, 0, 0], tk: 0 })));
  function 定目标(边, 妆, 立刻) {
    const 区 = 渐[边];
    区.forEach(r => { r.tk = 0; });
    类别.forEach(c => {
      const x = 妆[c.序]; const r = 区[c.区];
      if (x.色 < 0) return;
      const s = c.色[x.色];
      const col = 十六(s.色);
      if (r.k < .01 || 立刻) r.c = col.slice();
      r.tc = col; r.tk = x.浓; r.f = 质码[s.质] ?? 1;
    });
    if (立刻) 区.forEach(r => { r.k = r.tk; r.c = r.tc.slice(); });
    脏 = true;
  }
  function 走渐(dt) {
    const 时 = 少动.matches ? 1 : 毫秒('--时长-快') / 1000;
    const a = 1 - Math.exp(-dt / (时 / 4));
    let 动 = false;
    for (const 区 of 渐) for (const r of 区) {
      const dk = r.tk - r.k;
      if (Math.abs(dk) > .002) { r.k += dk * a; 动 = true; } else r.k = r.tk;
      for (let j = 0; j < 3; j++) { const d = r.tc[j] - r.c[j]; if (Math.abs(d) > .002) { r.c[j] += d * a; 动 = true; } else r.c[j] = r.tc[j]; }
    }
    if (动) 脏 = true;
  }

  /* ---------- WebGL ---------- */
  const 镜 = $('.镜'), 画 = $('.脸');
  let gl = null, 程, 位置 = {}, 纹 = [], 脏 = true, 可画 = false;
  const 顶点 = `attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
  const 叫 = (o) => `mk(b,ma,mb,lipL,det,uv,uC[${o}],uC[${o + 1}],uC[${o + 2}],uC[${o + 3}],uC[${o + 4}],uK[${o}],uK[${o + 1}],uK[${o + 2}],uK[${o + 3}],uK[${o + 4}],uF[${o}],uF[${o + 2}])`;
  const 片元 = `precision highp float;
varying vec2 vUv;
uniform sampler2D uP0,uA0,uB0,uP1,uA1,uB1;
uniform vec4 uFit;uniform vec3 uPar0,uPar1;uniform vec2 uLipL,uTexel;
uniform float uMix,uExpo,uSplit,uCompare,uCon;uniform vec3 uTint;
uniform vec3 uC[10];uniform float uK[10];uniform float uF[10];
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 soft(vec3 a,vec3 b){return mix(2.*a*b+a*a*(1.-2.*b),sqrt(a)*(2.*b-1.)+2.*a*(1.-b),step(.5,b));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 mk(vec3 b,vec3 ma,vec3 mb,float lipL,float det,vec2 uv,vec3 c0,vec3 c1,vec3 c2,vec3 c3,vec3 c4,float k0,float k1,float k2,float k3,float k4,float f0,float f2){
  vec3 col=b;
  col=mix(col,col*clamp(c3*1.62,0.,1.),clamp(mb.r*k3*.62,0.,1.));
  col+=(1.-col)*mb.b*k3*.2*vec3(1.,.96,.9);
  float mx=max(c1.r,max(c1.g,c1.b));
  vec3 bl=mix(col*(c1/max(mx,.01)),soft(col,c1),.42);
  col=mix(col,bl,clamp(ma.g*k1*.85,0.,1.));
  vec3 sh=mix(col*c2*1.12,soft(col,c2),smoothstep(.45,.8,luma(c2)));
  if(f2>2.5){float g=hash(floor(uv/uTexel/1.6));sh+=smoothstep(.94,1.,g)*.55*luma(b)+.035;}
  col=mix(col,sh,clamp(ma.b*k2*.92,0.,1.));
  vec3 bw=mix(min(col,c4*1.1),col*c4*1.7,.5);
  col=mix(col,bw,clamp(mb.g*k4*.8,0.,1.));
  float L=luma(b);
  float r=clamp(L/max(lipL,.05),.3,1.9);
  vec3 lc=c0*mix(1.,r,.92);
  lc+=det*(f0<.5?.75:.25)*c0/max(luma(c0),.08)*.5;
  float sp=smoothstep(1.1,1.5,r);
  if(f0<.5) lc=c0*mix(1.,r,.7)+det*.4*c0/max(luma(c0),.08);
  else lc+=sp*(f0>1.5?.3:.1)*vec3(1.,.97,.95);
  col=mix(col,lc,clamp(ma.r*k0,0.,1.));
  return col;
}
vec3 shade(sampler2D P,sampler2D A,sampler2D B,vec2 uv,float lipL,float side){
  vec3 b=texture2D(P,uv).rgb;vec3 ma=texture2D(A,uv).rgb;vec3 mb=texture2D(B,uv).rgb;
  float det=0.;
  if(ma.r>.01){vec2 o=uTexel*2.5;float m=(luma(texture2D(P,uv+vec2(o.x,0.)).rgb)+luma(texture2D(P,uv-vec2(o.x,0.)).rgb)+luma(texture2D(P,uv+vec2(0.,o.y)).rgb)+luma(texture2D(P,uv-vec2(0.,o.y)).rgb))*.25;det=luma(b)-m;}
  if(side>.5) return ${叫(5)};
  return ${叫(0)};
}
void main(){
  vec2 uv=uFit.zw+vUv*uFit.xy;
  vec2 u0=(uv-.5)/uPar0.z+.5+uPar0.xy;
  vec2 u1=(uv-.5)/uPar1.z+.5+uPar1.xy;
  float side=uCompare>.5?step(uSplit,vUv.x):1.;
  vec3 o0=vec3(0.),o1=vec3(0.);
  if(uMix<.999) o0=shade(uP0,uA0,uB0,u0,uLipL.x,side);
  if(uMix>.001) o1=shade(uP1,uA1,uB1,u1,uLipL.y,side);
  vec3 col=mix(o0,o1,uMix);
  col=clamp((col-.5)*uCon+.5,0.,1.);
  float e=uExpo;
  vec2 q=(vUv-vec2(.5,-.12))*vec2(1.05,.85);
  float pool=exp(-dot(q,q)*1.7);
  float lit=e*mix(pool*1.35,1.,smoothstep(.2,1.,e));
  vec3 warm=mix(vec3(1.3,.8,.5),uTint,smoothstep(0.,.95,e));
  col*=lit*warm;
  col*=1.-.16*smoothstep(.45,.95,length((vUv-.5)*vec2(1.,.8)));
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;
  function 建GL() {
    const 选项 = { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
    gl = 画.getContext('webgl2', 选项) || 画.getContext('webgl', 选项);
    if (!gl) return false;
    const 编 = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    程 = gl.createProgram();
    gl.attachShader(程, 编(gl.VERTEX_SHADER, 顶点)); gl.attachShader(程, 编(gl.FRAGMENT_SHADER, 片元));
    gl.linkProgram(程); if (!gl.getProgramParameter(程, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(程));
    gl.useProgram(程);
    const 缓 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, 缓);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(程, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uP0', 'uA0', 'uB0', 'uP1', 'uA1', 'uB1', 'uFit', 'uPar0', 'uPar1', 'uLipL', 'uTexel', 'uMix', 'uExpo', 'uSplit', 'uCompare', 'uCon', 'uTint', 'uC', 'uK', 'uF']) 位置[n] = gl.getUniformLocation(程, n);
    ['uP0', 'uA0', 'uB0', 'uP1', 'uA1', 'uB1'].forEach((n, i) => gl.uniform1i(位置[n], i));
    画.addEventListener('webglcontextlost', e => { e.preventDefault(); 可画 = false; });
    return true;
  }
  const 读图 = src => new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => ok(im)); im.onerror = () => no(Error('读不到 ' + src)); im.src = src; });
  function 上传(im, 遮) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, 遮 ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  /* 唇的平均亮度：口红按它保留明暗和高光 */
  function 唇亮(照, 遮) {
    const w = 112, h = 140, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(照, 0, 0, w, h); const a = x.getImageData(0, 0, w, h).data;
    x.drawImage(遮, 0, 0, w, h); const m = x.getImageData(0, 0, w, h).data;
    let s = 0, n = 0;
    for (let i = 0; i < a.length; i += 4) if (m[i] > 150) { s += (.2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2]) / 255; n++; }
    return n ? s / n : .5;
  }
  const 小屏 = () => innerWidth < 700;
  async function 载角(i) {
    if (纹[i]) return 纹[i];
    const a = 角度[i];
    const 照源 = 小屏() && a.小图 ? a.小图 : a.图;
    纹[i] = Promise.all([读图(照源), 读图(a.遮罩A), 读图(a.遮罩B)]).then(([照, A, B]) => {
      const r = { P: 上传(照, false), A: 上传(A, true), B: 上传(B, true), 唇: 唇亮(照, A), w: 照.naturalWidth, h: 照.naturalHeight };
      纹[i] = r; 脏 = true; return r;
    });
    return 纹[i];
  }
  const 好了 = i => 纹[i] && !(纹[i] instanceof Promise);

  /* 画布尺寸 */
  let 宽 = 1, 高 = 1;
  function 量() {
    const r = 镜.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w = Math.round(镜.clientWidth * dpr), h = Math.round(镜.clientHeight * dpr);
    const 上限 = 2.6e6; if (w * h > 上限) { const k = Math.sqrt(上限 / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
    if (w !== 画.width || h !== 画.height) { 画.width = w; 画.height = h; }
    宽 = w; 高 = h; 脏 = true;
    绳.量(r); 写灯();
  }

  /* ---------- 角度：路径 + 进度 ---------- */
  const 转 = { 路: [正], s: 0, 目: 0, v: 0, 拖: false, 时: 0, 起s: 0, 弹: false };
  const 当前角 = () => 转.路[Math.round(夹(转.s, 0, 转.路.length - 1))];
  function 去角(k) {
    if (k === 当前角() && 转.路.length === 1) return;
    const 今 = 当前角(); const 今a = 角度[今], 目a = 角度[k];
    let 路;
    if (!今a.纵 && !目a.纵) { const a = 横排.indexOf(今), b = 横排.indexOf(k); 路 = a <= b ? 横排.slice(a, b + 1) : 横排.slice(b, a + 1).reverse(); }
    else if (!今a.横 && !目a.横) { const a = 竖排.indexOf(今), b = 竖排.indexOf(k); 路 = a <= b ? 竖排.slice(a, b + 1) : 竖排.slice(b, a + 1).reverse(); }
    else { // 先回正脸再转
      const 去正 = 今a.纵 ? (竖排.indexOf(今) < 竖排.indexOf(正) ? 竖排.slice(竖排.indexOf(今), 竖排.indexOf(正) + 1) : 竖排.slice(竖排.indexOf(正), 竖排.indexOf(今) + 1).reverse()) : (横排.indexOf(今) < 横排.indexOf(正) ? 横排.slice(横排.indexOf(今), 横排.indexOf(正) + 1) : 横排.slice(横排.indexOf(正), 横排.indexOf(今) + 1).reverse());
      const 出正 = 目a.纵 ? (竖排.indexOf(k) > 竖排.indexOf(正) ? 竖排.slice(竖排.indexOf(正), 竖排.indexOf(k) + 1) : 竖排.slice(竖排.indexOf(k), 竖排.indexOf(正) + 1).reverse()) : (横排.indexOf(k) > 横排.indexOf(正) ? 横排.slice(横排.indexOf(正), 横排.indexOf(k) + 1) : 横排.slice(横排.indexOf(k), 横排.indexOf(正) + 1).reverse());
      路 = 去正.concat(出正.slice(1));
    }
    路.forEach(载角);
    转.路 = 路; 转.s = 0; 转.目 = 路.length - 1; 转.时 = 0; 转.弹 = false; 转.起s = 0;
    标角(k);
  }
  function 标角(k) { $$('.角').forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); }
  function 走转(dt) {
    if (转.拖) return;
    const 全 = 转.路.length - 1;
    if (转.弹) { // 拖完的惯性：弹簧收到整数格
      const f = -90 * (转.s - 转.目) - 16 * 转.v;
      转.v += f * dt; 转.s += 转.v * dt;
      if (Math.abs(转.s - 转.目) < .002 && Math.abs(转.v) < .01) { 转.s = 转.目; 转.弹 = false; 收路(); }
      脏 = true; return;
    }
    if (转.s !== 转.目) {
      const 段时 = (少动.matches ? .5 : .62) * 毫秒('--时长-中') / 1000 * Math.max(1, Math.abs(转.目 - 转.起s)) ** .8;
      转.时 = Math.min(1, 转.时 + dt / 段时);
      转.s = 转.起s + (转.目 - 转.起s) * 缓入出(转.时);
      if (转.时 >= 1) { 转.s = 转.目; 收路(); }
      脏 = true;
    }
    void 全;
  }
  function 收路() { const k = 转.路[Math.round(转.s)]; 转.路 = [k]; 转.s = 转.目 = 0; 标角(k); }
  function 角层() {
    const n = 转.路.length - 1;
    const s = 夹(转.s, 0, n);
    const i = Math.min(Math.floor(s), Math.max(0, n - 1));
    const t = n ? s - i : 0;
    return { a: 转.路[i], b: 转.路[Math.min(i + 1, n)], t };
  }

  /* ---------- 开灯 ---------- */
  const 灯 = { 态: '暗', t: 0, 亮: 0, 推: 1, 移: 0, 移起: 0, 移满: 0 };
  const 镜区 = $('.镜区');
  const 台 = $('.台'), 晕 = $('.晕');
  let 泡们 = [];
  function 造灯泡() {
    const 排 = $('.灯排'); 排.textContent = '';
    const n = Math.max(1, Math.round(parseFloat(变('--灯泡数')) || 7));
    泡们 = Array.from({ length: n }, (_, i) => { const d = document.createElement('i'); d.className = '灯泡'; d.style.setProperty('--泡序', i); 排.appendChild(d); return d; });
  }
  /* 开灯曲线：咔哒后闪两三下，再慢慢亮满 */
  const 闪 = [[0, 0], [45, .6], [95, .06], [160, .78], [215, .12], [290, .3], [330, .22]];
  function 开灯曲线(ms) {
    if (少动.matches) return 夹(ms / 毫秒('--时长-中'), 0, 1);
    if (ms < 330) { for (let i = 1; i < 闪.length; i++) if (ms <= 闪[i][0]) { const [t0, v0] = 闪[i - 1], [t1, v1] = 闪[i]; return v0 + (v1 - v0) * (ms - t0) / (t1 - t0); } }
    return .22 + .78 * 缓出(夹((ms - 330) / 1100, 0, 1));
  }
  function 开灯() {
    if (灯.态 === '亮' || 灯.态 === '开') return;
    灯.态 = '开'; 灯.t = 0;
    咔();
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { /* 不支持就算了 */ }
    根.classList.remove('暗'); 根.classList.add('开');
    $('.坠').setAttribute('aria-label', '关灯');
  }
  function 关灯() {
    if (灯.态 !== '亮') return;
    灯.态 = '关'; 灯.t = 0; 咔();
    根.classList.add('开');
  }
  function 走灯(dt) {
    if (灯.态 === '开') {
      灯.t += dt * 1000;
      灯.亮 = 开灯曲线(灯.t);
      灯.推 = 少动.matches ? 1 : .955 + .045 * 缓出(夹(灯.t / 2400, 0, 1));
      const 滑 = 少动.matches ? 1 : 缓入出(夹((灯.t - 700) / 毫秒('--时长-慢'), 0, 1));
      灯.移 = 灯.移满 * (1 - 滑);
      if ((滑 > .55 || (Math.abs(灯.移满) < 2 && 灯.t > 600)) && 根.classList.contains('开')) 根.classList.remove('开'); // 镜子让出位置后货架再进
      if (灯.t >= (少动.matches ? 毫秒('--时长-中') : Math.max(2400, 700 + 毫秒('--时长-慢')))) { 灯.态 = '亮'; 灯.亮 = 1; 灯.推 = 1; 灯.移 = 0; setTimeout(初快照, 120); }
      写灯(); 脏 = true;
    } else if (灯.态 === '关') {
      灯.t += dt * 1000;
      灯.亮 = Math.max(0, 1 - 灯.t / 260);
      写灯(); 脏 = true;
      灯.移 = 灯.移满 * 缓入出(夹(灯.t / 400, 0, 1));
      if (灯.亮 <= 0 && 灯.t >= 400) { 灯.态 = '暗'; 根.classList.remove('开'); 根.classList.add('暗'); scrollTo(0, 0); $('.坠').setAttribute('aria-label', 字.开灯 || ''); }
    }
  }
  function 写灯() {
    const e = 灯.亮;
    晕.style.opacity = (Math.pow(e, 1.4) * .95).toFixed(3);
    const 泡 = (.1 + .9 * Math.min(1, e * 1.25)).toFixed(3);
    for (const d of 泡们) d.style.setProperty('--泡', 泡);
    镜.style.setProperty('--推', 灯.推.toFixed(4));
    const 移 = `translate3d(${灯.移.toFixed(1)}px,0,0)`; 镜区.style.transform = 移; 晕.style.transform = 移;
    画.style.opacity = Math.min(1, 灯.亮 * 6).toFixed(3);
  }
  /* 咔哒：一小段噪声加低频，合成出来，不用音频文件 */
  let 声;
  function 咔() {
    try {
      声 = 声 || new (window.AudioContext || window.webkitAudioContext)();
      const t = 声.currentTime, n = 声.sampleRate * .03, b = 声.createBuffer(1, n, 声.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
      const s = 声.createBufferSource(); s.buffer = b;
      const f = 声.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800;
      const g = 声.createGain(); g.gain.value = .22;
      s.connect(f).connect(g).connect(声.destination); s.start(t);
      const o = 声.createOscillator(), og = 声.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + .06);
      og.gain.setValueAtTime(.18, t); og.gain.exponentialRampToValueAtTime(.001, t + .08);
      o.connect(og).connect(声.destination); o.start(t); o.stop(t + .09);
    } catch (e) { /* 没有声音也照样开灯 */ }
  }

  /* ---------- 灯绳：弹簧 + 拉伸阻力 ---------- */
  const 绳 = (() => {
    const 线 = $('.绳线'), 坠 = $('.坠'), 区 = $('.绳区');
    const o = { ax: 0, ay: 0, L: 300, x: 0, y: 300, vx: 0, vy: 0, 拖: false, px: 0, py: 0, 过: false, 自: null, 时: 0 };
    o.量 = () => {
      const 台框 = 台.getBoundingClientRect(), 镜框 = 镜.getBoundingClientRect();
      o.心 = 镜框.left - 台框.left + 镜框.width / 2 - 灯.移; o.ay = 0;
      灯.移满 = 台框.width / 2 - o.心;
      if (灯.态 === '暗') 灯.移 = 灯.移满;
      o.ax = o.心 + 灯.移;
      o.长暗 = Math.min(innerHeight * .36, 320); const 排框 = $('.灯排').getBoundingClientRect(); o.长亮 = Math.max(22, 排框.top - 台框.top - 40);
      o.L = 灯.态 === '暗' ? o.长暗 : o.长亮;
      if (!o.拖 && !o.初) { o.y = o.L; o.初 = 1; }
    };
    const 阈 = () => Math.min(90, innerHeight * .1);
    const 拉 = d => d <= 0 ? d * .3 : 230 * d / (d + 230); // 越拉越沉
    function 放() {
      const 够 = o.y - o.L > 阈();
      o.拖 = false; 坠.classList.remove('拖');
      if (够) { 灯.态 === '暗' ? 开灯() : (灯.态 === '亮' && 关灯()); o.vy = -900; }
    }
    function 下(e) {
      if (e.button > 0) return;
      e.preventDefault(); 坠.setPointerCapture(e.pointerId);
      o.拖 = true; o.过 = false; o.自 = null; o.px = e.clientX; o.py = e.clientY; o.x0 = o.x; o.y0 = o.y; o.动 = 0;
      坠.classList.add('拖');
    }
    function 移(e) {
      if (!o.拖) return;
      const dx = e.clientX - o.px, dy = e.clientY - o.py; o.动 = Math.max(o.动, Math.hypot(dx, dy));
      const nx = o.x0 + dx * .4, ny = o.L + 拉(o.y0 - o.L + dy);
      o.vx = (nx - o.x) * 60; o.vy = (ny - o.y) * 60; o.x = nx; o.y = ny;
      const 过 = o.y - o.L > 阈();
      if (过 !== o.过) { o.过 = 过; if (过 && navigator.vibrate) try { navigator.vibrate(4); } catch (er) { /* 不支持 */ } }
    }
    function 上(e) { if (!o.拖) return; if (o.动 < 6) { o.拖 = false; 坠.classList.remove('拖'); o.自拉(); return; } 放(); void e; }
    坠.addEventListener('pointerdown', 下);
    坠.addEventListener('pointermove', 移);
    坠.addEventListener('pointerup', 上);
    坠.addEventListener('pointercancel', 上);
    坠.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.自拉(); } });
    坠.addEventListener('click', e => { if (e.detail === 0) o.自拉(); }); // 读屏和键盘的点击
    /* 点、回车、滚轮：自动拉一下 */
    o.自拉 = () => { if (o.自 || o.拖) return; o.自 = { t: 0 }; };
    o.走 = dt => {
      o.时 += dt;
      const L目 = 灯.态 === '暗' || 灯.态 === '关' ? o.长暗 : o.长亮;
      o.L += (L目 - o.L) * (1 - Math.exp(-dt * 5));
      if (o.自) {
        o.自.t += dt;
        const p = 夹(o.自.t / .34, 0, 1);
        o.y = o.L + 拉((阈() + 30) * 缓入出(p) * 1.4); o.x *= .9;
        if (p >= 1) { o.自 = null; o.y = o.L + 阈() + 5; 放(); }
      } else if (!o.拖) {
        const 摆 = 少动.matches ? 0 : Math.sin(o.时 * 1.15) * 7 + Math.sin(o.时 * .43 + 1) * 4;
        const fx = -38 * (o.x - 摆) - 3.2 * o.vx, fy = -70 * (o.y - o.L) - 7 * o.vy;
        o.vx += fx * dt; o.vy += fy * dt; o.x += o.vx * dt; o.y += o.vy * dt;
        if (少动.matches) { o.x = 0; o.y = o.L; }
      }
      o.ax = (o.心 || 0) + 灯.移;
      if (灯.态 === '暗') { const 张 = 夹((o.y - o.L) / 阈(), 0, 1.2); if (Math.abs(张 - (o.张 || 0)) > .005) { o.张 = 张; const v = (.1 + .16 * 张).toFixed(3); for (const d of 泡们) d.style.setProperty('--泡', v); 线.style.opacity = (.5 + .4 * 张).toFixed(3); } }
      else if (o.张) { o.张 = 0; 线.style.opacity = ''; }
      const x = o.ax + o.x, y = o.ay + o.y;
      const 弯 = -o.vx * .02 + o.x * .25;
      线.setAttribute('d', `M${o.ax.toFixed(1)} ${o.ay - 2}Q${(o.ax + o.x * .5 + 弯).toFixed(1)} ${(y * .55).toFixed(1)} ${x.toFixed(1)} ${(y + 1).toFixed(1)}`);
      const 斜 = Math.atan2(o.x, Math.max(20, o.y)) * -57.3 * .6;
      坠.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${斜.toFixed(2)}deg)`;
    };
    void 区;
    return o;
  })();
  /* 暗着时滚轮、上滑、方向键都当拉一下 */
  addEventListener('wheel', e => { if (灯.态 === '暗' && e.deltaY > 4) 绳.自拉(); }, { passive: true });
  let 触起 = null;
  addEventListener('touchstart', e => { 触起 = 灯.态 === '暗' ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', e => {
    if (灯.态 !== '暗' && 灯.态 !== '开') return;
    e.preventDefault();
    if (触起 != null && 触起 - e.touches[0].clientY > 30 && !e.target.closest('.坠')) { 触起 = null; 绳.自拉(); }
  }, { passive: false });
  addEventListener('keydown', e => {
    if (灯.态 !== '暗') return;
    if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key) && !e.target.closest('.坠')) { e.preventDefault(); 绳.自拉(); }
  });

  /* ---------- 画一帧 ---------- */
  let 视差 = { x: 0, y: 0, tx: 0, ty: 0 };
  function 画帧() {
    if (!可画) return;
    const { a, b, t } = 角层();
    if (!好了(a)) return;
    const A = 纹[a], Bk = 好了(b) ? b : a, B = 纹[Bk];
    const ia = A.w / A.h, ca = 宽 / 高;
    const 近 = 小屏() ? 1.06 : 1.0;
    let sx = 1, sy = 1;
    if (ca > ia) sy = ia / ca; else sx = ca / ia;
    sx /= 近; sy /= 近;
    const fx = .5, fy = .44;
    const ox = 夹(fx - sx / 2, 0, 1 - sx), oy = 夹(fy - sy / 2, 0, 1 - sy);
    gl.viewport(0, 0, 宽, 高);
    gl.uniform4f(位置.uFit, sx, sy, ox, oy);
    /* 转头：旧的往转的方向滑出，新的从反方向滑进，中间一段才交叉 */
    const 向 = (角度[Bk].横 - 角度[a].横) || (角度[Bk].纵 - 角度[a].纵) * .6;
    const 幅 = 少动.matches ? 0 : .036;
    const 交 = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    const m = 夹((t - .34) / .32, 0, 1); const 混 = m * m * (3 - 2 * m);
    const 横向 = (角度[Bk].横 !== 角度[a].横);
    const dx0 = 横向 ? -向 * 交 * 幅 : 0, dy0 = 横向 ? 0 : -向 * 交 * 幅;
    const dx1 = 横向 ? 向 * (1 - 交) * 幅 : 0, dy1 = 横向 ? 0 : 向 * (1 - 交) * 幅;
    const 鼓 = 1 + Math.sin(Math.PI * t) * (少动.matches ? 0 : .012);
    gl.uniform3f(位置.uPar0, dx0 + 视差.x, dy0 + 视差.y, 鼓);
    gl.uniform3f(位置.uPar1, dx1 + 视差.x, dy1 + 视差.y, 鼓);
    gl.uniform1f(位置.uMix, Bk === a ? 0 : 混);
    gl.uniform2f(位置.uLipL, A.唇, B.唇);
    gl.uniform2f(位置.uTexel, 1 / A.w, 1 / A.h);
    gl.uniform1f(位置.uExpo, 灯.亮);
    gl.uniform1f(位置.uSplit, 状.分);
    gl.uniform1f(位置.uCompare, 状.对比 ? 1 : 0);
    const 调 = 变('--片调').split(/\s+/).map(Number);
    gl.uniform3f(位置.uTint, 调[0] || 1, 调[1] || 1, 调[2] || 1);
    gl.uniform1f(位置.uCon, parseFloat(变('--片对比')) || 1);
    const C = new Float32Array(30), K = new Float32Array(10), F = new Float32Array(10);
    渐.forEach((区, 边) => 区.forEach((r, j) => { const o = 边 * 5 + j; C.set(r.c, o * 3); K[o] = r.k; F[o] = r.f; }));
    gl.uniform3fv(位置.uC, C); gl.uniform1fv(位置.uK, K); gl.uniform1fv(位置.uF, F);
    const 绑 = (单元, t) => { gl.activeTexture(gl.TEXTURE0 + 单元); gl.bindTexture(gl.TEXTURE_2D, t); };
    绑(0, A.P); 绑(1, A.A); 绑(2, A.B); 绑(3, B.P); 绑(4, B.A); 绑(5, B.B);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- 主循环 ---------- */
  let 上次 = performance.now();
  const 帧时 = []; // 量帧时：window.台.帧时()
  function 循环(now) {
    const dt = Math.min(.05, (now - 上次) / 1000); 上次 = now;
    帧时.push(dt * 1000); if (帧时.length > 240) 帧时.shift();
    绳.走(dt); 走灯(dt); 走转(dt); 走渐(dt);
    视差.x += (视差.tx - 视差.x) * (1 - Math.exp(-dt * 6)); 视差.y += (视差.ty - 视差.y) * (1 - Math.exp(-dt * 6));
    if (Math.abs(视差.tx - 视差.x) > 1e-5 || Math.abs(视差.ty - 视差.y) > 1e-5) 脏 = true;
    if (脏) { 脏 = false; 画帧(); }
    requestAnimationFrame(循环);
  }

  /* ---------- 产品画法（SVG） ---------- */
  let 编号 = 0;
  function 产品(类, s, 大) {
    const id = 'g' + (编号++), h = s.色, 亮 = 调色(h, .38), 暗 = 调色(h, -.38), 中 = h;
    const 金 = `<linearGradient id="${id}m" x1="0" x2="1"><stop offset="0" style="stop-color:var(--金属暗)"/><stop offset=".35" style="stop-color:var(--金属亮)"/><stop offset=".62" style="stop-color:var(--金属中)"/><stop offset="1" style="stop-color:var(--金属暗)"/></linearGradient>`;
    const 闪 = s.质 === '珠光' ? `<pattern id="${id}p" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx=".8" cy=".8" r=".45" fill="#fff" opacity=".55"/><circle cx="2.3" cy="2.1" r=".3" fill="#fff" opacity=".35"/></pattern>` : '';
    const 光 = s.质 === '水光' ? .55 : s.质 === '缎光' ? .32 : .16;
    if (类.形 === '管') return `<svg viewBox="0 0 40 100" aria-hidden="true"><defs>${金}<linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="${暗}"/><stop offset=".4" stop-color="${亮}"/><stop offset=".7" stop-color="${中}"/><stop offset="1" stop-color="${暗}"/></linearGradient></defs>
      <g class="芯"><path d="M11 56V26c0-5 3-9 8-11l10-5c1 0 1 0 1 1v45z" fill="url(#${id}c)"/><path d="M15 54V27c0-3 1-6 4-8" stroke="#fff" stroke-opacity="${光}" stroke-width="2" fill="none" stroke-linecap="round"/></g>
      <rect x="8" y="52" width="24" height="12" rx="1.5" fill="url(#${id}m)"/><rect x="6" y="63" width="28" height="35" rx="2" fill="url(#${id}m)"/><rect x="6" y="63" width="28" height="2" fill="#000" opacity=".25"/></svg>`;
    if (类.形 === '笔') return `<svg viewBox="0 0 40 100" aria-hidden="true"><defs>${金}</defs>
      <g class="芯"><path d="M16 30l4-22 4 22z" fill="${中}"/><path d="M14 44l2-14h8l2 14z" fill="#d9b48a"/></g><rect x="14" y="44" width="12" height="52" rx="1.5" fill="url(#${id}m)"/><rect x="14" y="44" width="12" height="3" fill="${中}"/></svg>`;
    if (类.形 === '盒') return `<svg viewBox="0 0 44 100" aria-hidden="true"><defs>${金}<radialGradient id="${id}c" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${亮}"/><stop offset=".55" stop-color="${中}"/><stop offset="1" stop-color="${暗}"/></radialGradient>${闪}</defs>
      <rect x="2" y="48" width="40" height="44" rx="6" fill="url(#${id}m)"/><rect x="6" y="52" width="32" height="36" rx="3.5" class="芯" fill="url(#${id}c)"/><path d="M10 58h24M10 64h24M10 70h24M10 76h24M10 82h24" stroke="#fff" stroke-opacity=".07"/></svg>`;
    return `<svg viewBox="0 0 44 100" aria-hidden="true"><defs>${金}<radialGradient id="${id}c" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${亮}"/><stop offset=".55" stop-color="${中}"/><stop offset="1" stop-color="${暗}"/></radialGradient>${闪}</defs>
      <circle cx="22" cy="74" r="20" fill="url(#${id}m)"/><circle cx="22" cy="74" r="16.5" fill="url(#${id}c)" class="芯"/>${闪 ? `<circle cx="22" cy="74" r="16.5" fill="url(#${id}p)"/>` : ''}<path d="M12 70a11 11 0 0 1 14-7" stroke="#fff" stroke-opacity="${光}" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  }

  /* ---------- 货架 ---------- */
  const 色排 = $('.色排'), 浓 = $('.浓 input'), 浓数 = $('.浓数');
  const 类钮 = $$('.类钮');
  function 显类(i, 聚焦) {
    状.类 = i;
    类钮.forEach((b, j) => { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
    const c = 类别[i];
    色排.textContent = ''; 色排.setAttribute('aria-label', c.中);
    c.色.forEach((s, j) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = '品'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', `${s.名} ${s.色} ${s.质}`);
      b.innerHTML = 产品(c, s);
      b.addEventListener('click', () => 选色(i, 状.妆[i].色 === j ? -1 : j));
      b.addEventListener('pointerenter', () => 写色名(c, s));
      b.addEventListener('pointerleave', () => 写色名());
      b.addEventListener('focus', () => 写色名(c, s));
      b.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); const n = 色排.children[(j + d + c.色.length) % c.色.length]; n.focus(); }
      });
      色排.appendChild(b);
    });
    同步货架();
    if (聚焦) 类钮[i].focus();
  }
  function 写色名(c, s) {
    if (!c) { c = 类别[状.类]; const k = 状.妆[状.类].色; s = k >= 0 ? c.色[k] : null; }
    $('.色中').textContent = s ? s.名 : '';
    $('.色码').innerHTML = s ? `<i style="--点:${s.色}"></i>${s.色}` : '';
    $('.色质').textContent = s ? `${s.质} ${质英[s.质] || ''}` : '';
  }
  function 同步货架() {
    const x = 状.妆[状.类];
    $$('.品', 色排).forEach((b, j) => { b.setAttribute('aria-checked', String(j === x.色)); b.tabIndex = (j === x.色 || (x.色 < 0 && j === 0)) ? 0 : -1; });
    浓.value = Math.round(x.浓 * 100); 浓数.textContent = 浓.value; 浓.style.setProperty('--满', 浓.value + '%');
    类钮.forEach((b, j) => { let d = $('.有', b); if (状.妆[j].色 >= 0 && !d) { d = document.createElement('i'); d.className = '有'; b.appendChild(d); } else if (状.妆[j].色 < 0 && d) d.remove(); });
    写色名();
  }
  function 选色(类i, j) {
    状.妆[类i].色 = j; 定目标(1, 状.妆); 同步货架(); 标近(-1);
  }
  类钮.forEach((b, i) => {
    b.addEventListener('click', () => 显类(i));
    b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); 显类((i + d + 类钮.length) % 类钮.length, true); } });
  });
  浓.addEventListener('input', () => { 状.妆[状.类].浓 = 浓.value / 100; 浓数.textContent = 浓.value; 浓.style.setProperty('--满', 浓.value + '%'); 定目标(1, 状.妆); });

  /* ---------- 对比 ---------- */
  const 分 = $('.分'), 分把 = $('.分把'), 对比钮 = $('.对比钮');
  function 设对比(开) {
    状.对比 = 开; 分.hidden = !开; 对比钮.setAttribute('aria-pressed', String(开));
    分.tabIndex = 开 ? 0 : -1; 脏 = true;
    if (开) { 定目标(0, 状.对比妆, true); 写分(); }
  }
  function 写分() { 分.style.setProperty('--分', (状.分 * 100).toFixed(2)); 分.setAttribute('aria-valuenow', Math.round(状.分 * 100)); 脏 = true; }
  对比钮.addEventListener('click', () => 设对比(!状.对比));
  分把.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); 分把.setPointerCapture(e.pointerId);
    const r = 镜.getBoundingClientRect();
    const 移 = ev => { 状.分 = 夹((ev.clientX - r.left) / r.width, .04, .96); 写分(); };
    const 停 = () => { 分把.removeEventListener('pointermove', 移); 分把.removeEventListener('pointerup', 停); 分把.removeEventListener('pointercancel', 停); };
    分把.addEventListener('pointermove', 移); 分把.addEventListener('pointerup', 停); 分把.addEventListener('pointercancel', 停);
  });
  分.addEventListener('keydown', e => { const d = { ArrowRight: .03, ArrowLeft: -.03 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); 状.分 = 夹(状.分 + d, .04, .96); 写分(); } });

  /* ---------- 最近 ---------- */
  const 近排 = $('.近排');
  const 近 = []; // {名, 妆, 图}
  let 存号 = 0;
  function 标近(k) { $$('.近', 近排).forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); }
  function 画近() {
    近排.textContent = '';
    近.forEach((x, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button'); b.type = 'button'; b.className = '近';
      b.innerHTML = `<span class="近图">${x.图 ? `<img alt="" src="${x.图}">` : ''}</span><span></span>`;
      b.lastChild.textContent = x.名;
      b.addEventListener('click', () => {
        if (状.对比) { 状.对比妆 = 抄(x.妆); 状.对比名 = x.名; $('.分名A').textContent = x.名; 定目标(0, 状.对比妆); 标近(i); return; }
        状.妆 = 抄(x.妆); 定目标(1, 状.妆); 同步货架(); 标近(i);
      });
      li.appendChild(b); 近排.appendChild(li);
    });
  }
  /* 快照：当场画一帧读出来，不留绘图缓冲 */
  function 快照(妆, 宽px, 高px) {
    if (!可画 || !好了(正)) return Promise.resolve('');
    const 存 = { 路: 转.路, s: 转.s, 对: 状.对比, 亮: 灯.亮, 视: { ...视差 } };
    const 旧 = 渐[1].map(r => ({ ...r, c: r.c.slice(), tc: r.tc.slice() }));
    转.路 = [正]; 转.s = 0; 状.对比 = false; 灯.亮 = 1; 视差.x = 视差.y = 0;
    定目标(1, 妆, true); 画帧();
    const c = document.createElement('canvas'); c.width = 宽px; c.height = 高px;
    const x = c.getContext('2d');
    let sw, sh, sx, sy;
    if (宽px < 160) { sw = sh = Math.min(宽, 高) * .56; sx = (宽 - sw) / 2; sy = 高 * .45 - sh / 2; } // 小圆图：只取脸
    else { const r = 宽px / 高px; if (宽 / 高 > r) { sh = 高; sw = 高 * r; } else { sw = 宽; sh = 宽 / r; } sx = (宽 - sw) / 2; sy = (高 - sh) * .4; }
    x.drawImage(画, sx, sy, sw, sh, 0, 0, 宽px, 高px);
    转.路 = 存.路; 转.s = 存.s; 状.对比 = 存.对; 灯.亮 = 存.亮; Object.assign(视差, 存.视);
    渐[1].forEach((r, i) => Object.assign(r, 旧[i])); 脏 = true;
    return new Promise(ok => { try { c.toBlob(b => ok(b ? URL.createObjectURL(b) : ''), 'image/webp', .86); } catch (e) { ok(''); } }); // 压图放到后台，不卡帧
  }
  $('.存钮').addEventListener('click', async () => {
    存号++;
    const 名 = '妆 ' + String(存号).padStart(2, '0');
    近.splice(1, 0, { 名, 妆: 抄(状.妆), 图: await 快照(状.妆, 104, 104) });
    if (近.length > 4) 近.pop();
    画近(); 标近(1);
  });
  $('.卸钮').addEventListener('click', () => { 状.妆 = 空妆(); 定目标(1, 状.妆); 同步货架(); 标近(0); });

  let 快照好 = false;
  function 初快照() {
    if (快照好) return;
    载角(正).then(async () => {
      if (快照好) return; 快照好 = true;
      const 歇 = () => new Promise(r => setTimeout(r, 60)); // 一帧只拍一张，不卡
      近.length = 0;
      近.push({ 名: 字.素颜 || '', 妆: 空妆(), 图: await 快照(空妆(), 104, 104) }); await 歇();
      for (const p of (列.妆容 || []).slice(0, 2)) { 近.push({ 名: p.名, 妆: 解妆(p), 图: await 快照(解妆(p), 104, 104) }); await 歇(); }
      画近();
      const 卡 = $$('.妆');
      for (let i = 0; i < 卡.length; i++) { await 歇(); const im = $('.妆照', 卡[i]); im.onload = () => im.classList.add('好'); im.src = await 快照(解妆(列.妆容[i]), 480, 600); }
    });
  }

  /* ---------- 角度按钮、拖着转 ---------- */
  $$('.角').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === 正)); b.setAttribute('aria-label', `${角度[i].中} ${角度[i].英}`); b.addEventListener('click', () => 去角(i)); });
  (() => {
    let 起 = null;
    镜.addEventListener('pointerdown', e => {
      if (e.target.closest('.分把') || 灯.态 !== '亮') return;
      起 = { x: e.clientX, y: e.clientY, t: performance.now(), 定: null, id: e.pointerId, 触: e.pointerType !== 'mouse', 样: [] };
    });
    镜.addEventListener('pointermove', e => {
      const r = 镜.getBoundingClientRect();
      if (e.pointerType === 'mouse' && !少动.matches) { 视差.tx = -((e.clientX - r.left) / r.width - .5) * .008; 视差.ty = -((e.clientY - r.top) / r.height - .5) * .006; }
      if (!起 || e.pointerId !== 起.id) return;
      const dx = e.clientX - 起.x, dy = e.clientY - 起.y;
      if (!起.定) {
        if (Math.hypot(dx, dy) < 7) return;
        if (Math.abs(dx) > Math.abs(dy)) 起.定 = '横';
        else if (!起.触) 起.定 = '竖';
        else { 起 = null; return; }
        镜.setPointerCapture(e.pointerId);
        const 今 = 当前角(), 排 = 起.定 === '横' ? 横排 : 竖排;
        if (!排.includes(今)) { 起 = null; 去角(正); return; }
        排.forEach(载角);
        转.路 = 排.slice(); 转.s = 排.indexOf(今); 转.弹 = false; 转.拖 = true; 起.s0 = 转.s;
      }
      const 量 = 起.定 === '横' ? dx / (r.width * .42) : dy / (r.height * .42);
      const n = 转.路.length - 1;
      let s = 起.s0 + 量;
      if (s < 0) s = -(1 - 1 / (1 - s * 2)) / 2; if (s > n) s = n + (1 - 1 / (1 + (s - n) * 2)) / 2; // 到头了有阻力
      转.s = s; 脏 = true;
      起.样.push([performance.now(), s]); if (起.样.length > 6) 起.样.shift();
    });
    const 松 = e => {
      if (!起 || e.pointerId !== 起.id) return;
      if (起.定) {
        const y = 起.样, 速 = y.length > 1 ? (y[y.length - 1][1] - y[0][1]) / Math.max(.016, (y[y.length - 1][0] - y[0][0]) / 1000) : 0;
        转.拖 = false; 转.v = 速;
        转.目 = 夹(Math.round(转.s + 速 * .18), 0, 转.路.length - 1); 转.弹 = true;
        if (少动.matches) { 转.s = 转.目; 转.弹 = false; 收路(); }
        标角(转.路[转.目]);
      }
      起 = null;
    };
    镜.addEventListener('pointerup', 松); 镜.addEventListener('pointercancel', 松);
    镜.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { 视差.tx = 视差.ty = 0; } });
    镜.addEventListener('keydown', e => {
      if (灯.态 !== '亮' || e.target !== 镜) return;
      const 今 = 当前角(), a = 角度[今];
      const 找 = (h, v) => 角度.findIndex(x => (x.横 || 0) === h && (x.纵 || 0) === v);
      let k = -1;
      if (e.key === 'ArrowLeft') k = 找((a.横 || 0) - 1, a.纵 || 0);
      if (e.key === 'ArrowRight') k = 找((a.横 || 0) + 1, a.纵 || 0);
      if (e.key === 'ArrowUp') k = 找(a.横 || 0, (a.纵 || 0) - 1);
      if (e.key === 'ArrowDown') k = 找(a.横 || 0, (a.纵 || 0) + 1);
      if (/^Arrow/.test(e.key)) { e.preventDefault(); if (k >= 0) 去角(k); }
    });
  })();

  /* ---------- 色号表 ---------- */
  const 色表 = $('.色表');
  类别.forEach((c, i) => {
    const 行 = document.createElement('div'); 行.className = '色行 揭'; 行.style.setProperty('--序', i);
    行.innerHTML = `<p class="色行题"></p><div class="色格"></div>`;
    行.firstChild.textContent = c.中; const sm = document.createElement('small'); sm.textContent = c.英; 行.firstChild.appendChild(sm);
    c.色.forEach((s, j) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = '色卡';
      b.innerHTML = 产品(c, s) + `<b></b><code>${s.色}</code><small>${s.质} ${质英[s.质] || ''}</small>`;
      b.querySelector('b').textContent = s.名;
      b.addEventListener('click', () => { 显类(i); 选色(i, j); $('#台').scrollIntoView({ behavior: 少动.matches ? 'auto' : 'smooth' }); });
      行.lastChild.appendChild(b);
    });
    色表.appendChild(行);
  });

  /* ---------- 妆容 ---------- */
  $$('.妆').forEach((li, i) => {
    const p = 列.妆容[i], 妆 = 解妆(p);
    li.classList.add('揭');
    const 点 = $('.妆点', li);
    类别.forEach(c => { const k = 妆[c.序].色; if (k < 0) return; const d = document.createElement('i'); d.style.setProperty('--点', c.色[k].色); d.title = `${c.中} ${c.色[k].名}`; 点.appendChild(d); });
    $('.妆钮', li).addEventListener('click', () => { 状.妆 = 抄(妆); 定目标(1, 状.妆); 同步货架(); 标近(-1); $('#台').scrollIntoView({ behavior: 少动.matches ? 'auto' : 'smooth' }); });
  });
  $$('.段头, .约表').forEach(el => el.classList.add('揭'));

  /* ---------- 预约 ---------- */
  const 表 = $('.约表');
  表.addEventListener('submit', e => { e.preventDefault(); const o = $('.交示', 表); o.hidden = false; o.style.animation = 'none'; void o.offsetWidth; o.style.animation = ''; });

  /* ---------- 页内跳转、进场 ---------- */
  $$('[data-滚到]').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href'); if (!h || h[0] !== '#') return;
    const t = document.getElementById(decodeURIComponent(h.slice(1))); if (!t) return;
    e.preventDefault(); t.scrollIntoView({ behavior: 少动.matches ? 'auto' : 'smooth' });
  }));
  const 看 = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('见'); 看.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.揭').forEach(el => 看.observe(el));
  const 顶 = $('.顶');
  addEventListener('scroll', () => 顶.classList.toggle('浮', scrollY > 40), { passive: true });

  /* ---------- 起步 ---------- */
  function 换搭配() { 造灯泡(); 写灯(); 量(); 脏 = true; }
  try { 可画 = 建GL(); } catch (e) { console.warn(e); 可画 = false; }
  if (!可画) { 镜.style.background = `center/cover url("${角度[正]?.图}")`; }
  造灯泡(); 显类(0); 定目标(1, 状.妆, true); 定目标(0, 状.对比妆, true);
  量(); 写灯();
  载角(正).then(async () => { for (const i of 横排.concat(竖排)) { await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 400 })); await 载角(i); } });
  new ResizeObserver(量).observe(镜);
  addEventListener('resize', 量);
  requestAnimationFrame(t => { 上次 = t; 循环(t); });

  /* 给验收脚本用的入口 */
  window.台 = {
    开灯: () => 绳.自拉(), 立即开灯: () => { 开灯(); 灯.t = 5000; },
    选: (类名, 色名) => { const c = 类别.find(x => x.中 === 类名); if (!c) return; 显类(c.序); 选色(c.序, c.色.findIndex(s => s.名 === 色名)); },
    浓: (类名, v) => { const c = 类别.find(x => x.中 === 类名); 状.妆[c.序].浓 = v / 100; 定目标(1, 状.妆); 同步货架(); },
    角: k => 去角(typeof k === 'number' ? k : 角度.findIndex(a => a.中 === k)),
    转到: s => { 转.路 = 横排.slice(); 转.s = s; 转.目 = s; 脏 = true; },
    对比: (开, x) => { 设对比(开); if (x != null) { 状.分 = x; 写分(); } },
    妆: i => { 状.妆 = 解妆(列.妆容[i]); 定目标(1, 状.妆, true); 同步货架(); },
    换搭配,
    帧时: () => { const a = 帧时.slice().sort((x, y) => x - y); return { 均: a.reduce((s, x) => s + x, 0) / a.length, 中: a[a.length >> 1], 九五: a[Math.floor(a.length * .95)], 最大: a[a.length - 1], 数: a.length }; },
    清帧时: () => { 帧时.length = 0; },
    状态: () => ({ 灯: 灯.态, 亮: 灯.亮, 角: 当前角(), 好: 纹.map((x, i) => 好了(i)), 唇: 纹.map((x, i) => 好了(i) ? +x.唇.toFixed(3) : null) })
  };
})();
