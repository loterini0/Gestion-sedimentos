import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createExternalHost } from '../lib/platform/external-host.ts';
import { ApiError, type ApiDependencies } from '../lib/platform/api.ts';
import type { Principal } from '../lib/platform/access.ts';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { APPEARANCE_CSS, PUBLIC_FONT_PATHS } from '../lib/platform/appearance.ts';
import { normalizeReadingPreferences } from '../lib/platform/accessibility.ts';
const reader:Principal={id:'test-user',email:'reader@example.invalid',active:true,role:'consulta',can_export:false,reservoirs:['amani']};
function setup(user:Principal|null=reader,configured=true,quota=true){
 let assetCalls=0;const audits:string[]=[];
 const deps:ApiDependencies={authenticate:async()=>{if(!user)throw new ApiError(401,'Sin sesión');if(!configured)throw new ApiError(503,'Sin configurar');return user;},configured,consume:async()=>quota,audit:async(_,action)=>{audits.push(action);},login:async()=>({access_token:'test.token',expires_in:3600}),observations:[],reservoirs:[{id:'amani',name:'Amaní',region:'Caldas'}],layers:()=>[]};
 const handler=createExternalHost(deps,{fetch:async()=>{assetCalls++;return new Response('PRIVATE ASSET',{headers:{'Content-Type':'text/plain','Cache-Control':'public, max-age=9999'}});}});
 return {handler,count:()=>assetCalls,audits};
}
const req=(path:string,init?:RequestInit)=>new Request('https://gestion.example.invalid'+path,init);
for(const path of ['/plataforma','/assets/main.js','/j2-data/amani_web.jpg','/j2-data/serie_demostracion.csv'])test('anonymous denied before fetching '+path,async()=>{
 const app=setup(null);const response=await app.handler(req(path));assert.equal(response.status,302);assert.equal(response.headers.get('location'),'/login');assert.equal(app.count(),0);
});
test('disabled profile denied and asset never fetched',async()=>{const app=setup({...reader,active:false});assert.equal((await app.handler(req('/plataforma'))).status,403);assert.equal(app.count(),0);});
test('no project grant denies even administrator',async()=>{const app=setup({...reader,role:'administrador',reservoirs:[]});assert.equal((await app.handler(req('/plataforma'))).status,403);});
test('private response never inherits a public CDN cache policy',async()=>{const app=setup();const response=await app.handler(req('/assets/main.js'));assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal(app.count(),1);});
test('direct and encoded raster URLs require export permission',async()=>{for(const path of ['/j2-data/original.tif','/j2-data/original%2Etif']){const app=setup();assert.equal((await app.handler(req(path))).status,403);assert.equal(app.count(),0);}});
test('authorized raster retrieval is audited',async()=>{const app=setup({...reader,role:'investigador',can_export:true});assert.equal((await app.handler(req('/j2-data/original.tif'))).status,200);assert.deepEqual(app.audits,['export_original']);});
test('quota rejection never fetches assets',async()=>{const app=setup(reader,true,false);assert.equal((await app.handler(req('/plataforma'))).status,429);assert.equal(app.count(),0);});
test('missing service configuration fails closed',async()=>{const app=setup(reader,false);assert.equal((await app.handler(req('/assets/main.js'))).status,503);assert.equal(app.count(),0);});
test('login works without a ChatGPT identity and sets a root HttpOnly cookie',async()=>{
 const app=setup();const response=await app.handler(req('/api/v1/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'x@example.invalid',password:'only-a-fixture'})}));
 assert.equal(response.status,200);assert.ok(response.headers.get('set-cookie')!.includes('Path=/;'));assert.ok(response.headers.get('set-cookie')!.includes('HttpOnly'));
 const logout=await app.handler(req('/api/v1/logout',{method:'POST'}));assert.ok(logout.headers.get('set-cookie')!.includes('Path=/; Max-Age=0'));
});
test('login shell does not include demo payload or private assets',async()=>{
 const app=setup(null,false);const text=await(await app.handler(req('/login'))).text();assert.ok(text.includes('Acceso'));assert.ok(!text.includes('ndti_mediana'));assert.ok(!text.includes('ChatGPT'));assert.equal(app.count(),0);
});
test('Cloudflare must invoke the gate before its asset binding',async()=>{
 const config=JSON.parse(await readFile(new URL('../deploy/cloudflare/wrangler.jsonc',import.meta.url),'utf8'));assert.equal(config.assets.run_worker_first,true);assert.equal(config.assets.binding,'ASSETS');
});
test('deploy preserves dashboard runtime configuration and stores no Supabase credentials in git',async()=>{
 const config=JSON.parse(await readFile(new URL('../deploy/cloudflare/wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(config.keep_vars,true,'Wrangler otherwise deletes dashboard runtime variables on deploy');
 assert.equal(config.keep_names,false,'Serialized browser functions must not depend on injected __name helpers');
 for(const key of ['SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY'])assert.equal(config.vars?.[key],undefined);
});
test('external HTTPS receives only the genuine origin, while private assets remain uncached',async()=>{
 const app=setup();
 for(const path of ['/login','/plataforma?private=fixture']){
  const response=await app.handler(req(path));
  assert.equal(response.headers.get('referrer-policy'),'strict-origin-when-cross-origin');
  assert.equal(response.headers.get('cache-control'),'private, no-store');
 }
});
test('login scripts are valid JavaScript and unconfigured access remains disabled',async()=>{
 const html=await(await setup(null,false).handler(req('/login'))).text();
 for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))assert.doesNotThrow(()=>new Script(match[1]));
 assert.match(html,/<button id="submit"[^>]*disabled/);
 assert.match(html,/autocomplete="current-password"/);
});
test('both palettes meet text contrast 4.5:1 and control/focus contrast 3:1',()=>{
 function luminance(hex:string){const parts=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*parts[0]+.7152*parts[1]+.0722*parts[2];}
 for(const block of APPEARANCE_CSS.matchAll(/:root(?:\[data-theme=(?:light|dark)\])?\{([^}]+)\}/g)){
  const colors=Object.fromEntries([...block[1].matchAll(/--p-([\w-]+):(#[\da-f]{6})/gi)].map(m=>[m[1],m[2]]));
  const check=(a:string,b:string,min:number)=>{const x=luminance(colors[a]),y=luminance(colors[b]);assert.ok((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=min,`${block[0].slice(0,22)} ${a}/${b} below ${min}`);};
  for(const [a,b] of [['ink','bg'],['ink','surface'],['muted','surface'],['accent','surface'],['accent-ink','accent'],['warning-ink','warning-bg'],['info-ink','info-bg'],['error-ink','error-bg']])check(a,b,4.5);
  for(const surface of ['bg','surface']){check('control',surface,3);check('focus',surface,3);}
 }
});
test('public font assets are an exact allowlist; similarly named project files stay private',async()=>{
 for(const path of PUBLIC_FONT_PATHS){const app=setup(null);const response=await app.handler(req(path));assert.equal(response.status,200);assert.equal(app.count(),1);assert.equal(response.headers.get('cache-control'),'public, max-age=604800');}
 for(const path of ['/fonts/amani_boundary.geojson','/fonts/main.js','/fonts/IBMPlexSans-Regular%2Ewoff2']){const app=setup(null);const response=await app.handler(req(path));assert.equal(response.status,302);assert.equal(app.count(),0);}
});
test('reading preferences use safe defaults for missing or invalid saved values',()=>{
 const defaults={scale:100,contrast:false,spacing:false,links:false,motion:false};
 for(const value of [null,undefined,[],false,'bad',42,{scale:'200',contrast:'true'}])assert.deepEqual(normalizeReadingPreferences(value),defaults);
});
test('reading zoom is bounded and rounded without allowing non-finite CSS values',()=>{
 for(const [input,expected] of [[80,100],[999,200],[146,150],[NaN,100],[Infinity,100]])assert.equal(normalizeReadingPreferences({scale:input}).scale,expected);
});
test('reading preference storage excludes arbitrary fields and preserves explicit choices',()=>{
 assert.deepEqual(normalizeReadingPreferences({scale:150,contrast:true,spacing:true,links:false,motion:true,email:'do-not-store',password:'do-not-store'}),{scale:150,contrast:true,spacing:true,links:false,motion:true});
});

test('private consultation preserves permitted filters through login without accepting redirect targets',async()=>{
 const app=setup(null);const response=await app.handler(req('/plataforma?vista=series&variable=area_agua&mes=2021-08-01&next=https://evil.invalid&token=private'));
 const location=response.headers.get('location')!;assert.ok(location.startsWith('/login?vista=series&variable=area_agua'));assert.ok(!location.includes('evil'));assert.ok(!location.includes('token'));
 const html=await(await app.handler(req(location))).text();assert.ok(html.includes('location.replace("/plataforma?vista=series&variable=area_agua'));
 assert.ok(!html.includes('https://evil.invalid'));for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))assert.doesNotThrow(()=>new Script(match[1]));
});
