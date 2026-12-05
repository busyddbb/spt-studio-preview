const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, pad = n => String(n).padStart(2, '0');

const FILMS = [
  { n: '01', id: 270, t: '从渔火到世界之城', g: '深圳城市形象片', d: '01:54' },
  { n: '02', id: 269, t: '巧娘 · 上集', g: '国风剧情动画', d: '02:12' },
  { n: '03', id: 282, t: '新中式女装', g: '时尚广告', d: '00:28' },
  { n: '04', id: 272, t: '致敬经典名场面', g: '创意广告', d: '00:30' },
  { n: '05', id: 271, t: '管道里的古装喜剧', g: '品牌剧情短片', d: '01:11' },
  { n: '07', id: 267, t: '母女的淋浴时光', g: '卫浴产品广告', d: '00:57' },
  { n: '08', id: 343, t: '巧娘 · 下集', g: '国风剧情动画', d: '01:48' }
];
const SERV = [['剪辑', '内容', 'Editing'], ['AI 电影', '内容', 'AI films'], ['网站', '搭建', 'Websites'], ['Agent 工作流', '搭建', 'Agent workflows'], ['自定义工具', '搭建', 'Custom tools']];
const TOOLS = [['SPT Canvas', 'AI 视频创作画布', 'AI video creation canvas'], ['SPT Publish', '多平台内容发布', 'Multi-platform publishing']];

/* 一屏一站：开头、七部片、五项服务、两个工具、结尾 */
const STOPS = [{ k: 'hero', id: 'top' }, ...FILMS.map((f, i) => ({ k: 'film', i, id: i ? '' : 'films' })), ...SERV.map((s, i) => ({ k: 'serv', i, id: i ? '' : 'services' })), ...TOOLS.map((s, i) => ({ k: 'tool', i, id: i ? '' : 'tools' })), { k: 'end', id: 'end' }];
const track = $('#track'); STOPS.forEach(s => { const e = document.createElement('section'); if (s.id) e.id = s.id; track.appendChild(e); });

/* ---------- 播放层 ---------- */
const player = $('#player'), pVideo = $('#pVideo'), pName = $('#pName'), pNote = $('#pNote');
function openPlayer(i) {
  const f = FILMS[i]; pName.textContent = f.t; pNote.textContent = f.d; pVideo.poster = `media/films/film-${f.n}.webp`;
  pVideo.onerror = () => { pVideo.onerror = null; pNote.textContent = '影片暂时无法播放'; };
  pNote.textContent = '7 秒预览'; pVideo.loop = true; pVideo.src = `media/films/film-${f.n}.mp4`;
  if (player.showModal) player.showModal(); else player.setAttribute('open', '');
  document.body.style.overflow = 'hidden'; pVideo.play().catch(() => {}); $('#pClose').focus();
}
function onClosed() { pVideo.onerror = null; pVideo.pause(); pVideo.removeAttribute('src'); pVideo.load(); document.body.style.overflow = ''; }
player.addEventListener('close', onClosed);
$('#pClose').addEventListener('click', () => player.close ? player.close() : (player.removeAttribute('open'), onClosed()));
player.addEventListener('click', e => { if (e.target === player) player.close(); });

/* ---------- 不能跑时的平页 ---------- */
function flat() {
  document.documentElement.classList.add('flat-on'); $('#flat').hidden = false;
  const ol = $('#flatFilms'); FILMS.forEach((f, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = `${f.t} · ${f.d}`; b.style.cssText = 'font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left'; b.onclick = () => openPlayer(i); li.appendChild(b); ol.appendChild(li); });
}
const mq = matchMedia('(prefers-reduced-motion: reduce)'); mq.addEventListener('change', () => location.reload());
const cv = $('#gl'), gl = mq.matches ? null : cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) flat(); else boot();

