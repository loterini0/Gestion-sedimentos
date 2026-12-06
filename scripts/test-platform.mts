import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseObservations, parseObservationsCsv, observationsCsv, presentObservation } from '../lib/platform/contract.ts';
import { allowed, type Principal } from '../lib/platform/access.ts';
import { createPlatformApi, ApiError, type ApiDependencies } from '../lib/platform/api.ts';
import { consultationSearch, monthAvailability, readConsultation } from '../lib/platform/presentation.ts';
import { chooseReservoir, safeManifestPath } from '../lib/platform/reservoir-selection.ts';
import { supabaseAccess } from '../lib/platform/supabase.ts';
const fixture=JSON.parse(await readFile(new URL('../public/platform-demo/amani.json',import.meta.url),'utf8'));
const observations=parseObservations(fixture.observations);
test('web and Flutter use exactly the same fixture',async()=>assert.equal(await readFile(new URL('../mobile/assets/amani.json',import.meta.url),'utf8'),await readFile(new URL('../public/platform-demo/amani.json',import.meta.url),'utf8')));
test('CSV round trip preserves dates, negative values and missing quality gaps',()=>{
 const source=observations.filter(r=>r.variable==='ndti_mediana');const parsed=parseObservationsCsv(observationsCsv(source));
 assert.deepEqual(parsed,source.map(presentObservation));
});
test('CSV handles BOM, reordered columns, quoted commas and rejects bad headers',()=>{
 const csv=observationsCsv([{...observations[0],fuente:'Fuente, con coma'}]);assert.equal(parseObservationsCsv('\uFEFF'+csv)[0].fuente,'Fuente, con coma');
 assert.throws(()=>parseObservationsCsv('embalse,fecha\namani,2021-01-01'));assert.throws(()=>parseObservationsCsv('"unterminated'));
});
test('blank numeric CSV cells never become zero',()=>{
 const partial={...observations[0],calidad:'parcial' as const,valor:null};
 const csv=observationsCsv([partial]).replace(',"",',',"   ",');
 assert.equal(parseObservationsCsv(csv)[0].valor,null);
});
const reader:Principal={id:'user-1',email:'reader@example.invalid',role:'consulta',active:true,can_export:false,reservoirs:['amani']};
function setup(user:Principal|null=reader, quota=true,configured=true){
  const audit:string[]=[];
  const handler=createPlatformApi({authenticate:async()=>{if(!user)throw new ApiError(401,'Inicie sesión');return user;},consume:async()=>quota,audit:async(_,action)=>{audit.push(action);},login:async()=>({access_token:'safe.token',expires_in:3600}),observations,reservoirs:[fixture.reservoir],layers:()=>({ndti:{status:'pending'}}),configured});
  return {handler,audit};
}
const req=(path:string,init?:RequestInit)=>new Request(`https://project.invalid/api/v1/${path}`,init);
test('fixture: 20 rows, five variables, all synthetic and quality gaps preserved',()=>{
  assert.equal(observations.length,20);assert.equal(new Set(observations.map(r=>r.variable)).size,5);
  assert.ok(observations.every(r=>r.tipo_dato==='demo'));
  assert.equal(presentObservation(observations.find(r=>r.calidad==='parcial')!).valor,null);
});
for (const [name,change] of Object.entries({
  'impossible date':{fecha:'2021-02-30'},'NDTI out of range':{variable:'ndti_mediana',unidad:'adimensional',valor:1.5018},
  'unknown variable':{variable:'sedimentacion'},'false units':{variable:'ndti_mediana',unidad:'mg/L'},
  'invalid coverage':{cobertura_pct:101},'null usable value':{valor:null,calidad:'valido'},
  'unknown quality':{calidad:'ok'},'unknown type':{tipo_dato:'real'},'non-finite value':{valor:NaN},
}))test(`reject ${name}`,()=>assert.throws(()=>parseObservations([{...observations[0],...change}])));
test('reject duplicates',()=>assert.throws(()=>parseObservations([observations[0],observations[0]])));
test('CSV escapes formula text, keeps missing values empty and negative numbers numeric',()=>{
 const row={...observations.find(r=>r.variable==='ndti_mediana'&&r.calidad==='valido')!,fuente:'=HYPERLINK("bad")',valor:-0.2};
 const csv=observationsCsv([row,{...row,calidad:'parcial'}]);
 assert.ok(csv.includes("'=HYPERLINK"));assert.ok(csv.includes('"-0.2"'));assert.ok(csv.split('\r\n')[2].includes(',"",'));
});
test('readers cannot export, even with can_export forged true',()=>assert.equal(allowed({...reader,can_export:true},'export','amani'),false));
test('inactive administrator denied and reservoir grants always checked',()=>{
 assert.equal(allowed({...reader,role:'administrador',active:false},'view','amani'),false);
 assert.equal(allowed({...reader,role:'administrador'},'export','other'),false);
});
test('unauthenticated protected API returns 401',async()=>assert.equal((await setup(null).handler(req('series?embalse=amani&variable=ndti_mediana'))).status,401));
test('unconfigured service fails closed with 503',async()=>assert.equal((await setup(reader,true,false).handler(req('series?embalse=amani&variable=ndti_mediana'))).status,503));
test('reader direct export URL returns 403',async()=>assert.equal((await setup().handler(req('exportar?embalse=amani&variable=ndti_mediana'))).status,403));
test('investigator needs explicit export permission',async()=>assert.equal((await setup({...reader,role:'investigador'}).handler(req('exportar?embalse=amani&variable=ndti_mediana'))).status,403));
test('authorized export is private, audited and redacts partial values',async()=>{
 const {handler,audit}=setup({...reader,role:'investigador',can_export:true});const response=await handler(req('exportar?embalse=amani&variable=ndti_mediana'));
 assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.deepEqual(audit,['export_csv']);
 const csv=await response.text();assert.ok(!csv.includes('"0.18"'));assert.ok(csv.includes('"0.12"'));
});
test('quota failure returns 429, never download bytes',async()=>assert.equal((await setup(reader,false).handler(req('embalses'))).status,429));
test('request to non-granted reservoir denied',async()=>assert.equal((await setup().handler(req('series?embalse=other&variable=ndti_mediana'))).status,403));
test('server series redact partial/invalid values and retain dates',async()=>{
 const response=await setup().handler(req('series?embalse=amani&variable=ndti_mediana'));const data=await response.json() as {items:import('../lib/platform/contract.ts').Observation[]};
 assert.equal(data.items.length,4);assert.deepEqual(data.items.map((r:{valor:number|null})=>r.valor),[0.12,null,null,0.21]);
 assert.equal(response.headers.get('vary'),'Cookie, Authorization');
});
test('period filter and bad dates',async()=>{
 const {handler}=setup();const data=await(await handler(req('series?embalse=amani&variable=area_agua&desde=2021-09-01&hasta=2021-10-01'))).json() as {count:number};assert.equal(data.count,2);
 assert.equal((await handler(req('series?embalse=amani&variable=area_agua&desde=2021-02-30'))).status,400);
});
test('cross-origin login and invalid JSON blocked',async()=>{
 const {handler}=setup();assert.equal((await handler(req('login',{method:'POST',headers:{Origin:'https://evil.invalid','Content-Type':'application/json'},body:'{}'}))).status,403);
 assert.equal((await handler(req('login',{method:'POST',headers:{'Content-Type':'application/json'},body:'bad'}))).status,400);
});
test('oversized login stops before authentication',async()=>{
 const {handler}=setup();assert.equal((await handler(req('login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'x@example.invalid',password:'x'.repeat(3000)})}))).status,413);
});
test('successful login sets secure HttpOnly cookie, logout removes it',async()=>{
 const {handler}=setup();const response=await handler(req('login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'x@example.invalid',password:'test-only'})}));
 assert.equal(response.status,200);const cookie=response.headers.get('set-cookie')!;for(const flag of ['HttpOnly','Secure','SameSite=Strict','Path=/api/v1'])assert.ok(cookie.includes(flag));
 assert.ok((await handler(req('logout',{method:'POST'}))).headers.get('set-cookie')!.includes('Max-Age=0'));
});
test('Supabase adapter never trusts client role and checks current active membership',async()=>{
 const id='00000000-0000-0000-0000-000000000001';let active=true;
 const transport=(async(url:RequestInfo|URL)=>new Response(JSON.stringify(String(url).includes('/auth/')?{id,email:'x@example.invalid'}:[{role:'consulta',active,can_export:false,reservoirs:['amani']}]),{status:200})) as typeof fetch;
 const auth=supabaseAccess({SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'server'},transport);
 const request=req('session',{headers:{Authorization:'Bearer signed.token','X-Role':'administrador'}});
 assert.equal((await auth.authenticate(request)).role,'consulta');active=false;await assert.rejects(()=>auth.authenticate(request),(e:unknown)=>e instanceof ApiError&&e.status===403);
});
test('consultation links round trip only permitted filters, without credentials or arbitrary paths',()=>{
 const dates=['2021-08-01','2021-11-01'];
 assert.deepEqual(readConsultation(consultationSearch('series','area_agua',dates[0]),dates),{tab:'series',variable:'area_agua',date:dates[0]});
 assert.deepEqual(readConsultation('?vista=https://evil.invalid&variable=unknown&mes=2021-02-30&token=private',dates),{tab:'map',variable:'ndti_mediana',date:dates[1]});
 assert.ok(!consultationSearch('map','ndti_mediana',dates[0]).includes('token'));
});
test('availability never counts non-valid numeric values as usable',()=>{
 assert.deepEqual(monthAvailability(observations,'2021-08-01'),{count:5,valid:5,quality:'valido'});
 assert.deepEqual(monthAvailability(observations,'2021-09-01'),{count:5,valid:0,quality:'parcial'});
 assert.deepEqual(monthAvailability(observations,'2021-10-01'),{count:5,valid:0,quality:'no_valido'});
 assert.deepEqual(monthAvailability(observations,'2029-01-01'),{count:0,valid:0,quality:'no_valido'});
});
function recoveryApi(overrides:Partial<ApiDependencies>={}){
 const calls:{kind:string;value:string}[]=[];
 const deps:ApiDependencies={authenticate:async()=>reader,login:async()=>({access_token:'fixture',expires_in:60}),consume:async()=>true,audit:async()=>{},configured:true,observations:[],reservoirs:[],layers:()=>[],cookiePath:'/',recover:async email=>{calls.push({kind:'recover',value:email});},resetPassword:async token=>{calls.push({kind:'reset',value:token});},...overrides};
 return{handler:createPlatformApi(deps),calls};
}
const recoveryRequest=(path:string,body:unknown,origin?:string)=>req(path,{method:'POST',headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},body:JSON.stringify(body)});
test('password recovery is rate limited and same origin; denied requests never send mail',async()=>{
 const denied=recoveryApi({consume:async()=>false});assert.equal((await denied.handler(recoveryRequest('recuperacion',{email:'x@example.invalid'}))).status,429);assert.equal(denied.calls.length,0);
 const cross=recoveryApi();assert.equal((await cross.handler(recoveryRequest('recuperacion',{email:'x@example.invalid'},'https://evil.invalid'))).status,403);assert.equal(cross.calls.length,0);
});
test('recovery accepts a valid email without returning account existence, a session or password',async()=>{
 const app=recoveryApi();const response=await app.handler(recoveryRequest('recuperacion',{email:'READER@example.invalid'}));
 assert.equal(response.status,202);assert.deepEqual(app.calls,[{kind:'recover',value:'reader@example.invalid'}]);assert.equal(response.headers.get('set-cookie'),null);const body=await response.text();assert.ok(body.includes('Si la cuenta existe'));assert.ok(!body.includes('access_token'));
});
test('invalid recovery and reset bodies never call the identity provider',async()=>{
 const app=recoveryApi();for(const [path,body] of [['recuperacion',{email:'invalid'}],['restablecer',{token:'bad token',password:'long fixture phrase'}],['restablecer',{token:'fixture.token',password:'short'}]] as const)assert.equal((await app.handler(recoveryRequest(path,body))).status,400);
 assert.equal(app.calls.length,0);
});
test('reset only clears the app cookie after provider success, never issues a new session',async()=>{
 const app=recoveryApi();const response=await app.handler(recoveryRequest('restablecer',{token:'fixture.token',password:'synthetic phrase only'}));assert.equal(response.status,200);assert.equal(app.calls.length,1);assert.match(response.headers.get('set-cookie')!,/Max-Age=0/);
 const denied=recoveryApi({resetPassword:async()=>{throw new ApiError(401,'Enlace vencido');}});const failure=await denied.handler(recoveryRequest('restablecer',{token:'expired.token',password:'synthetic phrase only'}));assert.equal(failure.status,401);assert.equal(failure.headers.get('set-cookie'),null);
});
test('Supabase recovery uses an exact application return URL and only the public key',async()=>{
 let seen='';const transport=(async(url:RequestInfo|URL,init?:RequestInit)=>{seen=String(url);assert.equal(new Headers(init?.headers).get('apikey'),'fixture-anon');assert.equal(new Headers(init?.headers).get('authorization'),null);return new Response('{}');}) as typeof fetch;
 const auth=supabaseAccess({SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'fixture-anon',SUPABASE_SERVICE_ROLE_KEY:'fixture-server'},transport);await auth.recover!('reader@example.invalid');assert.equal(new URL(seen).searchParams.get('redirect_to'),'https://gesti-n-sedimentos.jloteror.workers.dev/login');
});
test('Supabase reset rejects inactive or unassigned accounts before any password write',async()=>{
 let writes=0,active=false,assigned=true;
 const transport=(async(url:RequestInfo|URL,init?:RequestInit)=>{if(init?.method==='PUT')writes++;return new Response(JSON.stringify(String(url).includes('/auth/')?{id:'00000000-0000-0000-0000-000000000001'}:[{role:'consulta',active,can_export:false,reservoirs:assigned?['amani']:[]} ]));}) as typeof fetch;
 const auth=supabaseAccess({SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'fixture-anon',SUPABASE_SERVICE_ROLE_KEY:'fixture-server'},transport);
 await assert.rejects(()=>auth.resetPassword!('fixture.token','synthetic phrase only'));active=true;assigned=false;await assert.rejects(()=>auth.resetPassword!('fixture.token','synthetic phrase only'));assert.equal(writes,0);
});
test('reservoir selection uses the authorized catalog and preserves its own spatial package',()=>{
 const catalog=[{id:'first',name:'Fixture A',region:'Test',manifest_url:'/reservoirs/first/manifest.json'},{id:'second',name:'Fixture B',region:'Test',manifest_url:'/reservoirs/second/manifest.json'}];
 const selected=chooseReservoir(catalog,['second'],'first');assert.equal(selected.selected.id,'second');assert.equal(selected.options.length,1);assert.equal(selected.selected.manifest_url,'/reservoirs/second/manifest.json');assert.throws(()=>chooseReservoir(catalog,[]));assert.equal(chooseReservoir(catalog,['first','second'],'second').selected.id,'second');
});
test('spatial manifest paths cannot send session credentials to remote origins or traverse directories',()=>{
 assert.equal(safeManifestPath('/reservoirs/second/manifest.json'),'/reservoirs/second/manifest.json');
 for(const path of ['https://evil.invalid/manifest.json','//evil.invalid/manifest.json','/reservoirs/../private.json','/api/v1/session','/reservoirs/second/manifest.json?token=x'])assert.equal(safeManifestPath(path),null);
});
test('consultation links retain the selected reservoir without allowing malformed identifiers',()=>{
 assert.match(consultationSearch('series','area_agua','2021-08-01','second'),/embalse=second/);assert.ok(!consultationSearch('series','area_agua','2021-08-01','../second').includes('embalse='));
});
