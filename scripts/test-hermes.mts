import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hermesPublicApi,resetHermesCache} from '../lib/platform/hermes-api.ts';
import {hermesDashboardHtml} from '../lib/platform/hermes-pages.ts';
const request=(path:string,method='GET')=>new Request('https://example.test/api/public/v1/hermes/'+path,{method});
test('HERMES exposes only the allowlisted public JSON resources',async()=>{
 let calls=0;
 const fetcher=(async()=>{calls++;return Response.json({esquema:'hermes-api/v1',embalses:[]});}) as typeof fetch;
 const ok=await hermesPublicApi(request('catalogo'),fetcher);assert.equal(ok.status,200);assert.equal((await ok.json() as {esquema:string}).esquema,'hermes-api/v1');
 assert.equal((await hermesPublicApi(request('amani/../../secret.json'),fetcher)).status,404);
 assert.equal((await hermesPublicApi(request('amani/secret.json'),fetcher)).status,404);
 const polygons=await hermesPublicApi(request('amani/poligonos.json'),fetcher);assert.equal(polygons.status,200);
 assert.equal(calls,2);
});
test('HERMES proxy caches successful requests for one hour',async()=>{
 let calls=0;
 const fetcher=(async()=>{calls++;return Response.json({revision:calls});}) as typeof fetch;
 const first=await hermesPublicApi(request('estado'),fetcher),second=await hermesPublicApi(request('estado'),fetcher);
 assert.equal((await first.json() as {revision:number}).revision,1);
 assert.equal((await second.json() as {revision:number}).revision,1);
 assert.equal(calls,1);assert.match(second.headers.get('cache-control')??'',/s-maxage=3600/);
});
test('HERMES proxy rejects invalid methods and unlisted raster paths',async()=>{
 const fetcher=(async()=>{throw new Error('must not fetch');}) as typeof fetch;
 assert.equal((await hermesPublicApi(request('estado','POST'),fetcher)).status,405);
 assert.equal((await hermesPublicApi(new Request('https://example.test/api/public/v1/hermes/amani/asset?path=amani%2Fcapas%2F2026-01_ndti.tif'),fetcher)).status,404);
});
test('HERMES layer manifests rewrite only known PNG assets to same-origin proxy URLs',async()=>{
 const payload={capas:[{capa:'ndti',url:'amani/capas/2026-01_ndti.png'},{capa:'evil',url:'https://evil.invalid/x.png'}]};
 const fetcher=(async()=>new Response(JSON.stringify(payload),{headers:{'Content-Type':'application/json'}})) as typeof fetch;
 const response=await hermesPublicApi(request('amani/capas.json'),fetcher);
 const value=await response.json() as {capas:{url:string}[]};
 assert.equal(value.capas[0].url,'/api/public/v1/hermes/amani/asset?path=amani%2Fcapas%2F2026-01_ndti.png');
 assert.equal(value.capas[1].url,'https://evil.invalid/x.png');
});

