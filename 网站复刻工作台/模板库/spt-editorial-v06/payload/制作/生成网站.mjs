import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const brand=JSON.parse(fs.readFileSync(new URL('./品牌.json',import.meta.url),'utf8').replace(/^\uFEFF/,''));
const escapeHTML=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for (const key of ['brand','wordmark','suffix','headline','opening']) {
  if(typeof brand[key]!=='string'||!brand[key].trim()) throw Error('品牌配置缺少 '+key);
}
const values=Object.fromEntries(Object.entries(brand).map(([key,text])=>[key,escapeHTML(text)]));
await import('./build.mjs');
const site=fileURLToPath(new URL('../site/',import.meta.url));
const replacements=new Map([
  ['SPT <small>Studio</small>',values.wordmark+' <small>'+values.suffix+'</small>'],
  ['Frame by frame · SPT Studio',values.opening+' · '+values.brand],
  ['>Frame by frame</text></svg></span>','>'+values.opening+'</text></svg></span>'],
  ['SPT STUDIO',values.headline], ['SPT Studio',values.brand]
]);
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const pattern=new RegExp([...replacements.keys()].map(escapeRegex).join('|'),'g');
for(const name of fs.readdirSync(site,{recursive:true}).filter(n=>n.endsWith('.html'))) {
  const file=path.join(site,name);
  const before=fs.readFileSync(file,'utf8');
  const after=before.replace(pattern,match=>replacements.get(match));
  if(before!==after) fs.writeFileSync(file,after);
}
console.log('已生成',path.join(site,'index.html'));

