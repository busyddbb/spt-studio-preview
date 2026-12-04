// 像不像：node 像不像.mjs <参考网址或目录> <复刻网址或目录> [--宽 1440,390] [--高 900] [--等 3000] [--到 结果目录] [--静]
// 用本机 Chrome 无头截首屏，PNG 自己解，缩到 1/4 灰度逐像素比，打相似分（0–100）并出差异图（不同处标红）。
// 只用于「先用原内容 1:1 复刻」那一步；换了内容的模板不拿它打分。截图前两边都定格：片子回第一帧、循环动画停在起点、进场动画到终态。
// --静 让两边都按系统「减少动态」出图；--等 是载完后再等几毫秒（默认 3000）。
// 结果默认放系统临时目录 像不像/<时间>/，--到 可指定上一级目录；每次运行一个新目录，旧结果不删。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import {spawn} from 'node:child_process';

const 参 = process.argv.slice(2);
const 取 = (名, 默认) => { const i = 参.indexOf(名); return i >= 0 ? 参[i + 1] : 默认; };
const 位置 = 参.filter((x, i) => !x.startsWith('--') && !['--宽', '--高', '--出', '--到', '--等'].includes(参[i - 1]));
if (位置.length !== 2) { console.error('用法：node 像不像.mjs <参考网址或目录> <复刻网址或目录> [--宽 1440,390] [--高 900] [--等 3000] [--到 结果目录] [--静]'); process.exit(2); }
const 宽们 = 取('--宽', '1440,390').split(',').map(Number);
const 时间 = new Date().toLocaleString('sv-SE').replace(/[: ]/g, '-');
const 上级 = path.resolve(取('--到', 取('--出', path.join(os.tmpdir(), '像不像'))));
const 静 = 参.includes('--静');
const 门槛 = 24; // 灰度差在 24 以内算一样

function 找浏览器() {
  const 候选 = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', process.env.CHROME].filter(Boolean);
  const 有 = 候选.find(f => fs.existsSync(f));
  if (!有) throw Error('找不到 Chrome：装 Google Chrome，或用环境变量 CHROME 指到浏览器可执行文件');
  return 有;
}