test('HERMES dashboard is public and documents scientific quality rules',()=>{const html=hermesDashboardHtml();assert.match(html,/Observación satelital de embalses/);assert.match(html,/Estimado, sin calibrar/);assert.match(html,/r\.tipo_dato==='estimado_no_calibrado'/);assert.match(html,/Los registros no válidos no se grafican/);assert.match(html,/id="bitacora"/);assert.match(html,/id="scene-head"/);assert.match(html,/id="monthly-head"/);assert.doesNotMatch(html,/Dashboard HERMES completo/);assert.match(html,/query.get\('embalse'\)/);assert.match(html,/query.get\('embed'\)/);assert.match(html,/poligonos\.json/);assert.doesNotMatch(html,/No fue posible consultar HERMES \('\+r\.status\+\)/);});

test('HERMES proxy retries transient upstream failures before returning an error',async()=>{
 let calls=0;
 const fetcher=(async()=>{calls++;return calls<3?new Response('busy',{status:503}):Response.json({esquema:'hermes-api/v1',embalses:[]});}) as typeof fetch;
 const response=await hermesPublicApi(request('amani/serie_escena.json'),fetcher);
 assert.equal(response.status,200);assert.equal(calls,3);
});

test('HERMES proxy serves only monthly polygon GeoJSON paths from the reservoir index',async()=>{
 let fetched='';
 const fetcher=(async(input)=>{fetched=String(input);return Response.json({type:'FeatureCollection',features:[]});}) as typeof fetch;
 const response=await hermesPublicApi(request('amani/poligono/2026-11.geojson'),fetcher);
 assert.equal(response.status,200);
 assert.match(fetched,/amani\/poligonos\/2026-11\.geojson$/);
 assert.equal((await response.json() as {type:string}).type,'FeatureCollection');
 assert.equal((await hermesPublicApi(request('amani/poligono/../../secret.geojson'),fetcher)).status,404);
});

test('HERMES proxy supports every published PNG layer type',async()=>{
 resetHermesCache();
 const types=['rgb','ndwi','ndti','ndci','sst','rf'];
 const paths:string[]=[];
 const fetcher=(async(input)=>{
  const url=new URL(String(input));paths.push(url.pathname);
  if(url.pathname.endsWith('/capas.json')){
   return new Response(JSON.stringify({capas:types.map(capa=>({capa,url:'amani/capas/2026-11_'+capa+'.png'}))}),{headers:{'Content-Type':'application/json'}});
  }
  return new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png'}});
 }) as typeof fetch;
 const manifest=await hermesPublicApi(request('amani/capas.json'),fetcher);
 const value=await manifest.json() as {capas:{capa:string;url:string}[]};
 assert.deepEqual(value.capas.map(x=>x.capa).sort(),types.slice().sort());
 for(const layer of value.capas){
  const assetUrl=new URL(layer.url,'https://example.test');
  const response=await hermesPublicApi(new Request(assetUrl),fetcher);
  assert.equal(response.status,200,layer.capa);
  assert.equal(response.headers.get('content-type'),'image/png');
 }
 assert.equal(paths.length,types.length+1);
});
test('HERMES proxy returns 404 without retrying when the source has not published a resource',async()=>{
 let calls=0;
 const fetcher=(async()=>{calls++;return new Response('<h1>404</h1>',{status:404,headers:{'Content-Type':'text/html'}});}) as typeof fetch;
 const response=await hermesPublicApi(request('amani/cuenca_bosque.json'),fetcher);
 assert.equal(response.status,404);assert.equal(calls,1);
 assert.equal(response.headers.get('Cache-Control'),'no-store');
});
test('Worker config enables redirect:"error" when the HERMES proxy relies on it',()=>{
 // Cloudflare Workers throws a TypeError for redirect:'error' unless fetch_redirect_error is on
 // (or the compatibility date is 2026-12-22 or later). Mocked fetchers cannot detect this.
 const source=readFileSync(new URL('../lib/platform/hermes-api.ts',import.meta.url),'utf8');
 if(!/redirect:\s*['"]error['"]/.test(source))return;
 const config=JSON.parse(readFileSync(new URL('../deploy/cloudflare/wrangler.jsonc',import.meta.url),'utf8')) as {compatibility_date:string;compatibility_flags?:string[]};
 assert.ok((config.compatibility_flags??[]).includes('fetch_redirect_error')||config.compatibility_date>='2026-12-22','wrangler.jsonc must enable fetch_redirect_error');
});

test('HERMES proxy only exposes reservoirs enabled by the project policy (Amaní y Betania)',async()=>{
 resetHermesCache();
 let calls=0;
 const fetcher=(async()=>{calls++;return Response.json({esquema:'hermes-api/v1',embalses:[{id:'amani',nombre:'Amaní'},{id:'betania',nombre:'Betania'},{id:'otro',nombre:'Otro'}]});}) as typeof fetch;
 for(const path of ['otro/resumen.json','otro/capas.json','otro/poligono/2026-11.geojson'])assert.equal((await hermesPublicApi(request(path),fetcher)).status,404,path);
 assert.equal((await hermesPublicApi(new Request('https://example.test/api/public/v1/hermes/amani/asset?path=betania%2Fcapas%2F2026-11_rgb.png'),fetcher)).status,404);
 assert.equal(calls,0);
 const catalog=await (await hermesPublicApi(request('catalogo'),fetcher)).json() as {embalses:{id:string}[]};
 assert.deepEqual(catalog.embalses.map(r=>r.id),['amani','betania']);
 assert.equal((await hermesPublicApi(request('betania/resumen.json'),fetcher)).status,200);
 const stateFetcher=(async()=>Response.json({esquema:'hermes-api/v1',version_procesamiento:'O3-v1.0',embalses:{amani:{estado_general:'normal'},betania:{estado_general:'normal'},otro:{estado_general:'normal'}}})) as typeof fetch;
 resetHermesCache();
 const state=await (await hermesPublicApi(request('estado'),stateFetcher)).json() as {embalses:Record<string,unknown>;version_procesamiento:string};
 assert.deepEqual(Object.keys(state.embalses),['amani','betania']);assert.equal(state.version_procesamiento,'O3-v1.0');
});