function boot() {
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uRes,uBox;uniform vec3 uDeep,uMid,uLite;uniform float uAcc;uniform float uT,uFlow,uOpen,uTxtA,uStir;uniform vec3 uRip[6];uniform sampler2D uVid,uTxt;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*ns(p);p=p*2.03+vec2(11.7,3.1);a*=.5;}return s/.875;}
float H(vec2 p){
  vec2 q=vec2(fbm(p*.9+vec2(0.,uT*.06)),fbm(p*.9+vec2(5.2,1.3)-uT*.05));
  float h=fbm(p*.8+1.9*q+vec2(uT*.02,-uFlow));
  for(int i=0;i<6;i++){vec3 r=uRip[i];float d=length(p-r.xy);h+=.05*sin(d*16.-r.z*7.)*exp(-d*2.6)*exp(-r.z*1.3)*step(r.z,6.);}
  return h;}
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes,p=(gl_FragCoord.xy-.5*uRes)/uRes.y,P=p*1.5;
  float e=.012,h=H(P);vec2 g=vec2(H(P+vec2(e,0.))-h,H(P+vec2(0.,e))-h)/e;
  vec3 n=normalize(vec3(-g*(.5+uStir*.5),1.)),l=normalize(vec3(-.45,.6,.65));
  vec3 col=mix(uDeep,uMid,smoothstep(.22,.7,h));col=mix(col,uLite,smoothstep(.6,.95,h)*.75);
  float ac=smoothstep(.56,.7,fbm(P*.55+g*.06+vec2(7.3,uT*.03-uFlow*.7)))*smoothstep(.25,.6,h);col=mix(col,mix(vec3(1.,.36,.24),vec3(1.,.72,.5),smoothstep(.5,.9,h)),ac*uAcc);
  col*=.82+.3*dot(n,l);
  float sp=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),46.);
  /* 字沉在水面下，跟着水晃 */
  vec2 tuv=uv+n.xy*(.014+.16*(1.-uTxtA));float ta=texture2D(uTxt,tuv).a*uTxtA;
  col=mix(col,vec3(1.),ta*.97);
  /* 水面分开，露出片子 */
  vec2 c=vec2(0.,.035);float o=uOpen*uOpen*(3.-2.*uOpen);
  float d=box(p-c,uBox*mix(.2,1.,o),.03)+(h-.5)*mix(.5,.07,o)+(1.-o)*.5;
  float m=smoothstep(.004,-.004,d);
  vec2 vuv=(p-c)/(2.*uBox)+.5+n.xy*.05*smoothstep(-.09,0.,d);
  vec3 vid=texture2D(uVid,clamp(vuv,0.,1.)).rgb;
  vid*=mix(1.,.5,smoothstep(-.05,0.,d));
  col+=smoothstep(.022,0.,abs(d-.008))*.22*step(.01,uOpen);
  col=mix(col,vid,m);
  col+=sp*mix(.6,.1,m);
  gl_FragColor=vec4(col,1.);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  let pr; try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); } catch (e) { console.error(e); flat(); return; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uBox', 'uT', 'uFlow', 'uOpen', 'uTxtA', 'uStir', 'uRip', 'uVid', 'uTxt', 'uDeep', 'uMid', 'uLite', 'uAcc'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const mkTex = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 26, 168, 0])); return t; };
  mkTex(0); mkTex(1); gl.uniform1i(U.uVid, 0); gl.uniform1i(U.uTxt, 1);
  const put = (unit, src) => { gl.activeTexture(gl.TEXTURE0 + unit); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (e) {} };

  /* 片子：先放封面，片段能播了就换成会动的 */
  const posters = FILMS.map(f => { const im = new Image(); im.src = `media/films/film-${f.n}.webp`; return im; });
  const clip = document.createElement('video'); clip.muted = true; clip.loop = true; clip.playsInline = true; clip.preload = 'auto';
  let shown = -1, clipOf = -1;
  function showFilm(i) { if (i === shown) return; shown = i; clipOf = -1; clip.pause(); const im = posters[i]; if (im.complete && im.naturalWidth) put(0, im); else im.onload = () => { if (shown === i) put(0, im); };
    clip.src = `media/films/film-${FILMS[i].n}.mp4`; clip.play().then(() => { if (shown === i) clipOf = i; }).catch(() => {}); }

  /* 字：画在一张透明画布上，交给水面去折 */
  const tc = document.createElement('canvas'), tg = tc.getContext('2d'); let W = 0, H = 0, dpr = 1, txtKey = '';
  const LAT = '"Bricolage Grotesque","Noto Sans SC",sans-serif', ZH = '"Noto Sans SC","PingFang SC",sans-serif';
  function fit(text, font, maxW, maxH) { let s = maxH; tg.font = `${font.replace('%', s)}`; const w = tg.measureText(text).width; if (w > maxW) s = s * maxW / w; return s; }
  function drawText(st) {
    const cw = tc.width, ch = tc.height; tg.clearRect(0, 0, cw, ch); tg.fillStyle = '#fff'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
    const line = (text, font, y, maxW, maxH) => { const s = fit(text, font, maxW, maxH); tg.font = font.replace('%', s); tg.fillText(text, cw / 2, y); return s; };
    const B = `800 %px ${LAT}`, Z = `900 %px ${ZH}`, tall = ch > cw;
    if (st.k === 'hero') { const s = line('SPT', B, ch * .5 - ch * (tall ? .085 : .15), cw * .86, ch * (tall ? .2 : .34)); line('STUDIO', B, ch * .5 + s * .52 - ch * (tall ? .0 : .0) + ch * .02, cw * .86, s * .98); }
    else if (st.k === 'serv') { const w = SERV[st.i][0]; line(w, /[a-zA-Z]{3}/.test(w) ? `900 %px ${LAT}` : Z, ch * .47, cw * .84, ch * (tall ? .16 : .3)); }
    else if (st.k === 'tool') { const s = line(TOOLS[st.i][0], B, ch * .44, cw * .84, ch * .22); line(TOOLS[st.i][1], Z, ch * .44 + s * .78, cw * .8, Math.max(20 * dpr, s * .26)); }
    else if (st.k === 'end') { line('SPT STUDIO', B, ch * .47, cw * .88, ch * .26); }
    put(1, tc);
  }

  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
    tc.width = cv.width; tc.height = cv.height; txtKey = '';
    const asp = W / H, bw = Math.min(asp * .44, .31 * 16 / 9); gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uBox, bw, bw * 9 / 16);
  }
  addEventListener('resize', layout); layout();
  if (document.fonts) { document.fonts.load(`800 80px "Bricolage Grotesque"`, 'SPTUDIO'); document.fonts.load(`900 80px "Noto Sans SC"`, SERV.map(s => s[0]).join('') + '按项目报价视频创作画布多平台内容发布'); document.fonts.ready.then(() => txtKey = ''); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => txtKey = ''); }

  /* 手划过水面起波纹 */
  const rip = Array.from({ length: 6 }, () => ({ x: 0, y: 0, t: -99 })); let ri = 0, lx = -999, ly = -999, stir = 0;
  const drop = (x, y, now) => { rip[ri] = { x: (x - W / 2) / H * 1.5, y: (H / 2 - y) / H * 1.5, t: now }; ri = (ri + 1) % 6; };
  addEventListener('pointermove', e => { if (Math.hypot(e.clientX - lx, e.clientY - ly) < 70) return; lx = e.clientX; ly = e.clientY; drop(lx, ly, performance.now() / 1000); }, { passive: true });
  addEventListener('pointerdown', e => drop(e.clientX, e.clientY, performance.now() / 1000), { passive: true });

  /* ---------- 滚动和每一帧 ---------- */
  const N = STOPS.length - 1, caps = $$('.cap'), bar = $('#bar'), fName = $('#fName'), fInfo = $('#fInfo'), sInfo = $('#sInfo'), tInfo = $('#tInfo');
  const target = () => clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * N;
  const PALS = { hero: [.035, .09, .62, .07, .27, 1, .47, .78, 1, .9], film: [.02, .04, .3, .05, .16, .72, .35, .6, 1, 0], serv: [0, .25, .4, 0, .6, .74, .62, .97, .92, .55], tool: [.1, .06, .5, .3, .22, 1, .72, .7, 1, .3], end: [.035, .09, .62, .07, .27, 1, .47, .78, 1, .9] }, pal = PALS.hero.slice();
  let s = target(), last = 0, cur = -1, open = 0, rarr = new Float32Array(18);
  const inBox = e => { const asp = W / H, bw = Math.min(asp * .44, .31 * 16 / 9), x = (e.clientX - W / 2) / H, y = (H / 2 - e.clientY) / H - .035; return Math.abs(x) < bw && Math.abs(y) < bw * 9 / 16; };
  cv.addEventListener('click', e => { const st = STOPS[cur]; if (st && st.k === 'film' && open > .8 && inBox(e)) openPlayer(st.i); });
  cv.addEventListener('pointermove', e => { const st = STOPS[cur]; cv.style.cursor = st && st.k === 'film' && open > .8 && inBox(e) ? 'pointer' : ''; });
  $('#fPlay').addEventListener('click', () => { const st = STOPS[cur]; if (st && st.k === 'film') openPlayer(st.i); });

  function setStop(i) {
    cur = i; const st = STOPS[i];
    caps.forEach(c => c.classList.toggle('on', c.dataset.k === st.k));
    if (st.k === 'film') { const f = FILMS[st.i]; fName.textContent = f.t; fInfo.textContent = `${pad(st.i + 1)} / ${pad(FILMS.length)} · ${f.d} · ${f.g}`; showFilm(st.i); }
    if (st.k === 'serv') sInfo.textContent = `${pad(st.i + 1)} / 05 · ${SERV[st.i][1]} · ${SERV[st.i][2]}`;
    if (st.k === 'tool') tInfo.textContent = `${pad(st.i + 1)} / 02 · ${TOOLS[st.i][2]}`;
    txtKey = '';
  }
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { last = 0; return; }
    const t = now / 1000, dt = Math.min(.05, t - (last || t)) || .016; last = t;
    const tg2 = target(), v = tg2 - s; s += v * Math.min(1, dt * 5.5); stir += (clamp(Math.abs(v) * 1.4) - stir) * Math.min(1, dt * 4);
    const i = clamp(Math.round(s), 0, N), dist = Math.abs(s - i), near = ss(.46, .14, dist), st = STOPS[i];
    if (i !== cur) setStop(i);
    const key = i + ':' + tc.width; if (key !== txtKey) { txtKey = key; drawText(st); }
    open = st.k === 'film' ? near : 0; if (player.open) clip.pause(); else if (st.k === 'film' && clip.paused && clipOf === st.i) clip.play().catch(() => {});
    if (st.k === 'film' && clipOf === st.i && clip.readyState >= 2 && !player.open) put(0, clip);
    rip.forEach((r, k) => { rarr[k * 3] = r.x; rarr[k * 3 + 1] = r.y; rarr[k * 3 + 2] = t - r.t; });
    const pt = PALS[st.k], pk = Math.min(1, dt * 2.6); for (let k = 0; k < 10; k++) pal[k] += (pt[k] - pal[k]) * pk; gl.uniform3f(U.uDeep, pal[0], pal[1], pal[2]); gl.uniform3f(U.uMid, pal[3], pal[4], pal[5]); gl.uniform3f(U.uLite, pal[6], pal[7], pal[8]); gl.uniform1f(U.uAcc, pal[9]);
    gl.uniform1f(U.uT, t % 10000); gl.uniform1f(U.uFlow, s * .42); gl.uniform1f(U.uOpen, open); gl.uniform1f(U.uTxtA, st.k === 'film' ? 0 : near); gl.uniform1f(U.uStir, stir); gl.uniform3fv(U.uRip, rarr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    bar.style.transform = `scaleX(${s / N})`;
  }
  requestAnimationFrame(frame);
}