const 类型 = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2'};
function 开服务(目录) {
  return new Promise(好 => {
    const 服 = http.createServer((请, 应) => {
      let 路 = decodeURIComponent(new URL(请.url, 'http://x').pathname);
      if (路.endsWith('/')) 路 += 'index.html';
      const 文件 = path.join(目录, path.normalize(路));
      if (!文件.startsWith(目录) || !fs.existsSync(文件) || fs.statSync(文件).isDirectory()) { 应.writeHead(404); return 应.end(); }
      应.writeHead(200, {'content-type': 类型[path.extname(文件).toLowerCase()] || 'application/octet-stream'});
      fs.createReadStream(文件).pipe(应);
    });
    服.listen(0, '127.0.0.1', () => 好(服));
  });
}
async function 地址(目标) {
  if (/^https?:\/\//.test(目标)) return {网址: 目标};
  let 目录 = path.resolve(目标);
  if (fs.existsSync(path.join(目录, 'site', 'index.html'))) 目录 = path.join(目录, 'site');
  else if (fs.existsSync(path.join(目录, 'payload', 'site', 'index.html'))) 目录 = path.join(目录, 'payload', 'site');
  if (!fs.existsSync(path.join(目录, 'index.html'))) throw Error(目标 + ' 里没有 index.html');
  const 服 = await 开服务(目录);
  return {网址: `http://127.0.0.1:${服.address().port}/`, 服};
}

// 一个浏览器进程，经 --remote-debugging-pipe 发指令：按设备宽高出图，等字体和进场动画落定再截。
function 开浏览器(路径) {
  const 资料 = fs.mkdtempSync(path.join(os.tmpdir(), '像不像-'));
  const 子 = spawn(路径, ['--headless=new', '--remote-debugging-pipe', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${资料}`, 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']});
  const 等回 = new Map(), 等事 = new Map();
  let 号 = 0, 缓 = Buffer.alloc(0), 会话, 主文档;
  子.stdio[4].on('data', 块 => {
    缓 = Buffer.concat([缓, 块]);
    let i;
    while ((i = 缓.indexOf(0)) >= 0) {
      const 信 = JSON.parse(缓.subarray(0, i).toString('utf8'));
      缓 = 缓.subarray(i + 1);
      if (信.id && 等回.has(信.id)) { const [好, 坏] = 等回.get(信.id); 等回.delete(信.id); 信.error ? 坏(Error(信.error.message)) : 好(信.result); }
      else if (信.method === 'Network.responseReceived' && 信.params?.type === 'Document') 主文档 = 信.params.response;
      else if (信.method && 等事.has(信.method)) { 等事.get(信.method)(); 等事.delete(信.method); }
    }
  });
  const 发 = (method, params = {}, 带会话 = true) => new Promise((好, 坏) => {
    const id = ++号;
    等回.set(id, [好, 坏]);
    子.stdio[3].write(JSON.stringify({id, method, params, ...(带会话 && 会话 ? {sessionId: 会话} : {})}) + '\0');
  });
  const 等 = 名 => new Promise(好 => 等事.set(名, 好));
  const 歇 = 毫秒 => new Promise(好 => setTimeout(好, 毫秒));
  return {
    async 起() {
      const {targetInfos} = await 发('Target.getTargets', {}, false);
      会话 = (await 发('Target.attachToTarget', {targetId: targetInfos.find(t => t.type === 'page').targetId, flatten: true}, false)).sessionId;
      await 发('Page.enable');
      await 发('Network.enable');
    },
    async 截(网址, 宽, 高, 文件) {
      await 发('Emulation.setDeviceMetricsOverride', {width: 宽, height: 高, deviceScaleFactor: 1, mobile: 宽 < 600});
      await 发('Emulation.setTouchEmulationEnabled', {enabled: 宽 < 600});
      await 发('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 静 ? 'reduce' : 'no-preference'}]});
      const 载完 = 等('Page.loadEventFired');
      主文档 = null;
      const 去 = await 发('Page.navigate', {url: 网址});
      if (去.errorText) throw Error(`${网址} 打不开（${去.errorText}），不打分`);
      await Promise.race([载完, 歇(30000)]);
      if (主文档 && 主文档.status !== 200) throw Error(`${网址} 返回 ${主文档.status}，不打分`);
      const 有东西 = (await 发('Runtime.evaluate', {returnByValue: true, expression: `!!document.body && (document.body.innerText.trim().length > 0 || document.querySelector('img,video,canvas,svg') !== null)`})).result.value;
      if (!有东西) throw Error(`${网址} 是空白页，不打分`);
      await 发('Runtime.evaluate', {expression: 'document.fonts ? document.fonts.ready.then(() => 1) : 1', awaitPromise: true});
      await 歇(Number(取('--等', 3000)));
      // 定格：两边的片子都回到第一帧、循环动画停在起点、进场动画直接到终态，比的是版面不是播到哪一帧。
      await 发('Runtime.evaluate', {awaitPromise: true, expression: `Promise.all([...document.querySelectorAll('video')].map(v => new Promise(r => { v.pause(); if (v.currentTime === 0) return r(); v.addEventListener('seeked', r, {once: true}); v.currentTime = 0; setTimeout(r, 1500); }))).then(() => { for (const a of document.getAnimations()) { try { a.effect.getComputedTiming().iterations === Infinity ? (a.pause(), a.currentTime = 0) : a.finish(); } catch (e) {} } return 1; })`});
      await 歇(400);
      const {data} = await 发('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false});
      fs.writeFileSync(文件, Buffer.from(data, 'base64'));
    },
    async 关() {
      await 发('Browser.close', {}, false).catch(() => {});
      await 歇(300); 子.kill(); fs.rmSync(资料, {recursive: true, force: true});
    }
  };
}

function 解PNG(文件) {
  const b = fs.readFileSync(文件);
  let i = 8, 宽, 高, 深, 色;
  const 数据 = [];
  while (i < b.length) {
    const 长 = b.readUInt32BE(i), 型 = b.toString('ascii', i + 4, i + 8);
    const 块 = b.subarray(i + 8, i + 8 + 长);
    if (型 === 'IHDR') { 宽 = 块.readUInt32BE(0); 高 = 块.readUInt32BE(4); 深 = 块[8]; 色 = 块[9]; }
    else if (型 === 'IDAT') 数据.push(块);
    else if (型 === 'IEND') break;
    i += 12 + 长;
  }
  const 每像素 = {0: 1, 2: 3, 4: 2, 6: 4}[色];
  if (深 !== 8 || !每像素) throw Error('只认 8 位灰度或 RGB(A) PNG：' + 文件);
  const 原 = zlib.inflateSync(Buffer.concat(数据));
  const 行长 = 宽 * 每像素, 像 = Buffer.alloc(行长 * 高);
  for (let y = 0; y < 高; y++) {
    const 滤 = 原[y * (行长 + 1)], 入 = y * (行长 + 1) + 1, 出位 = y * 行长;
    for (let x = 0; x < 行长; x++) {
      const a = x >= 每像素 ? 像[出位 + x - 每像素] : 0, 上 = y ? 像[出位 - 行长 + x] : 0, c = y && x >= 每像素 ? 像[出位 - 行长 + x - 每像素] : 0;
      let v = 原[入 + x];
      if (滤 === 1) v += a; else if (滤 === 2) v += 上; else if (滤 === 3) v += (a + 上) >> 1;
      else if (滤 === 4) { const p = a + 上 - c, pa = Math.abs(p - a), pb = Math.abs(p - 上), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? 上 : c; }
      像[出位 + x] = v & 255;
    }
  }
  const 灰 = new Float32Array(宽 * 高);
  for (let k = 0; k < 宽 * 高; k++) {
    const p = k * 每像素;
    灰[k] = 每像素 < 3 ? 像[p] : 0.299 * 像[p] + 0.587 * 像[p + 1] + 0.114 * 像[p + 2];
  }
  return {宽, 高, 灰};
}
function 缩(图, 倍 = 4) {
  const 宽 = Math.floor(图.宽 / 倍), 高 = Math.floor(图.高 / 倍), 灰 = new Float32Array(宽 * 高);
  for (let y = 0; y < 高; y++) for (let x = 0; x < 宽; x++) {
    let 和 = 0;
    for (let dy = 0; dy < 倍; dy++) for (let dx = 0; dx < 倍; dx++) 和 += 图.灰[(y * 倍 + dy) * 图.宽 + x * 倍 + dx];
    灰[y * 宽 + x] = 和 / (倍 * 倍);
  }
  return {宽, 高, 灰};
}

const 校表 = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const 校验 = buf => { let c = 0xffffffff; for (const x of buf) c = 校表[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function 写PNG(文件, 宽, 高, rgb) {
  const 块 = (型, 数) => { const 长 = Buffer.alloc(4); 长.writeUInt32BE(数.length); const 体 = Buffer.concat([Buffer.from(型, 'ascii'), 数]); const c = Buffer.alloc(4); c.writeUInt32BE(校验(体)); return Buffer.concat([长, 体, c]); };
  const 头 = Buffer.alloc(13); 头.writeUInt32BE(宽, 0); 头.writeUInt32BE(高, 4); 头[8] = 8; 头[9] = 2;
  const 行 = Buffer.alloc((宽 * 3 + 1) * 高);
  for (let y = 0; y < 高; y++) rgb.copy(行, y * (宽 * 3 + 1) + 1, y * 宽 * 3, (y + 1) * 宽 * 3);
  fs.writeFileSync(文件, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), 块('IHDR', 头), 块('IDAT', zlib.deflateSync(行)), 块('IEND', Buffer.alloc(0))]));
}

function 比(甲, 乙, 差图) {
  const 宽 = Math.min(甲.宽, 乙.宽), 高 = Math.min(甲.高, 乙.高);
  const rgb = Buffer.alloc(宽 * 高 * 3);
  let 同 = 0;
  for (let y = 0; y < 高; y++) for (let x = 0; x < 宽; x++) {
    const a = 甲.灰[y * 甲.宽 + x], d = Math.abs(a - 乙.灰[y * 乙.宽 + x]), p = (y * 宽 + x) * 3;
    if (d <= 门槛) { 同++; const v = 40 + a * 0.5; rgb[p] = rgb[p + 1] = rgb[p + 2] = v; }
    else { rgb[p] = 255; rgb[p + 1] = rgb[p + 2] = 40; }
  }
  写PNG(差图, 宽, 高, rgb);
  const 尺寸罚 = (宽 * 高) / Math.max(甲.宽 * 甲.高, 乙.宽 * 乙.高);
  return Math.round(同 / (宽 * 高) * 尺寸罚 * 1000) / 10;
}

fs.mkdirSync(上级, {recursive: true});
const 出 = fs.mkdtempSync(path.join(上级, 时间 + '-'));
const [参考, 复刻] = [await 地址(位置[0]), await 地址(位置[1])];
const 浏览器 = 开浏览器(找浏览器());
const 分们 = [];
try {
  await 浏览器.起();
  for (const 宽 of 宽们) {
    const 高 = Number(取('--高', 宽 < 600 ? 844 : 900));
    const 甲 = path.join(出, `参考-${宽}.png`), 乙 = path.join(出, `复刻-${宽}.png`);
    await 浏览器.截(参考.网址, 宽, 高, 甲);
    await 浏览器.截(复刻.网址, 宽, 高, 乙);
    const 分 = 比(缩(解PNG(甲)), 缩(解PNG(乙)), path.join(出, `差异-${宽}.png`));
    分们.push(分);
    console.log(`${宽}×${高}  相似 ${分} 分  差异图 ${path.join(出, `差异-${宽}.png`)}`);
  }
} catch (错) {
  console.error(错.message);
  process.exitCode = 1;
} finally { await 浏览器.关(); 参考.服?.close(); 复刻.服?.close(); }
if (!process.exitCode) console.log(`平均 ${Math.round(分们.reduce((a, b) => a + b, 0) / 分们.length * 10) / 10} 分（100 = 首屏逐像素一样；红处是不一样的地方）`);
