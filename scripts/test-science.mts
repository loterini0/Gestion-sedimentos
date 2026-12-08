import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseDelivery,validateBoundary,packageGaps,type DeliveryManifest,type Delivery} from '../lib/platform/delivery-contract.ts';
import {scientificApi,type ScientificRepository} from '../lib/platform/scientific-api.ts';
import {supabaseScience} from '../lib/platform/supabase-science.ts';
import {ApiError,type ApiDependencies} from '../lib/platform/api.ts';
import {parseObservations,observationsCsv,type Observation} from '../lib/platform/contract.ts';
import type {Principal} from '../lib/platform/access.ts';
import {monthlyPoints,plotDomain} from '../lib/platform/scientific-view.ts';
// Synthetic scientific fixtures only. They are never uploaded to the hosted database.
const demo=JSON.parse(await readFile(new URL('../public/platform-demo/amani.json',import.meta.url),'utf8'));
const sha=async(bytes:Uint8Array)=>Buffer.from(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes).buffer)).toString('hex');
const encode=(value:unknown)=>new TextEncoder().encode(JSON.stringify(value));
const observations:Observation[]=parseObservations(demo.observations.filter((r:Observation)=>r.fecha==='2021-08-01').map((r:Observation)=>({...r,embalse:'fixture',version:'test-1'})));
const inventory={fuente:'Fixture de pruebas',numero_escenas:0,escenas:[]};
const csv=new TextEncoder().encode(observationsCsv(observations));
const inv=encode(inventory);
const manifest:DeliveryManifest={schema_version:'1.0',embalse:{id:'fixture',nombre:'Embalse de prueba',region:'Pruebas',pais:'Colombia'},periodo:'2021-08-01',version:'test-1',tipo_dato:'demo',fuente:'Fixture de pruebas',observaciones:observations,contorno:null,inventario:inventory,archivos:[
 {key:'serie_csv',nombre:'serie_csv.csv',bytes:csv.length,sha256:await sha(csv),mime:'text/csv',producto:'serie',uso:'original',calidad:'valido'},
 {key:'inventario_json',nombre:'inventario_json.json',bytes:inv.length,sha256:await sha(inv),mime:'application/json',producto:'inventario',uso:'original',calidad:'valido'},
],informe:{preparador:'fixture/test',advertencias:['Sin productos espaciales: fixture de serie.']}};
const actor:Principal={id:'00000000-0000-0000-0000-000000000001',email:'admin@example.invalid',role:'administrador',active:true,can_export:true,reservoirs:['fixture']};
const delivery:Delivery={id:'00000000-0000-0000-0000-000000000002',embalse:'fixture',periodo:manifest.periodo,version:manifest.version,tipo_dato:'demo',estado:'activo',revision:2,created_at:'2026-12-08T12:00:00Z',manifest};
test('monthly package accepts partial products and identifies every absent map product',()=>{
 assert.deepEqual(parseDelivery(manifest),manifest);assert.deepEqual(packageGaps(manifest),['rgb','ndti','mascara_agua','poligono_agua']);
});
test('calendar gaps never interpolate missing deliveries, including the final valid ISO year',()=>{
 const points=monthlyPoints([{...observations[0],fecha:'2021-11-01'},observations[0]]);assert.equal(points.length,4);assert.equal(points[1].row,null);assert.equal(points[2].row,null);
 const last=monthlyPoints([{...observations[0],fecha:'9999-12-01'}]);assert.equal(last.length,1);assert.equal(last[0].date,'9999-12-01');
});
test('a first single-month observation lies between matching chart axis limits',()=>{
 for(const value of [0,0.047,0.21,-0.21,10.6]){const domain=plotDomain([value]);assert.ok(domain.min<value&&domain.max>value);assert.ok(Math.abs((value-domain.min)/(domain.max-domain.min)-.5)<1e-10);}
 assert.deepEqual(plotDomain([1,2]),{min:1,max:2});
});
for(const [label,change] of Object.entries({month:{periodo:'2021-08-15'},version:{version:'../bad'},reservoir:{embalse:{...manifest.embalse,id:'../fixture'}},mixed:{observaciones:[{...observations[0],fecha:'2021-09-01'}]},duplicates:{observaciones:[observations[0],observations[0]]},ndti:{observaciones:[{...observations.find(r=>r.variable==='ndti_mediana'),valor:1.5018}]},observedWithoutInventory:{tipo_dato:'observado',observaciones:observations.map(r=>({...r,tipo_dato:'observado'}))},externalPath:{archivos:[{...manifest.archivos[0],nombre:'https://outside.invalid/data.csv'},manifest.archivos[1]]},large:{archivos:[{...manifest.archivos[0],bytes:50_000_001},manifest.archivos[1]]}}))test('package rejects '+label,()=>assert.throws(()=>parseDelivery({...manifest,...change})));
test('GeoJSON checks coordinate order/ranges, closed rings, identity and bounded input',()=>{
 const good={type:'FeatureCollection',features:[{type:'Feature',properties:{embalse:'fixture',fecha:manifest.periodo},geometry:{type:'Polygon',coordinates:[[[-75,5],[-74.9,5],[-74.9,5.1],[-75,5.1],[-75,5]]]}}]};
 assert.deepEqual(validateBoundary(good,'fixture',manifest.periodo).bounds,[-75,5,-74.9,5.1]);
 for(const value of [{...good,crs:{name:'EPSG:3857'}},{...good,features:[{...good.features[0],properties:{embalse:'other'}}]},{...good,features:[{...good.features[0],geometry:{type:'Point',coordinates:[-75,5]}}]}])assert.throws(()=>validateBoundary(value,'fixture',manifest.periodo));
});
function setup(principal:Principal|null=actor,quota=true,override:Partial<ScientificRepository>={}){
 const calls:string[]=[];const repo:ScientificRepository={catalog:async()=>{calls.push('catalog');return[{id:'fixture',name:'Prueba',region:'Pruebas'}];},list:async()=>{calls.push('list');return[delivery];},get:async()=>{calls.push('get');return delivery;},series:async()=>{calls.push('series');return observations;},create:async()=>{calls.push('create');return{...delivery,estado:'borrador'};},upload:async()=>{calls.push('upload');return{upload_url:'https://fixture.invalid/scoped'};},check:async()=>{calls.push('check');return{...delivery,estado:'listo'};},change:async()=>{calls.push('change');return delivery;},asset:async()=>{calls.push('asset');return new Response('synthetic',{headers:{'Cache-Control':'public,max-age=999999'}});},...override};
 const deps:ApiDependencies={authenticate:async()=>{if(!principal)throw new ApiError(401,'Inicie sesión');return principal;},consume:async()=>quota,audit:async()=>{calls.push('audit');},login:async()=>({access_token:'fixture',expires_in:60}),observations:[],reservoirs:[],layers:()=>[],configured:true};
 return{handler:scientificApi(deps,repo),calls};
}
const request=(path:string,method='GET',body?:unknown,origin?:string)=>new Request('https://fixture.invalid/api/v1/'+path,{method,headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
test('scientific administration denies guests, readers, investigators and inactive administrators',async()=>{
 for(const principal of [null,{...actor,role:'consulta' as const},{...actor,role:'investigador' as const},{...actor,active:false}]){const app=setup(principal);const r=await app.handler(request('admin/entregas','POST',manifest));assert.equal(r.status,principal?403:401);assert.equal(app.calls.length,0);}
});
test('draft creation is private, explicit and restricted to granted reservoirs',async()=>{
 const app=setup();const r=await app.handler(request('admin/entregas','POST',manifest));assert.equal(r.status,201);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal((await r.json() as {delivery:Delivery}).delivery.estado,'borrador');
 const denied=setup({...actor,reservoirs:['other']});assert.equal((await denied.handler(request('admin/entregas','POST',manifest))).status,403);assert.deepEqual(denied.calls,[]);
});
test('publish requires confirmation and current revision; verified files remain immutable',async()=>{
 const app=setup();assert.equal((await app.handler(request(`admin/entregas/${delivery.id}/activar`,'POST',{revision:2}))).status,400);
 assert.equal((await app.handler(request(`admin/entregas/${delivery.id}/activar`,'POST',{revision:1,confirmar:true}))).status,409);
 assert.equal((await app.handler(request(`admin/entregas/${delivery.id}/enlace-carga`,'POST',{revision:2,key:'serie_csv'}))).status,409);assert.ok(!app.calls.includes('upload'));
 assert.equal((await app.handler(request(`admin/entregas/${delivery.id}/activar`,'POST',{revision:2,confirmar:true}))).status,200);
});
test('cross origin, oversized JSON and quotas stop uploads before storage access',async()=>{
 const app=setup();assert.equal((await app.handler(request('admin/entregas','POST',manifest,'https://outside.invalid'))).status,403);assert.equal(app.calls.length,0);
 assert.equal((await app.handler(request('admin/entregas','POST',{padding:'x'.repeat(2_000_001)}))).status,413);assert.ok(!app.calls.includes('create'));
 assert.equal((await setup(actor,false).handler(request('admin/entregas'))).status,429);
});
test('private monthly response never substitutes a demo image or leaks storage URLs',async()=>{
 const app=setup({...actor,role:'consulta'});const r=await app.handler(request('procesamiento/paquete?entrega='+delivery.id));const value=await r.json() as {boundary:unknown;products:unknown[];gaps:unknown[]};assert.equal(r.status,200);assert.equal(value.boundary,null);assert.deepEqual(value.products,[]);assert.equal(value.gaps.length,4);assert.ok(!JSON.stringify(value).includes('supabase.co'));assert.ok(!JSON.stringify(value).includes('manifest'));
});
test('readers cannot fetch originals, drafts or another reservoir; revoked grants apply immediately',async()=>{
 const reader={...actor,role:'consulta' as const,can_export:false};const app=setup(reader);
 assert.equal((await app.handler(request(`procesamiento/archivo/${delivery.id}/serie_csv`))).status,403);assert.ok(!app.calls.includes('asset'));
 const draft=setup(reader,true,{get:async()=>({...delivery,estado:'borrador'})});assert.equal((await draft.handler(request('procesamiento/paquete?entrega='+delivery.id))).status,404);
 assert.equal((await setup({...reader,reservoirs:['other']}).handler(request('procesamiento/paquete?entrega='+delivery.id))).status,403);
});
test('authorized original download is quota controlled, audited and never cached',async()=>{
 const app=setup();const r=await app.handler(request(`procesamiento/archivo/${delivery.id}/serie_csv`));assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.deepEqual(app.calls,['get','audit','asset']);assert.equal((await setup(actor,false).handler(request(`procesamiento/archivo/${delivery.id}/serie_csv`))).status,429);
});
test('non-valid numeric records remain gaps in scientific series and CSV',async()=>{
 const app=setup(actor,true,{series:async()=>[{...observations[0],calidad:'parcial',valor:1}]});const r=await app.handler(request('procesamiento/series?embalse=fixture&variable='+observations[0].variable));assert.equal((await r.json() as {items:Observation[]}).items[0].valor,null);
});
const config={SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'synthetic-server'};
test('storage uploads are scoped to an immutable private object without exposing a server key',async()=>{
 const seen:string[]=[];
 const transport=(async(input:RequestInfo|URL,init?:RequestInit)=>{const u=new URL(String(input));seen.push(u.pathname);assert.equal(new Headers(init?.headers).get('apikey'),'synthetic-server');
  if(u.pathname.includes('/info/'))return Response.json({error:'missing'},{status:404});return Response.json({url:`/object/upload/sign/sedimentos-originales/entregas/fixture/${delivery.id}/serie_csv.csv?token=synthetic`});}) as typeof fetch;
 const result=await supabaseScience(config,transport).upload(actor,{...delivery,estado:'borrador'},manifest.archivos[0]);assert.ok(result.upload_url.startsWith(config.SUPABASE_URL+'/storage/v1/object/upload/sign/'));assert.ok(!JSON.stringify(result).includes('synthetic-server'));assert.equal(seen.length,2);
});
test('finalization verifies actual file sizes, hashes and canonical content before state change',async()=>{
 const calls:string[]=[];let corrupt=false;
 const transport=(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const u=new URL(String(input));calls.push(u.pathname);
  const file=manifest.archivos.find(f=>u.pathname.endsWith(f.nombre));
  if(u.pathname.includes('/info/'))return Response.json({size:file!.bytes});
  if(u.pathname.includes('/rpc/')){assert.equal(JSON.parse(String(init?.body)).p_report.files_checked,true);return Response.json({...delivery,estado:'listo'});}
  return new Response(corrupt?new Uint8Array(file!.bytes):file!.key==='serie_csv'?csv:inv);
 }) as typeof fetch;
 const repo=supabaseScience(config,transport);assert.equal((await repo.check(actor,{...delivery,estado:'borrador'})).estado,'listo');calls.length=0;corrupt=true;await assert.rejects(()=>repo.check(actor,{...delivery,estado:'borrador'}),(e:unknown)=>e instanceof ApiError&&e.status===409);assert.ok(!calls.some(p=>p.includes('/rpc/')));
});
