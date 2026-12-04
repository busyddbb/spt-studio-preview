import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const id=process.argv[2];
if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id??'')) throw Error('请提供有效的模板 ID');
const family=process.argv[3];
if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(family??'')) throw Error('请提供风格 ID，例如 frame-by-frame');
const catalogFile=path.join(root,'推荐模板.json');
const recommendations=JSON.parse(fs.readFileSync(catalogFile,'utf8'));
const readmeFile=path.join(root,'README.md');
const readme=fs.readFileSync(readmeFile,'utf8');
const table=/<!-- curated:start -->[\s\S]*?<!-- curated:end -->/;
if(!table.test(readme)) throw Error('README 缺少推荐目录');
const library=path.join(root,'网站复刻工作台','模板库',id);
const template=JSON.parse(fs.readFileSync(path.join(library,'template.json'),'utf8'));
template.entry??=template.入口;template.title??=template.名称; // 模板格式 v2 用中文字段
if(template.id!==id || template.entry!=='site/index.html') throw Error('网页入口应为 site/index.html');
const target=path.join(root,'templates',id);
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const sameText=(a,b)=>{if(!/\.(html?|m?js|css|json|svg|txt|md)$/i.test(a))return false;const t=f=>fs.readFileSync(f).toString('latin1').replace(/\r\n?/g,'\n');return t(a)===t(b)}; // 重新检出改了换行不算不同
const files=Object.entries(template.files).filter(([name])=>name.startsWith('site/'));
if(!files.some(([name])=>name===template.entry)) throw Error('清单缺少首页');
for(const [name,hash] of files){
  const parts=name.split('/');
  if(parts.some(part=>!part||part==='..'||part==='.'||/[\\:]/.test(part))) throw Error('无效资源路径 '+name);
  const src=path.join(library,'payload',...parts);
  const dest=path.join(target,...parts.slice(1));
  if(digest(src)!==hash) throw Error('模板快照有变更 '+name);
  if(fs.existsSync(dest)&&digest(dest)!==hash&&!sameText(src,dest)) throw Error('预览有不同内容，请使用新的版本 ID '+name);
}
for(const [name] of files){
  const dest=path.join(target,name.slice(5));
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(!fs.existsSync(dest)) fs.copyFileSync(path.join(library,'payload',name),dest,fs.constants.COPYFILE_EXCL);
}
const url='./templates/'+id+'/';
const site='https://busyddbb.github.io/spt-studio-preview/';
const attr=v=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const desc=attr('SPT Studio 最新官网：'+template.title);
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#07080a"><style>html{background:#07080a}</style><title>SPT Studio</title><meta name="description" content="'+desc+'"><meta property="og:type" content="website"><meta property="og:title" content="SPT Studio"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+site+'"><meta name="twitter:card" content="summary"><meta http-equiv="refresh" content="0;url='+url+'"></head><body><a href="'+url+'">进入 SPT Studio 最新官网</a></body></html>\n';
fs.writeFileSync(path.join(root,'index.html'),html);
recommendations.latest=id;
recommendations.styles[family]={id,title:template.title,preview:'templates/'+id+'/'};
fs.writeFileSync(catalogFile,JSON.stringify(recommendations,null,2)+'\n');
const items=Object.values(recommendations.styles).sort((a,b)=>Number(b.id===id)-Number(a.id===id));
const rows=items.map(t=>'| '+t.title.replaceAll('|','\\|')+' | [查看](https://busyddbb.github.io/spt-studio-preview/'+t.preview+') | ['+t.id+'](网站复刻工作台/模板库/'+t.id+') |');
fs.writeFileSync(readmeFile,readme.replace(table,['<!-- curated:start -->','| 模板 | 在线预览 | 可编辑快照 |','| --- | --- | --- |',...rows,'<!-- curated:end -->'].join('\n')));
console.log(id,files.length+' 个站点文件，首页指向 '+url);

