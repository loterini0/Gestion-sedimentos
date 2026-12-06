import { spawnSync } from 'node:child_process';
import { mkdir,copyFile,access,readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PUBLIC_RESERVOIRS } from '../lib/platform/reservoir-catalog.ts';
import { APPEARANCE_CSS, APPEARANCE_SCRIPT, PUBLIC_FONT_PATHS } from '../lib/platform/appearance.ts';
const root=fileURLToPath(new URL('../',import.meta.url));
const build=spawnSync(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'build','--config','deploy/cloudflare/vite.config.ts'],{cwd:root,stdio:'inherit'});
if(build.error)throw build.error;if(build.status!==0)process.exit(build.status??1);
const destination=new URL('../deploy/cloudflare/dist/j2-data/',import.meta.url);
await mkdir(destination,{recursive:true});
// Curated demo visualizations; do not copy scientific originals from public/.
for(const name of ['manifest.json','amani_web.jpg','amani_boundary.geojson','serie_demostracion.csv'])
  await copyFile(new URL('../public/j2-data/'+name,import.meta.url),new URL(name,destination));
await mkdir(new URL('../deploy/cloudflare/dist/fonts/',import.meta.url),{recursive:true});
// Public, explicitly curated preview; do not expose the private application's asset tree.
await mkdir(new URL('../deploy/cloudflare/dist/muestra/',import.meta.url),{recursive:true});
for(const [source,name] of [
  ...PUBLIC_RESERVOIRS.flatMap(r=>[[r.image.sourceFile,r.image.url.slice('/muestra/'.length)],[r.boundary.sourceFile,r.boundary.url.slice('/muestra/'.length)]]),
  ['node_modules/leaflet/dist/leaflet.js','leaflet.js'],
  ['node_modules/leaflet/dist/leaflet.css','leaflet.css'],
  ['node_modules/leaflet/LICENSE','leaflet-LICENSE.txt'],
])await copyFile(new URL('../'+source,import.meta.url),new URL('../deploy/cloudflare/dist/muestra/'+name,import.meta.url));
for(const path of PUBLIC_FONT_PATHS)
  await copyFile(new URL('../public'+path,import.meta.url),new URL('../deploy/cloudflare/dist'+path,import.meta.url));
await access(new URL('../deploy/cloudflare/dist/index.html',import.meta.url));
const index=new URL('../deploy/cloudflare/dist/index.html',import.meta.url);
const html=await readFile(index,'utf8');
// Restore the same non-sensitive preference as /login before the first paint.
await writeFile(index,html.replace('</head>',`<style>${APPEARANCE_CSS}</style><script>${APPEARANCE_SCRIPT}</script></head>`));
console.log('External web build ready: deploy/cloudflare/dist; no ChatGPT Sites runtime.');
