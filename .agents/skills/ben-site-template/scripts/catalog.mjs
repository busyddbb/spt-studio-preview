import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root = fs.realpathSync(fileURLToPath(new URL('../../../../', import.meta.url)));
const library = '网站复刻工作台/模板库';

function relativeName(value) {
  if (typeof value !== 'string' || !value) throw Error('需要 Ben 内的相对路径');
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
function filesAt(relative) {
  const file = local(relative);
  if (fs.statSync(file).isFile()) return [relative];
  return fs.readdirSync(file).sort().flatMap(name=>filesAt(relative+'/'+name));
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
    throw Error(error.message+'；未完成的工作目录 '+stage);
  }
}
function copy(source,dest) {
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(source,dest,fs.constants.COPYFILE_EXCL);
}
function collect(recipe) {
  const result = new Map();
  for (const item of recipe.include) {
    const from = relativeName(item.from), to = relativeName(item.to);
    for (const file of filesAt(from)) {
      const destination = to+file.slice(from.length);
      const key = destination.toLowerCase();
      if (result.has(key)) throw Error('模板路径重复 '+destination);
      result.set(key,{destination,source:local(file)});
    }
  }
  return [...result.values()];
}
function register(recipeName) {
  const recipe = json(local(recipeName));
  const id = validId(recipe.id);
  for (const field of ['title','version','origin','status','entry','usage'])
    if (typeof recipe[field] !== 'string' || !recipe[field].trim()) throw Error('配方缺少 '+field);
  const entry = relativeName(recipe.entry);
  const files = collect(recipe);
  if (!files.some(f=>f.destination===entry)) throw Error('配方没有包含入口 '+entry);
  const directories = (recipe.directories ?? []).map(relativeName);
  const dest = local(library+'/'+id);
  newDirectory(dest, stage => {
    const hashes = {};
    for (const f of files) {
      const file = path.join(stage,'payload',f.destination);
      copy(f.source,file);hashes[f.destination]=digest(file);
    }
    const {include,...metadata} = recipe;
    fs.writeFileSync(path.join(stage,'template.json'),JSON.stringify({...metadata,directories,files:hashes},null,2)+'\n');
  });
  console.log('已入库',id,files.length,'个文件');
}
function instantiate(id, target) {
  validId(id);
  const slot = library+'/'+id;
  const metadata = json(local(slot+'/template.json'));
  if(metadata.id!==id) throw Error('清单 ID 不符');
  const dest = local(target);
  const normalized = relativeName(target).toLowerCase();
  if (normalized.startsWith('.agents/') || normalized.startsWith(library.toLowerCase()+'/')) throw Error('请选择独立的项目目录');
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
  });
  console.log('已生成',path.join(dest,relativeName(metadata.entry)));
}
try {
  const [cmd,...args] = process.argv.slice(2);
  if (cmd==='list' && !args.length) {
    for (const item of fs.readdirSync(local(library),{withFileTypes:true}).filter(d=>d.isDirectory()&&!d.name.startsWith('.'))) {
      const m=json(local(library+'/'+validId(item.name)+'/template.json'));
      console.log(m.id+' | '+m.title+' | '+m.version+' | '+m.status);
    }
  } else if(cmd==='add' && args.length===1) register(args[0]);
  else if(cmd==='create' && args.length===2) instantiate(...args);
  else throw Error('用法：list | add <Ben内配方.json> | create <模板ID> <Ben内新目录>');
} catch(error) { console.error(error.message); process.exitCode=1 }

