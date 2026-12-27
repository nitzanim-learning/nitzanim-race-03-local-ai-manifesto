import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { optimize } from 'svgo';
const assets = ['index.html','sw.js','FONT-LICENSES.txt','css/design-lab.css','css/race-free-entry.css','css/race-assist.css','css/nitzanim-official.webp','css/nitzi-v5.svg','css/secular-one-he.woff2','js/design-rules.mjs','js/design-lab.mjs','js/race-free-entry.js','js/race-assist.js'];
await rm('site', {recursive:true,force:true});
for (const file of assets) {
  const to = `site/${file}`;
  await mkdir(dirname(to), {recursive:true});
  await cp(file,to);
}
const page = await readFile('site/index.html','utf8');
await writeFile('site/index.html',page.replace(/<svg\b[\s\S]*?<\/svg>/g, svg => optimize(svg, {multipass:true, plugins:[{name:'preset-default',params:{overrides:{cleanupIds:false}}}]}).data));
