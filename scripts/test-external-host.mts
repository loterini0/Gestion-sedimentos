import {READING_CSS} from '../lib/platform/accessibility.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createExternalHost } from '../lib/platform/external-host.ts';
import { ApiError, type ApiDependencies } from '../lib/platform/api.ts';
import type { Principal } from '../lib/platform/access.ts';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { APPEARANCE_CSS, PUBLIC_FONT_PATHS } from '../lib/platform/appearance.ts';
import { normalizeReadingPreferences } from '../lib/platform/accessibility.ts';
import { PUBLIC_SAMPLE_ASSETS } from '../lib/platform/public-pages.ts';
import { PUBLIC_RESERVOIRS, reservoirSample } from '../lib/platform/reservoir-catalog.ts';
import { createHash } from 'node:crypto';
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
test('every theme (light, dark and both high-contrast variants) meets text 4.5:1 and control/focus 3:1',()=>{
 function luminance(hex:string){const parts=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*parts[0]+.7152*parts[1]+.0722*parts[2];}
 const blocks=new Map<string,Record<string,string>>();
 for(const block of (APPEARANCE_CSS+READING_CSS).matchAll(/(:root(?:\[[^\]]+\])*)\{([^}]+)\}/g)){
  const colors=Object.fromEntries([...block[2].matchAll(/--([\w-]+):(#[\da-f]{6})\b/gi)].map(m=>[m[1],m[2]]));
  if('text-primary' in colors||'bg-primary' in colors)blocks.set(block[1],{...blocks.get(block[1]),...colors});
 }
 const light=blocks.get(':root')!,dark={...light,...blocks.get(':root[data-theme=dark]')};
 const themes={light,dark,contrast:{...light,...blocks.get(':root[data-a-contrast=true]')},darkContrast:{...dark,...blocks.get(':root[data-theme=dark][data-a-contrast=true]')}};
 for(const [name,colors] of Object.entries(themes)){
  const check=(a:string,b:string,min:number)=>{assert.ok(colors[a]&&colors[b],`${name}: falta --${a} o --${b}`);const x=luminance(colors[a]),y=luminance(colors[b]);assert.ok((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=min,`${name} --${a}/--${b} below ${min}`);};
  for(const [a,b] of [['text-primary','bg-primary'],['text-primary','bg-surface'],['text-secondary','bg-surface'],['text-muted','bg-surface'],['text-muted','bg-secondary'],['text-muted','bg-sidebar'],['accent','bg-surface'],['accent','bg-active'],['accent-ink','accent'],['warn-ink','warn-bg'],['bad-ink','bad-bg'],['ok-ink','ok-bg'],['info-ink','info-bg'],['demo-ink','demo-bg']])check(a,b,4.5);
  for(const surface of ['bg-primary','bg-surface']){check('border-strong',surface,3);check('focus',surface,3);}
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
for(const path of ['/','/explorar'])test('anonymous public entry works without Supabase or private asset access: '+path,async()=>{
 const app=setup(null,false,false),response=await app.handler(req(path));assert.equal(response.status,200);assert.equal(app.count(),0);assert.equal(response.headers.get('set-cookie'),null);assert.match(response.headers.get('cache-control')!,/^public/);const html=await response.text();assert.match(html,/Acceso del equipo/);assert.ok(!html.includes('service_role'));assert.ok(!html.includes('consulta@example.invalid'));for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))assert.doesNotThrow(()=>new Script(match[1]));
 assert.equal((await app.handler(req(path,{method:'HEAD'}))).body,null);
});
test('public sample only serves an exact curated asset list, never a directory or scientific originals',async()=>{
 for(const path of PUBLIC_SAMPLE_ASSETS){const app=setup(null,false,false);assert.equal((await app.handler(req(path))).status,200);assert.equal(app.count(),1);}
 for(const path of ['/muestra/main.js','/muestra/amani-rgb.jpg/private','/muestra/amani-rgb%2Ejpg','/muestra/../j2-data/amani_web.jpg','/assets/index.js','/j2-data/manifest.json','/j2-data/original.tif']){const app=setup(null);assert.equal((await app.handler(req(path))).status,302);assert.equal(app.count(),0);}
});
test('public charts include only curated synthetic observations and redact all non-valid numeric values',async()=>{
 const html=await(await setup(null).handler(req('/muestra?embalse=amani'))).text(),match=html.match(/<script type="application\/json" id="sample-data">([\s\S]*?)<\/script>/)!;
 const sample=JSON.parse(match[1]);assert.equal(sample.rows.length,20);assert.ok(sample.rows.every((r:{tipo_dato:string})=>r.tipo_dato==='demo'));assert.ok(sample.rows.every((r:{calidad:string;valor:unknown})=>r.calidad==='valido'||r.valor===null));assert.ok(!html.includes('/api/v1/'));assert.ok(!html.includes('/j2-data/'));assert.match(html,/La imagen de referencia conserva su propia fecha/);
});
test('public home loads its photographic reference without shipping the map library or private application bundle',async()=>{
 const html=await(await setup(null).handler(req('/'))).text();assert.ok(!html.includes('/muestra/leaflet.js'));assert.ok(!html.includes('/assets/'));assert.match(html,/Abrir el visor de datos/);assert.match(html,/datos publicados de los embalses Amaní y Betania/);assert.match(html,/data-live="betania"/);
 assert.match(html,/data-live="amani"/);
 for(const section of ['resumen','series','mapa','alertas','bitacora','cuenca'])assert.match(html,new RegExp('href="/explorar#'+section+'"'));
 assert.match(html,/id="equipo"/);assert.match(html,/href="\/login"/);assert.ok(!html.includes('↗'),'internal links use a plain arrow');
});
test('unknown public pages answer 404 with navigation instead of redirecting to login',async()=>{
 for(const path of ['/noexiste','/explorar/otra','/catalogo-viejo']){const app=setup(null),response=await app.handler(req(path));assert.equal(response.status,404);assert.equal(app.count(),0);const html=await response.text();assert.match(html,/No encontramos esta página/);assert.match(html,/href="\/explorar"/);assert.match(html,/href="\/login"/);}
 for(const path of ['/plataforma','/plataforma/','/assets/main.js','/muestra/amani-rgb.jpg/private']){const app=setup(null);assert.equal((await app.handler(req(path))).status,302);}
 assert.equal((await setup(null).handler(req('/noexiste',{method:'HEAD'}))).body,null);
});
test('login explains the team space accurately and links back to public pages',async()=>{
 const html=await(await setup(null).handler(req('/login'))).text();assert.ok(!html.includes('pendientes de integración'));assert.match(html,/Datos publicados por secciones/);assert.match(html,/<nav class="l-nav"/);assert.match(html,/href="\/explorar"/);
});
test('public outline follows the curated source geometry and geographic image extent',async()=>{
 const outline=JSON.parse(await readFile(new URL('../lib/platform/public-outline.json',import.meta.url),'utf8'));
 const original=await readFile(new URL('../public/j2-data/amani_boundary.geojson',import.meta.url));assert.equal(outline.source_sha256,createHash('sha256').update(original).digest('hex'));assert.equal(outline.viewBox,'0 0 1100 1841');assert.ok(outline.path.startsWith('M'));assert.ok(!outline.path.includes('NaN'));
});

test('public live visor uses real HERMES API resources and catalog remains separate',async()=>{
 const app=setup(null,false),visor=await(await app.handler(req('/explorar?embalse=betania'))).text();
 assert.match(visor,/id="reservoir"/);assert.match(visor,/API='\/api\/public\/v1\/hermes\/'/);assert.match(visor,/serie_mensual\.json/);assert.match(visor,/capas\.json/);assert.match(visor,/bitacora\.json/);assert.doesNotMatch(visor,/id="sample-data"/);assert.doesNotMatch(visor,/Resultados HERMES/);
 const catalog=await(await app.handler(req('/catalogo'))).text();assert.match(catalog,/<h1>Explorar embalses<\/h1>/);assert.match(catalog,/Buscar embalse/);
 const sample=await(await app.handler(req('/muestra?embalse=unpublished')));assert.equal(sample.status,404);assert.equal(reservoirSample('unpublished'),null);
 const legacy=await app.handler(req('/hermes?embalse=betania'));assert.equal(legacy.status,302);assert.equal(legacy.headers.get('location'),'/explorar?embalse=betania');
 const fixture={...PUBLIC_RESERVOIRS[0],id:'test_second',name:'Test-only B',image:{...PUBLIC_RESERVOIRS[0].image,url:'/fixture-second.jpg'}};assert.equal(reservoirSample('test_second',[PUBLIC_RESERVOIRS[0],fixture])?.image.url,'/fixture-second.jpg');
});
test('private workspace accepts any granted catalog reservoir but isolates original assets by owner',async()=>{
 let calls=0;const user={...reader,reservoirs:['test_second']};
 const app=createExternalHost({configured:true,authenticate:async()=>user,login:async()=>({access_token:'fixture',expires_in:60}),consume:async()=>true,audit:async()=>{},observations:[],reservoirs:[{id:'amani',name:'Amaní',region:'Caldas'},{id:'test_second',name:'Test-only B',region:'Test'}],layers:()=>null},{fetch:async()=>{calls++;return new Response('fixture');}});
 assert.equal((await app(req('/plataforma'))).status,200);assert.equal(calls,1);
 for(const path of ['/j2-data/amani_web.jpg','/%6A2-data/amani_web.jpg','/reservoirs/amani/image.jpg','/reservoirs/unpublished/image.jpg','/reservoirs/test_second/original.tif'])assert.equal((await app(req(path))).status,403,path);
 assert.equal(calls,1);assert.equal((await app(req('/reservoirs/test_second/image.jpg'))).status,200);assert.equal(calls,2);
});

test('public mobile catalog and package reveal only the published sample, without auth or quotas',async()=>{
  const {publicSampleApi}=await import('../lib/platform/public-api.ts');
  const gateway=setup(null,false,false);
  assert.equal((await gateway.handler(req('/api/public/v1/embalses'))).status,200);
  assert.equal(gateway.count(),0);
  const catalog=await publicSampleApi(new Request('https://example.test/api/public/v1/embalses')).json() as {items:{id:string}[]};
  assert.equal(catalog.items.length,1);assert.equal(catalog.items[0].id,'amani');
  const response=publicSampleApi(new Request('https://example.test/api/public/v1/paquete?embalse=amani'));
  const pack=await response.json() as {reservoir:{id:string};image:{url:string};observations:{calidad:string;valor:number|null}[]};assert.equal(pack.reservoir.id,'amani');assert.equal(pack.observations.length,20);
  assert.ok(pack.observations.filter(r=>r.calidad!=='valido').every(r=>r.valor===null));
  assert.ok(pack.image.url.startsWith('/muestra/'));assert.ok(!JSON.stringify(pack).includes('sourceFile'));
  assert.equal(publicSampleApi(new Request('https://example.test/api/public/v1/paquete?embalse=desconocido')).status,404);
  assert.equal(publicSampleApi(new Request('https://example.test/api/public/v1/embalses',{method:'POST'})).status,405);
  assert.equal(publicSampleApi(new Request('https://example.test/api/public/v1/perfiles')).status,404);
});

test('public explorer offers Amaní and Betania and separates explorer and authenticated modes',async()=>{
 const html=await(await setup(null).handler(req('/explorar'))).text();
 assert.match(html,/<option value="betania">/);
 assert.match(html,/<option value="amani">/);
 assert.match(html,/id="mode-banner"/);
 assert.match(html,/id="overview-map"/);
 assert.match(html,/\/api\/public\/v1\/sesion/);
 assert.match(html,/id="panel-bitacora" data-auth/);
 assert.match(html,/id="panel-cuenca" data-auth/);
 assert.match(html,/id="download-polygon"[^>]*data-auth-only/);
 assert.match(html,/Datos de demostración/);
});

test('public session probe answers 200 without exposing identity',async()=>{
 const response=await setup(null).handler(req('/api/public/v1/sesion'));
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{autenticado:false});
 assert.match(response.headers.get('Cache-Control')??'',/no-store/);
});

test('with a team session, public pages link to the team space instead of the login',async()=>{
 const app=setup(null);
 const anon=await(await app.handler(req('/'))).text();assert.match(anon,/href="\/login"/);assert.match(anon,/data-live="betania"/);
 const res=await app.handler(req('/',{headers:{cookie:'sedimentos_session=abc.def-ghi'}}));const html=await res.text();
 assert.ok(!html.includes('href="/login"'));assert.match(html,/href="\/plataforma"/);assert.match(html,/Ir a mi espacio/);
 assert.equal(res.headers.get('cache-control'),'private, no-cache');assert.equal(res.headers.get('vary'),'Cookie');
 const login=await(await app.handler(req('/login'))).text();assert.ok(!login.includes('aria-current="page">Acceso del equipo'));
});
