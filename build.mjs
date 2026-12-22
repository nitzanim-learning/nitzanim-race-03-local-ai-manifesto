import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { optimize } from 'svgo';

await mkdir('site', { recursive: true });
for (const file of ['index.html', 'press.css', 'press.js', 'sw.js', 'FONT-LICENSES.txt', 'FIRA-CODE-LICENSE.txt', 'css', 'js', 'data']) {
  await cp(file, `site/${file}`, { recursive: true });
}
const entry = 'site/index.html';
const html = await readFile(entry, 'utf8');
const optimized = html.replace(/<svg\b[\s\S]*?<\/svg>/g, svg => optimize(svg, {multipass:true, js2svg:{pretty:false}, plugins:[{ name:'preset-default', params:{overrides:{cleanupIds:false}} }]}).data);
await writeFile(entry, optimized);
