// 模板检查：node 模板检查.mjs <站点目录或模板目录> [--禁词 本机文件] [--允许外链]
// 只用 Node 标准库。错一条打一行：哪个槽、差在哪、怎么改。全过退出码 0。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const 本目录 = path.dirname(fileURLToPath(import.meta.url));
const 必需变量 = ['--底', '--字', '--强调', '--标题字体', '--正文字体', '--小字字体', '--缓动-主', '--时长-快', '--时长-中', '--时长-慢', '--进场距离'];
const 清单字段 = ['对象', '触发', '起', '止', '时长', '缓动', '容差'];
const 图字段 = ['比例', '最小宽', '主体', '留字', '提示词'];
const 片字段 = ['比例', '最长毫秒', '最大MB', '静音循环'];
const 放行网址 = /^https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.w3\.org)(\/|$)/;
const 文字类 = /\.(html?|js|mjs|css|json|txt|md|svg|xml|webmanifest)$/i;

export function 检查(目标, 选项 = {}) {
  const 错 = [];
  const 报 = (槽, 差, 改) => 错.push(`[${槽}] ${差}${改 ? '。' + 改 : ''}`);
  const 根 = path.resolve(目标);
  let 模板根, 站;
  if (fs.existsSync(path.join(根, 'payload', 'site'))) { 模板根 = 根; 站 = path.join(根, 'payload', 'site'); }
  else if (fs.existsSync(path.join(根, 'site', 'index.html'))) { 模板根 = 根; 站 = path.join(根, 'site'); }
  else if (fs.existsSync(path.join(根, 'index.html'))) {
    站 = 根; 模板根 = path.dirname(根);
    if (path.basename(模板根) === 'payload' && fs.existsSync(path.join(模板根, '..', 'template.json'))) 模板根 = path.dirname(模板根);
  }
  else return [`[目录] ${目标} 里找不到 site/index.html。给模板目录、项目目录或 site 目录`];
  const 读 = f => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); // 换行归一，CRLF 不误报
  const 有 = f => fs.existsSync(f);

  // 一、文件齐
  const 清单文件 = path.join(模板根, 'template.json');
  const 动效文件 = [path.join(模板根, '动效清单.json'), path.join(模板根, 'payload', '动效清单.json')].find(有);
  for (const [名, 位] of [['template.json', 清单文件], ['site/index.html', path.join(站, 'index.html')], ['site/内容.js', path.join(站, '内容.js')], ['site/搭配.css', path.join(站, '搭配.css')], ['site/填.js', path.join(站, '填.js')]])
    if (!有(位)) 报('文件', `缺 ${名}`, '照 ben-site-template/模板格式.md 补上');
  if (错.length) return 错;
  if (!动效文件) 报('动效清单', '缺 动效清单.json', '没有动效清单不能入库；照模板格式.md 写对象、触发、起、止、时长、缓动、容差');

  let 模板;
  try { 模板 = JSON.parse(读(清单文件)); } catch (e) { return [`[template.json] 不是合法 JSON：${e.message}`]; }
  const 页 = 读(path.join(站, 'index.html'));
  const 样式 = 读(path.join(站, '搭配.css'));
  let 内容;
  try {
    const 沙箱 = {window: {}};
    vm.runInNewContext(读(path.join(站, '内容.js')), 沙箱, {timeout: 1000});
    内容 = 沙箱.window.内容;
  } catch (e) { return [`[内容.js] 运行出错：${e.message}`]; }
  if (!内容 || typeof 内容 !== 'object') return ['[内容.js] 没有 window.内容 = {…}'];
  for (const 类 of ['字', '图', '片', '链', '列表']) 内容[类] ??= {};

  if (读(path.join(站, '填.js')) !== 读(path.join(本目录, '填.js')))
    报('填.js', '和通用版不一样', `用 ${path.join('.agents/skills/ben-site-template/scripts', '填.js')} 覆盖，模板自己的动效写进别的文件`);
  const 序 = s => 页.search(new RegExp(`<script[^>]+src=["'](\\./)?${s}["']`));
  if (序('内容\\.js') < 0 || 序('填\\.js') < 0 || 序('内容\\.js') > 序('填\\.js'))
    报('index.html', '要先引 内容.js 再引 填.js', '在 </body> 前按 内容.js、填.js、模板自己的动效脚本 的顺序写 <script src>');
  if (!/<link[^>]+href=["'](\.\/)?搭配\.css["']/.test(页)) 报('index.html', '没引 搭配.css', '在 <head> 里加 <link rel="stylesheet" href="搭配.css">');

  // 二、槽位：页面标记 ↔ 内容 ↔ 槽位表
  const 槽表 = 模板.槽位表 || {};
  if (!模板.槽位表) 报('template.json', '没有 槽位表', '每个 data-字/图/片/链/列表 都要在槽位表里写一格');
  const 列表块 = [...页.matchAll(/<template\b([^>]*)>([\s\S]*?)<\/template>/g)];
  let 外页 = 页;
  for (const 块 of 列表块) 外页 = 外页.replace(块[0], '');
  const 标记 = html => {
    const 得 = [];
    for (const 签 of html.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
      const 属 = 签[2];
      for (const m of 属.matchAll(/\bdata-(字|图|片|链|列表)=["']([^"']*)["']/g))
        得.push({类: m[1], 名: m[2], 签: 签[1].toLowerCase(), 属, 撑满: /(^|\s)data-撑满(?=[\s=/]|$)/.test(属)});
    }
    return 得;
  };
  const 页标记 = 标记(外页);
  for (const t of 页标记.filter(t => t.类 === '列表')) 报(`列表·${t.名}`, 'data-列表 写在了普通标签上', '改成 <template data-列表="名字">，里面放一项的样子');
  const 用到 = {字: new Set(), 图: new Set(), 片: new Set(), 链: new Set(), 列表: new Set()};

  function 核(t, 值, 格, 槽名, 页内) {
    if (值 == null || 值 === '') return 报(槽名, '内容.js 里没有值', 页内 ? `在 内容.${t.类} 里加 ${t.名}: …` : `给每一项加 ${t.名}`);
    if (!格) return 报(槽名, '槽位表里没写这一格', `在 template.json 槽位表.${页内 ? t.类 : '列表.…项.' + t.类} 里加「${t.名}」`);
    if (t.类 === '字') {
      const 字数 = [...String(值).replace(/\s/g, '')].length, 行 = String(值).split('\n').length;
      if (!格.最多字数) 报(槽名, '槽位表没写最多字数', '写上「最多字数」，标题槽按版面能放下的字数写');
      else if (字数 > 格.最多字数) 报(槽名, `「${值}」${字数} 个字，最多 ${格.最多字数}`, '删短，或换更短的说法');
      if (格.行数 && 行 > 格.行数) 报(槽名, `${行} 行，最多 ${格.行数} 行`, '少用换行 \\n');
      if (t.撑满 && 格.行数 !== 1) 报(槽名, 'data-撑满 只给字数固定的一行槽', '槽位表写 行数: 1，或去掉 data-撑满');
    }
    if (t.类 === '图') {
      for (const k of 图字段) if (格[k] == null || 格[k] === '') 报(槽名, `槽位表缺「${k}」`, '图槽要写 比例、最小宽、主体在哪、给字留哪、生图提示词草稿');
      const 件 = typeof 值 === 'object' ? 值.文件 : 值;
      if (/^https?:/i.test(件)) return 报(槽名, `图用了外链 ${件}`, '图放进 site/media，用相对路径');
      const 位 = path.join(站, 件);
      if (!有(位)) return 报(槽名, `找不到 ${件}`, '把图放进 site/media，路径从 site/ 算');
      const 尺 = 图尺寸(位);
      if (!尺) return 报(槽名, `${件} 读不出宽高`, '换成 PNG、JPEG、WebP，或带 viewBox 的 SVG');
      核比例(槽名, 尺.宽, 尺.高, 格.比例, '图', 格.主体);
      if (格.最小宽 && 尺.宽 < 格.最小宽) 报(槽名, `${件} 宽 ${尺.宽}，最少 ${格.最小宽}`, '换原图或重新生成，不要用截帧放大');
    }
    if (t.类 === '片') {
      for (const k of 片字段) if (格[k] == null) 报(槽名, `槽位表缺「${k}」`, '片槽要写 比例、最长毫秒、最大MB、静音循环');
      const 件 = typeof 值 === 'object' ? 值.文件 : 值;
      if (/^https?:/i.test(件)) return 报(槽名, `片用了外链 ${件}`, '片子放进 site/media');
      const 位 = path.join(站, 件);
      if (!有(位)) return 报(槽名, `找不到 ${件}`, '把片子放进 site/media');
      const MB = fs.statSync(位).size / 1048576;
      if (格.最大MB && MB > 格.最大MB) 报(槽名, `${件} ${MB.toFixed(2)} MB，最多 ${格.最大MB} MB`, `用 ffmpeg 重压：ffmpeg -i 原片 -an -c:v libx264 -crf 26 -movflags +faststart 出片.mp4`);
      const 信 = 片信息(位);
      if (!信) return 报(槽名, `${件} 读不出片子信息`, '转成 H.264 的 MP4');
      if (格.最长毫秒 && 信.毫秒 > 格.最长毫秒) 报(槽名, `${件} 长 ${信.毫秒} 毫秒，最多 ${格.最长毫秒}`, '剪短');
      if (信.宽) 核比例(槽名, 信.宽, 信.高, 格.比例, '片');
      if (格.静音循环) {
        if (信.有声) 报(槽名, `${件} 带音轨`, '静音循环槽去掉音轨：ffmpeg -i 原片 -an -c:v copy 出片.mp4');
        for (const a of ['muted', 'loop', 'playsinline']) if (页内 && !new RegExp(`\\b${a}\\b`, 'i').test(t.属)) 报(槽名, `<video> 少了 ${a}`, `在 index.html 这个 <video> 上加 ${a}`);
      }
    }
    if (t.类 === '链') {
      const 地址 = typeof 值 === 'object' ? 值.地址 : 值;
      if (!地址) 报(槽名, '链接是空的', '填 地址');
      else if (!选项.允许外链) {
        if (/^mailto:/i.test(地址) && !/^mailto:(\?|$)/i.test(地址)) 报(槽名, `邮件链接带了收件人 ${地址}`, '模板里只写 mailto:?subject=…，收件人留空；自己的项目用 --允许外链 再查');
        else if (/^tel:/i.test(地址)) 报(槽名, `电话链接 ${地址}`, '模板里不留电话；自己的项目用 --允许外链 再查');
        else if (/^\/\//.test(地址) || (/^[a-z][a-z0-9+.-]*:/i.test(地址) && !/^mailto:/i.test(地址))) 报(槽名, `站外地址 ${地址}`, '模板里只用站内相对路径、#锚点或 mailto:?subject=…；自己的项目确认是自家链接后用 --允许外链 再查');
      }
    }
  }
  function 核比例(槽名, 宽, 高, 比例, 类, 主体) {
    const m = String(比例 || '').match(/^(\d+(?:\.\d+)?)\s*[:：x×]\s*(\d+(?:\.\d+)?)$/);
    if (!m) return 报(槽名, `比例写成了「${比例}」`, '写成 16:9 这种');
    const 要 = m[1] / m[2], 实 = 宽 / 高, 差 = Math.abs(实 / 要 - 1);
    if (差 > 0.02) 报(槽名, `${类}是 ${宽}×${高}（${实.toFixed(3)}），要 ${比例}（差 ${(差 * 100).toFixed(1)}%）`, `重裁成 ${比例}${主体 ? '，主体放在' + 主体 : ''}`);
  }

  for (const t of 页标记.filter(t => t.类 !== '列表')) {
    用到[t.类].add(t.名);
    核(t, 内容[t.类][t.名], 槽表[t.类]?.[t.名], `${t.类}·${t.名}`, true);
  }
  for (const 块 of 列表块) {
    const 名 = 块[1].match(/\bdata-列表=["']([^"']*)["']/)?.[1];
    if (!名) continue;
    用到.列表.add(名);
    const 格 = 槽表.列表?.[名];
    const 项 = 内容.列表[名];
    if (!格) { 报(`列表·${名}`, '槽位表里没写这一格', '在 槽位表.列表 里加，写 最少、最多 和 项'); continue; }
    if (!Array.isArray(项)) { 报(`列表·${名}`, '内容.js 里没有这个列表', `在 内容.列表 里加 ${名}: [ {…}, … ]`); continue; }
    if (格.最少 && 项.length < 格.最少) 报(`列表·${名}`, `只有 ${项.length} 项，最少 ${格.最少}`, '补项');
    if (格.最多 && 项.length > 格.最多) 报(`列表·${名}`, `${项.length} 项，最多 ${格.最多}`, '删项，或换能装更多项的模板');
    const 项标记 = 标记(块[2]);
    for (const t of 项标记) if (t.类 === '列表') 报(`列表·${名}`, '列表里不能再套列表', '拆成两个列表');
    项.forEach((条, i) => { for (const t of 项标记.filter(t => t.类 !== '列表')) 核(t, 条?.[t.名], 格.项?.[t.类]?.[t.名], `列表·${名}·第${i + 1}项·${t.名}`, false); });
  }
  for (const 类 of ['字', '图', '片', '链', '列表'])
    for (const 名 of Object.keys(槽表[类] || {})) if (!用到[类].has(名)) 报(`${类}·${名}`, '槽位表有这一格，页面上没有', `删掉这一格，或在 index.html 标上 data-${类}="${名}"`);

  // 三、搭配
  const 块们 = new Map();
  for (const m of 样式.matchAll(/\[data-搭配=["']([^"']+)["']\]\s*\{([^}]*)\}/g)) 块们.set(m[1], m[2]);
  const 根块 = 样式.match(/:root\s*\{([^}]*)\}/)?.[1] ?? '';
  const 列 = (模板.搭配列表 || []).map(x => typeof x === 'object' ? x.名 : x);
  if (列.length < 3) 报('搭配', `template.json 搭配列表只有 ${列.length} 套`, '至少三套：底/字/强调色、三种字体、缓动和时长档整套换');
  for (const 名 of 列) if (!块们.has(名)) 报(`搭配·${名}`, '搭配.css 里没有这一套', `加 [data-搭配="${名}"] { … }`);
  for (const 名 of 块们.keys()) if (!列.includes(名)) 报(`搭配·${名}`, '搭配.css 有这一套，template.json 搭配列表没写', '加进搭配列表');
  if (模板.默认搭配 && !列.includes(模板.默认搭配)) 报('搭配', `默认搭配「${模板.默认搭配}」不在搭配列表里`, '改成列表里的一套');
  if (!内容.搭配) 报('内容·搭配', '内容.js 没选搭配', `写 搭配: "${模板.默认搭配 || 列[0] || '名字'}"`);
  else if (!块们.has(内容.搭配)) 报('内容·搭配', `选了「${内容.搭配}」，搭配.css 里没有`, `改成 ${[...块们.keys()].join('、')} 之一`);
  const 引入 = [...样式.matchAll(/@import\s+url\(\s*["']?([^"')]+)/g)].map(m => m[1]);
  for (const u of 引入) if (!/^https:\/\/fonts\.googleapis\.com\//.test(u)) 报('搭配·字体', `引了 ${u}`, '字体只用谷歌字体：https://fonts.googleapis.com/css2?family=…');
  const 已引字体 = new Set(引入.flatMap(u => [...u.matchAll(/family=([^:&]+)/g)].map(m => decodeURIComponent(m[1].replace(/\+/g, ' ')))));
  const 通用字体 = /^(serif|sans-serif|monospace|system-ui|cursive|ui-\w+|-apple-system|inherit)$/i;
  for (const [名, 块] of 块们) {
    const 变量 = Object.fromEntries([...(根块 + 块).matchAll(/(--[^:\s]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
    const 本块 = new Set([...块.matchAll(/(--[^:\s]+)\s*:/g)].map(m => m[1]));
    for (const v of 必需变量) if (!本块.has(v)) 报(`搭配·${名}`, `没写 ${v}`, '每套都写全：底、字、强调、标题字体、正文字体、小字字体、缓动-主、时长-快/中/慢、进场距离');
    for (const v of ['--标题字体', '--正文字体', '--小字字体']) {
      for (const 族 of (变量[v] || '').split(',').map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean)) {
        if (通用字体.test(族)) continue;
        if (!已引字体.has(族)) 报(`搭配·${名}`, `${v} 用了「${族}」，搭配.css 顶部没引`, `在 搭配.css 顶部 @import 谷歌字体链接里加 family=${族.replace(/ /g, '+')}`);
      }
    }
  }

  // 四、动效只读变量，动效清单齐
  const 其他样式 = [...页.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => ['index.html', m[1]]);
  for (const f of 列文件(站)) if (/\.css$/i.test(f) && path.basename(f) !== '搭配.css' && !f.includes(`${path.sep}vendor${path.sep}`)) 其他样式.push([path.relative(站, f), 读(f)]);
  for (const [名, css] of 其他样式) {
    for (const m of css.matchAll(/(?:^|[;{\s])((?:transition|animation)(?:-duration|-delay|-timing-function)?)\s*:\s*([^;}]+)/g)) {
      const 去变量 = m[2].replace(/var\([^()]*(\([^()]*\)[^()]*)*\)/g, '');
      const 时 = 去变量.match(/(?<![\w-])(\d*\.?\d+)(ms|s)\b/g)?.filter(x => parseFloat(x) !== 0);
      if (时?.length || /cubic-bezier|steps\(/.test(去变量)) 报(`动效·${名}`, `「${m[1]}: ${m[2].trim().slice(0, 60)}」写死了时长或缓动`, '改成 var(--时长-快/中/慢) 和 var(--缓动-主)，换搭配手感才跟着换');
    }
  }
  if (!/prefers-reduced-motion/.test(页 + 其他样式.map(x => x[1]).join('') + 样式)) 报('动效·减少动态', '样式里没有 prefers-reduced-motion', '写一段 @media (prefers-reduced-motion: reduce)：直接到终态，内容一样不少');
  let 动效;
  if (动效文件) try { 动效 = JSON.parse(读(动效文件)); } catch (e) { 报('动效清单', `不是合法 JSON：${e.message}`); }
  if (动效 !== undefined) {
    const 项 = 动效 && typeof 动效 === 'object' && !Array.isArray(动效) ? 动效.项 : undefined;
    if (!Array.isArray(项) || !项.length) 报('动效清单', '要是一个对象，「项」是非空数组', '写 {"项":[{对象, 触发, 起, 止, 时长, 缓动, 容差}, …]}');
    else {
      项.forEach((x, i) => {
        if (!x || typeof x !== 'object') return 报(`动效清单·第${i + 1}项`, '不是对象', '每项写成 {对象, 触发, 起, 止, 时长, 缓动, 容差}');
        const 名 = x.名 || `第${i + 1}项`;
        for (const k of 清单字段) if (x[k] == null || String(x[k]).trim() === '') 报(`动效清单·${名}`, `缺「${k}」`, '对象、触发、起、止、时长、缓动、容差七样都写');
        if (x.时长 && /\d\s*m?s\b/.test(x.时长) && !/var\(--/.test(x.时长)) 报(`动效清单·${名}`, `时长写成了「${x.时长}」`, '写成 var(--时长-…)，具体毫秒放在搭配里');
      });
      if (!项.some(x => /减少动态/.test(x.触发 || ''))) 报('动效清单', '没有减少动态那一项', '加一项：触发写「系统开了减少动态」，止写到终态的样子');
    }
  }

  // 五、原作者信息：外链、来源字段、禁词
  for (const f of 列文件(站)) {
    if (!文字类.test(f) || f.includes(`${path.sep}vendor${path.sep}`)) continue;
    const 文 = 读(f), 相对 = path.relative(站, f);
    const 自家放行 = 选项.允许外链 && 相对 === '内容.js';
    for (const m of 文.matchAll(/https?:\/\/[^\s"'<>)\]]+/g)) {
      if (放行网址.test(m[0]) || 自家放行) continue;
      报(`外链·${相对}`, `出现 ${m[0]}`, '删掉；参考站、作者、出处只记在本机，不进仓库');
    }
    for (const m of 文.matchAll(/(?<![:\w/\\])\/\/([a-z0-9-]+(\.[a-z0-9-]+)+)[^\s"'<>)]*/gi)) {
      if (/^fonts\.(googleapis|gstatic)\.com$/i.test(m[1]) || 自家放行) continue;
      报(`外链·${相对}`, `出现 ${m[0]}`, '不写 //域名 这种站外地址；删掉或换成站内相对路径');
    }
    for (const m of 文.matchAll(/(?<![\w-])(?:ftps?|sftp|wss?|file):\/\/[^\s"'<>)]+/gi)) if (!自家放行) 报(`外链·${相对}`, `出现 ${m[0]}`, '删掉；站外地址不进模板');
    for (const m of 文.matchAll(/mailto:([^?"'\s<>)]+)/gi)) if (!自家放行) 报(`联系·${相对}`, `出现带收件人的 mailto:${m[1]}`, '模板里只写 mailto:?subject=…，收件人留空');
    for (const m of 文.matchAll(/(?<![\w-])tel:[+\d][^"'\s<>)]*/gi)) if (!自家放行) 报(`联系·${相对}`, `出现 ${m[0]}`, '模板里不留电话号码');
  }
  for (const k of ['reference', 'origin', '来源', '参考']) {
    const v = 模板[k];
    if (v && /https?:\/\/|www\.|\.com|\.website|@/.test(JSON.stringify(v))) 报(`template.json·${k}`, `写了外链或账号 ${JSON.stringify(v).slice(0, 60)}`, '改成中性描述，如「SPT Studio 原创」「复刻练习」');
  }
  if (选项.禁词) {
    const 词 = 读(选项.禁词).split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
    const 查 = [[清单文件, 'template.json'], ...列文件(站).filter(f => 文字类.test(f) && !f.includes(`${path.sep}vendor${path.sep}`)).map(f => [f, path.relative(站, f)])];
    for (const [f, 名] of 查) { const 文 = 读(f).toLowerCase(); for (const w of 词) if (文.includes(w.toLowerCase())) 报(`原作者·${名}`, `出现「${w}」`, '换成风格名或 SPT Studio'); }
  }
  return [...new Set(错)];
}

function 列文件(目录) {
  return fs.readdirSync(目录, {withFileTypes: true}).flatMap(d => d.isDirectory() ? 列文件(path.join(目录, d.name)) : [path.join(目录, d.name)]);
}

export function 图尺寸(文件) {
  const b = fs.readFileSync(文件);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return {宽: b.readUInt32BE(16), 高: b.readUInt32BE(20)};
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const 标 = b[i + 1];
      if (标 === 0xd8 || 标 === 0x01 || (标 >= 0xd0 && 标 <= 0xd7)) { i += 2; continue; }
      if (标 >= 0xc0 && 标 <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(标)) return {宽: b.readUInt16BE(i + 7), 高: b.readUInt16BE(i + 5)};
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const 块 = b.toString('ascii', 12, 16);
    if (块 === 'VP8 ') return {宽: b.readUInt16LE(26) & 0x3fff, 高: b.readUInt16LE(28) & 0x3fff};
    if (块 === 'VP8L') { const [b0, b1, b2, b3] = b.subarray(21, 25); return {宽: 1 + (((b1 & 0x3f) << 8) | b0), 高: 1 + (((b3 & 0xf) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6))}; }
    if (块 === 'VP8X') return {宽: 1 + b.readUIntLE(24, 3), 高: 1 + b.readUIntLE(27, 3)};
  }
  // SVG：读根标签的 viewBox，没有就读 width / height
  const 文 = b.subarray(0, 4096).toString('utf8');
  const 根 = 文.match(/<svg\b[^>]*>/i)?.[0];
  if (根) {
    const vb = 根.match(/\bviewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    if (vb) return {宽: +vb[1], 高: +vb[2]};
    const w = 根.match(/\bwidth=["']([\d.]+)/i), h = 根.match(/\bheight=["']([\d.]+)/i);
    if (w && h) return {宽: +w[1], 高: +h[1]};
  }
  return null;
}

export function 片信息(文件) {
  const b = fs.readFileSync(文件);
  const 信 = {毫秒: 0, 宽: 0, 高: 0, 有声: false};
  let 找到 = false;
  const 容器 = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf']);
  function 走(起, 止, 在轨) {
    let i = 起;
    while (i + 8 <= 止) {
      let 长 = b.readUInt32BE(i);
      const 型 = b.toString('ascii', i + 4, i + 8);
      let 头 = 8;
      if (长 === 1) { 长 = Number(b.readBigUInt64BE(i + 8)); 头 = 16; }
      else if (长 === 0) 长 = 止 - i;
      if (长 < 头 || i + 长 > 止) break;
      const 内 = i + 头;
      if (型 === 'mvhd') {
        找到 = true;
        const v = b[内];
        const 刻度 = v === 1 ? b.readUInt32BE(内 + 20) : b.readUInt32BE(内 + 12);
        const 时 = v === 1 ? Number(b.readBigUInt64BE(内 + 24)) : b.readUInt32BE(内 + 16);
        信.毫秒 = Math.round(时 / 刻度 * 1000);
      } else if (型 === 'tkhd') {
        const w = b.readUInt32BE(i + 长 - 8) / 65536, h = b.readUInt32BE(i + 长 - 4) / 65536;
        if (w && h && !信.宽) { 信.宽 = Math.round(w); 信.高 = Math.round(h); }
      } else if (型 === 'hdlr') {
        if (b.toString('ascii', 内 + 8, 内 + 12) === 'soun') 信.有声 = true;
      } else if (容器.has(型)) 走(内, i + 长, 在轨 || 型 === 'trak');
      i += 长;
    }
  }
  走(0, b.length, false);
  return 找到 ? 信 : null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const 参 = process.argv.slice(2);
  const 选项 = {允许外链: 参.includes('--允许外链')};
  const 禁 = 参.indexOf('--禁词');
  if (禁 >= 0) 选项.禁词 = 参[禁 + 1];
  const 目标 = 参.filter((x, i) => !x.startsWith('--') && (禁 < 0 || i !== 禁 + 1))[0];
  if (!目标) { console.error('用法：node 模板检查.mjs <站点目录或模板目录> [--禁词 本机文件] [--允许外链]'); process.exit(2); }
  const 错 = 检查(目标, 选项);
  if (错.length) { for (const e of 错) console.log(e); console.log(`共 ${错.length} 条要改`); process.exitCode = 1; }
  else console.log('模板检查全过');
}
