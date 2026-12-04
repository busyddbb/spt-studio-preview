import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {检查} from './模板检查.mjs';

const root = fs.realpathSync(fileURLToPath(new URL('../../../../', import.meta.url)));
const library = '网站复刻工作台/模板库';

function relativeName(value) {
  if (typeof value !== 'string' || !value) throw Error('需要仓库内的相对路径');
  const parts = value.replaceAll('\\','/').split('/');
  for (const part of parts) {
    if (!part || part === '.' || part === '..' || /[<>:"|?*\x00-\x1f]/u.test(part) ||
        /[. ]$/.test(part) || /^(con|nul|prn|aux|com[1-9]|lpt[1-9])(\.|$)/i.test(part))
      throw Error('无效路径 ' + value);
  }
  return parts.join('/');
}
function local(value) {
  let result = root;
  for (const part of relativeName(value).split('/')) {
    result = path.join(result, part);
    const stat = fs.lstatSync(result,{throwIfNoEntry:false});
    if (stat?.isSymbolicLink()) throw Error('路径含链接 ' + result);
  }
  return result;
}
function validId(value) {
  if (typeof value !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)) throw Error('模板 ID 使用小写字母、数字、连字符');
  return value;
}
const json = file => JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function filesAt(relative, at = local) {
  const file = at(relative);
  const stat = fs.lstatSync(file);
  if (stat.isSymbolicLink()) throw Error('不收符号链接 '+relative+'：链接可能把源目录外的文件带进公开模板，换成真文件');
  if (stat.isFile()) return [relative];
  if (!stat.isDirectory()) throw Error('不是普通文件 '+relative);
  return fs.readdirSync(file).sort().filter(name=>name!=='.DS_Store').flatMap(name=>filesAt(relative+'/'+name, at));
}
// --源 <本机目录>：配方里的 from 从这个目录算（复刻项目在仓库外时用，本机路径不写进配方）。
// 路径上每一层都不许是符号链接，真实路径必须落在源目录里。
function under(base) {
  const real = fs.realpathSync(base);
  return value => {
    let result = real;
    for (const part of relativeName(value).split('/')) {
      result = path.join(result, part);
      if (fs.lstatSync(result,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error('不收符号链接 '+value+'：换成真文件');
    }
    if (fs.existsSync(result) && !fs.realpathSync(result).startsWith(real+path.sep)) throw Error('文件不在源目录里 '+value);
    return result;
  };
}
function newDirectory(location, fill) {
  if (fs.existsSync(location)) throw Error('目标已存在，请使用新目录或新版本 ' + location);
  const parent = path.dirname(location);
  if (!fs.existsSync(parent)) throw Error('目标父目录不存在 ' + parent);
  const stage = fs.mkdtempSync(path.join(parent,'.template-stage-'));
  try {
    fill(stage);
    if (fs.existsSync(location)) throw Error('目标已存在 ' + location);
    fs.renameSync(stage,location);
  } catch (error) {
    throw Error(error.message+(fs.existsSync(stage) ? '；未完成的工作目录 '+stage : ''));
  }
}
function copy(source,dest) {
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(source,dest,fs.constants.COPYFILE_EXCL);
}
function collect(recipe, at = local) {
  const result = new Map();
  for (const item of recipe.include) {
    const from = relativeName(item.from), to = relativeName(item.to);
    for (const file of filesAt(from, at)) {
      const destination = to+file.slice(from.length);
      const key = destination.toLowerCase();
      if (result.has(key)) throw Error('模板路径重复 '+destination);
      result.set(key,{destination,source:at(file)});
    }
  }
  return [...result.values()];
}
const isV2 = m => m.槽位表 !== undefined;
// site/ 里每个文件都要被页面文字（html、js、css、json、svg）用到，或在配方「附件」里显式列出，免得把没用的素材、客户文件带进公开模板。
const 文字件 = /\.(html?|m?js|css|json|svg|webmanifest)$/i;
function 没用到(files, 附件) {
  const 站 = files.filter(f=>f.destination.startsWith('site/'));
  const 文 = 站.filter(f=>文字件.test(f.destination)).map(f=>({dir: path.posix.dirname(f.destination.slice(5)), text: fs.readFileSync(f.source,'utf8')}));
  const 用到 = rel => 文.some(({dir,text}) => [rel, path.posix.relative(dir, rel), encodeURI(rel)].some(k => text.includes(k)));
  return 站.filter(f => f.destination !== 'site/index.html' && !附件.has(f.destination) && !用到(f.destination.slice(5))).map(f=>f.destination);
}
function register(recipeName, base) {
  const recipe = json(local(recipeName));
  const id = validId(recipe.id);
  const v2 = isV2(recipe);
  if (!v2) throw Error('新模板要用模板格式 v2：配方里写 名称、适用、入口、搭配列表、默认搭配、槽位表，见 ben-site-template/模板格式.md');
  for (const field of ['名称','适用','入口','默认搭配'])
    if (typeof recipe[field] !== 'string' || !recipe[field].trim()) throw Error('配方缺少 '+field);
  if (!Array.isArray(recipe.搭配列表)) throw Error('配方缺少 搭配列表');
  const entry = relativeName(recipe.入口);
  const files = collect(recipe, base ? under(path.resolve(base)) : local);
  if (!files.some(f=>f.destination==='动效清单.json')) throw Error('配方没有包含 动效清单.json；没有动效清单不能入库');
  if (!files.some(f=>f.destination===entry)) throw Error('配方没有包含入口 '+entry);
  if (files.some(f=>f.destination.toLowerCase()==='template.json')) throw Error('template.json 是保留文件名：配方 include 的 to 不能落到模板根的 template.json，清单由 add 自己生成');
  const 附件 = new Set((recipe.附件 ?? []).map(relativeName));
  for (const a of 附件) if (!files.some(f=>f.destination===a)) throw Error('配方「附件」里的 '+a+' 不在 include 收的文件里');
  const 多余 = 没用到(files, 附件);
  if (多余.length) throw Error('这些文件没被页面用到，删掉或在配方「附件」里显式列出：\n'+多余.join('\n'));
  const directories = (recipe.directories ?? []).map(relativeName);
  const dest = local(library+'/'+id);
  newDirectory(dest, stage => {
    const hashes = {};
    for (const f of files) {
      const file = path.join(stage,'payload',f.destination);
      copy(f.source,file);hashes[f.destination]=digest(file);
    }
    const {include,...metadata} = recipe;
    const manifest = {...metadata,directories,files:hashes};
    fs.writeFileSync(path.join(stage,'template.json'),JSON.stringify(manifest,null,2)+'\n');
    const errors = 检查(stage);
    if (errors.length) {
      fs.rmSync(stage,{recursive:true,force:true});
      throw Error('模板检查没过，不收：\n'+errors.join('\n'));
    }
    manifest.检查记录 = [...(metadata.检查记录 ?? []), {日期: new Date().toLocaleDateString('sv-SE'), 结果: '模板检查全过（入库时自动跑）'}];
    fs.writeFileSync(path.join(stage,'template.json'),JSON.stringify(manifest,null,2)+'\n');
  });
  console.log('已入库',id,files.length,'个文件');
}
function instantiate(id, target) {
  validId(id);
  const slot = library+'/'+id;
  const metadata = json(local(slot+'/template.json'));
  if(metadata.id!==id) throw Error('清单 ID 不符');
  let dest;
  if (path.isAbsolute(target)) {
    dest = path.resolve(target);
    if (dest.startsWith(root+path.sep)) throw Error('仓库里的目录请写相对路径');
  } else {
    dest = local(target);
    const normalized = relativeName(target).toLowerCase();
    if (normalized.startsWith('.agents/') || normalized.startsWith(library.toLowerCase()+'/')) throw Error('请选择独立的项目目录');
  }
  if (isV2(metadata) && Object.keys(metadata.files).some(k=>k.toLowerCase()==='template.json'))
    throw Error('模板快照根目录有 template.json，和清单冲突，不覆盖；重新入库，别把 template.json 放进 include');
  const entries = Object.entries(metadata.files).map(([key,sha])=>{
    const name=relativeName(key);
    const source=local(slot+'/payload/'+name);
    if(digest(source)!==sha) throw Error('模板文件校验失败 '+name);
    return {name,source,sha};
  });
  newDirectory(dest, stage => {
    for (const dir of metadata.directories ?? []) fs.mkdirSync(path.join(stage,relativeName(dir)),{recursive:true});
    for (const {name,source,sha} of entries) {
      const out=path.join(stage,name);
      copy(source,out);
      if(digest(out)!==sha) throw Error('输出文件校验失败 '+name);
    }
    if (isV2(metadata)) fs.copyFileSync(local(slot+'/template.json'),path.join(stage,'template.json'),fs.constants.COPYFILE_EXCL);
  });
  console.log('已生成',path.join(dest,relativeName(metadata.入口 ?? metadata.entry)));
}
try {
  const [cmd,...args] = process.argv.slice(2);
  if (cmd==='list' && !args.length) {
    for (const item of fs.readdirSync(local(library),{withFileTypes:true}).filter(d=>d.isDirectory()&&!d.name.startsWith('.'))) {
      const m=json(local(library+'/'+validId(item.name)+'/template.json'));
      console.log([m.id, m.名称 ?? m.title, m.版本 ?? m.version, m.状态 ?? m.status, isV2(m) ? '格式 v2' : '旧格式'].join(' | '));
    }
  } else if(cmd==='add' && (args.length===1 || (args.length===3 && args[1]==='--源'))) register(args[0], args[2]);
  else if(cmd==='create' && args.length===2) instantiate(...args);
  else throw Error('用法：list | add <配方.json> [--源 本机项目目录] | create <模板ID> <新目录（仓库内相对路径或本机绝对路径）>');
} catch(error) { console.error(error.message); process.exitCode=1 }

