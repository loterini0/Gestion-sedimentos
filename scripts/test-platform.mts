import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseObservations, parseObservationsCsv, observationsCsv, presentObservation } from '../lib/platform/contract.ts';
import { allowed, type Principal } from '../lib/platform/access.ts';
import { createPlatformApi, ApiError, type ApiDependencies } from '../lib/platform/api.ts';
import { consultationSearch, monthAvailability, readConsultation } from '../lib/platform/presentation.ts';
import { chooseReservoir, safeManifestPath } from '../lib/platform/reservoir-selection.ts';
import { supabaseAccess } from '../lib/platform/supabase.ts';
import { supabaseAdministration } from '../lib/platform/supabase-admin.ts';
import type { TeamAdministration, TeamProfile, Membership } from '../lib/platform/admin.ts';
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

// No real accounts, passwords, generated links or email are used by these fixtures.
const admin:Principal={...reader,id:'00000000-0000-0000-0000-000000000001',role:'administrador'};
const targetId='00000000-0000-0000-0000-000000000002';
const member:Membership={role:'consulta',active:false,can_export:false,reservoirs:['amani'],revision:1,activation_blocked:false};
const pending:TeamProfile={...member,user_id:targetId,email:'fixture@example.invalid',activation_pending:true};
function adminApi(actor:Principal|null=admin,quota=true,overrides:Partial<TeamAdministration>={}){
 const calls:string[]=[];
 const administration:TeamAdministration={list:async()=>{calls.push('list');return{items:[pending],has_more:false};},create:async()=>{calls.push('create');return{profile:pending,activation_link:'https://fixture.invalid/activation'};},update:async()=>{calls.push('update');return pending;},link:async()=>{calls.push('link');return{activation_link:'https://fixture.invalid/activation'};},...overrides};
 return {calls,handler:createPlatformApi({authenticate:async()=>{if(!actor)throw new ApiError(401,'Inicie sesión');return actor;},login:async()=>({access_token:'fixture',expires_in:60}),consume:async()=>quota,audit:async()=>{},configured:true,observations:[],reservoirs:[fixture.reservoir],layers:()=>[],administration})};
}
const adminRequest=(path='',method='GET',body?:unknown,origin?:string)=>req('admin/usuarios'+path,{method,headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
test('admin API denies anonymous, reader, investigator and inactive administrator before adapter calls',async()=>{
 for(const actor of [null,reader,{...reader,role:'investigador' as const},{...admin,active:false}]){
  const app=adminApi(actor);for(const request of [adminRequest(),adminRequest('','POST',{...member,email:pending.email,role:'administrador',confirm_admin:true})]){
   const r=await app.handler(request);assert.equal(r.status,actor?403:401);assert.ok(!(await r.text()).includes('activation_link'));
  }assert.deepEqual(app.calls,[]);
 }
});
test('admin list and pending creation are private and expose no session credentials',async()=>{
 const app=adminApi();const list=await app.handler(adminRequest());assert.equal(list.status,200);assert.equal(list.headers.get('cache-control'),'private, no-store');
 const data=await list.json() as {actor_id:string;reservoirs:unknown[]};assert.equal(data.actor_id,admin.id);assert.equal(data.reservoirs.length,1);
 const created=await app.handler(adminRequest('','POST',{...member,email:'FIXTURE@example.invalid'}));assert.equal(created.status,201);assert.equal(created.headers.get('set-cookie'),null);assert.deepEqual(app.calls,['list','create']);
});
test('admin validates grants, activation state, admin confirmation and malformed JSON before account creation',async()=>{
 for(const body of [null,[],{...member,email:'bad'},{...member,email:pending.email,active:true},{...member,email:pending.email,role:'administrador'},{...member,email:pending.email,can_export:true},{...member,email:pending.email,reservoirs:[]},{...member,email:pending.email,reservoirs:['amani','amani']},{...member,email:pending.email,reservoirs:['other']},{...member,email:pending.email,activation_blocked:true}]){
  const app=adminApi();assert.equal((await app.handler(adminRequest('','POST',body))).status,400,JSON.stringify(body));assert.deepEqual(app.calls,[]);
 }
});
test('admin self-protection, revision conflict, quotas and same-origin apply before mutation',async()=>{
 const app=adminApi();assert.equal((await app.handler(adminRequest('/'+admin.id,'PATCH',member))).status,409);assert.equal((await app.handler(adminRequest('/bad-id','PATCH',member))).status,404);assert.equal((await app.handler(adminRequest('','POST',{...member,email:pending.email},'https://other.invalid'))).status,403);assert.deepEqual(app.calls,[]);
 assert.equal((await app.handler(adminRequest('?pagina=-1'))).status,400);
 assert.equal((await adminApi(admin,false).handler(adminRequest('/'+targetId+'/enlace','POST',{}))).status,429);
 const conflict=adminApi(admin,true,{update:async()=>{throw new ApiError(409,'El registro cambió');}});assert.equal((await conflict.handler(adminRequest('/'+targetId,'PATCH',member))).status,409);
 assert.equal((await app.handler(adminRequest('/'+targetId,'PATCH',{...member,revision:0}))).status,400);
});
const mockConfig={SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_ANON_KEY:'synthetic-anon',SUPABASE_SERVICE_ROLE_KEY:'synthetic-server'};
const returnUrl='https://gesti-n-sedimentos.jloteror.workers.dev/login';
const fakeLink=(type:string)=>mockConfig.SUPABASE_URL+'/auth/v1/verify?token=synthetic&type='+type+'&redirect_to='+encodeURIComponent(returnUrl);
test('admin creates Auth invite without mail and saves an inactive membership only on the server',async()=>{
 const calls:{path:string;body:Record<string,unknown>}[]=[];
 const transport=(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const url=new URL(String(input)),body=init?.body?JSON.parse(String(init.body)):{};calls.push({path:url.pathname,body});assert.equal(new Headers(init?.headers).get('apikey'),'synthetic-server');
  if(url.pathname==='/auth/v1/admin/generate_link'){assert.equal(url.searchParams.get('redirect_to'),returnUrl);return Response.json({id:targetId,email:pending.email,verification_type:'invite',action_link:fakeLink('invite')});}
  if(url.pathname==='/rest/v1/rpc/platform_admin_save_profile')return Response.json(pending);
  return Response.json([]);
 }) as typeof fetch;
 const result=await supabaseAdministration(mockConfig,transport).create(admin,pending.email!,member);
 assert.equal(result.activation_link,fakeLink('invite'));assert.deepEqual(calls.map(c=>c.path),['/rest/v1/platform_profiles','/auth/v1/admin/generate_link','/rest/v1/rpc/platform_admin_save_profile']);assert.deepEqual(calls[1].body,{type:'invite',email:pending.email});assert.equal(calls[2].body.p_active,false);assert.equal(calls[2].body.p_actor,admin.id);assert.equal(calls[2].body.p_create,true);assert.ok(!JSON.stringify(calls).includes('password'));
});
test('admin rejects foreign redirect links and existing members before granting access',async()=>{
 let saved=0;
 const transport=(async(input:RequestInfo|URL)=>{const path=new URL(String(input)).pathname;if(path.includes('/rpc/'))saved++;return Response.json(path.includes('generate_link')?{id:targetId,email:pending.email,verification_type:'invite',action_link:'https://evil.invalid/link'}:[]);}) as typeof fetch;
 await assert.rejects(()=>supabaseAdministration(mockConfig,transport).create(admin,pending.email!,member),(e:unknown)=>e instanceof ApiError&&e.status===502);assert.equal(saved,0);
 let generated=0;const exists=(async(input:RequestInfo|URL)=>{if(String(input).includes('generate_link'))generated++;return Response.json([{user_id:targetId}]);}) as typeof fetch;
 await assert.rejects(()=>supabaseAdministration(mockConfig,exists).create(admin,pending.email!,member),(e:unknown)=>e instanceof ApiError&&e.status===409);assert.equal(generated,0);
});
test('only enabled pending members get regenerated activation links, never active members',async()=>{
 for(const profile of [{...pending,active:true},{...pending,activation_blocked:true},{...pending,activation_pending:false},{...pending,reservoirs:['other']}]){
  let generated=0;const transport=(async(input:RequestInfo|URL)=>{if(String(input).includes('generate_link'))generated++;return Response.json([profile]);}) as typeof fetch;
  await assert.rejects(()=>supabaseAdministration(mockConfig,transport).link(admin,targetId),(e:unknown)=>e instanceof ApiError&&e.status===409);assert.equal(generated,0);
 }
});
test('an Auth identity without project membership can resume setup without duplicate accounts or mail',async()=>{
 const types:string[]=[];let saved=0;
 const transport=(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=new URL(String(input)).pathname;
  if(path.includes('generate_link')){const type=JSON.parse(String(init?.body)).type;types.push(type);if(type==='invite')return Response.json({msg:'Email already registered'},{status:422});return Response.json({id:targetId,email:pending.email,verification_type:type,action_link:fakeLink(type)});}
  if(path.includes('/rpc/')){saved++;return Response.json(pending);}return Response.json([]);
 }) as typeof fetch;
 const result=await supabaseAdministration(mockConfig,transport).create(admin,pending.email!,member);assert.equal(result.profile.active,false);assert.deepEqual(types,['invite','recovery']);assert.equal(saved,1);
});
test('pending activation checks identity, audits, changes password as its user, then atomically activates',async()=>{
 const calls:string[]=[];let blocked=false,revisionConflict=false;
 const transport=(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const path=new URL(String(input)).pathname;calls.push((init?.method??'GET')+' '+path);
  if(path==='/rest/v1/platform_profiles')return Response.json([{...pending,activation_blocked:blocked}]);
  if(path==='/rest/v1/platform_audit'){assert.equal(JSON.parse(String(init?.body)).reservoir,'');return new Response(null,{status:201});}
  if(path==='/rest/v1/rpc/platform_complete_activation'){assert.deepEqual(JSON.parse(String(init?.body)),{p_user:targetId,p_revision:1});return revisionConflict?Response.json({message:'ADMIN_CONFLICT'},{status:400}):Response.json(true);}
  assert.equal(new Headers(init?.headers).get('authorization'),'Bearer synthetic.user.token');assert.equal(new Headers(init?.headers).get('apikey'),'synthetic-anon');return Response.json({id:targetId});
 }) as typeof fetch;
 const adapter=supabaseAccess(mockConfig,transport);await adapter.resetPassword!('synthetic.user.token','synthetic fixture phrase');assert.deepEqual(calls,['GET /auth/v1/user','GET /rest/v1/platform_profiles','POST /rest/v1/platform_audit','PUT /auth/v1/user','POST /rest/v1/rpc/platform_complete_activation']);
 calls.length=0;blocked=true;await assert.rejects(()=>adapter.resetPassword!('synthetic.user.token','synthetic fixture phrase'),(e:unknown)=>e instanceof ApiError&&e.status===403);assert.ok(!calls.some(p=>p.startsWith('PUT')||p.includes('/rpc/')));
 calls.length=0;blocked=false;revisionConflict=true;await assert.rejects(()=>adapter.resetPassword!('synthetic.user.token','synthetic fixture phrase'),(e:unknown)=>e instanceof ApiError&&e.status===409);
});
test('administrative recovery requires explicit confirmation and cannot target the administrator own account',async()=>{
 let called=0;const app=adminApi(admin,true,{recovery:async()=>{called++;return{activation_link:fakeLink('recovery')};}});
 assert.equal((await app.handler(adminRequest('/'+targetId+'/recuperacion','POST',{}))).status,400);
 assert.equal((await app.handler(adminRequest('/'+admin.id+'/recuperacion','POST',{confirmar:true}))).status,409);assert.equal(called,0);
 const response=await app.handler(adminRequest('/'+targetId+'/recuperacion','POST',{confirmar:true}));assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal(called,1);
});
test('manual recovery is limited to active, granted members and does not write passwords or send mail',async()=>{
 let active=true,generated=0;const paths:string[]=[];
 const transport=(async(input:RequestInfo|URL,init?:RequestInit)=>{const u=new URL(String(input));paths.push(u.pathname);if(u.pathname.includes('platform_profiles'))return Response.json([{...pending,active,activation_pending:false}]);
  if(u.pathname.includes('generate_link')){generated++;return Response.json({id:targetId,email:pending.email,verification_type:'recovery',action_link:fakeLink('recovery')});}
  assert.equal(init?.method,'POST');assert.equal(u.pathname,'/rest/v1/platform_audit');assert.ok(!String(init?.body).includes('synthetic&'));return Response.json({});
 }) as typeof fetch;
 const adapter=supabaseAdministration(mockConfig,transport);await adapter.recovery!(admin,targetId);assert.equal(generated,1);assert.ok(!paths.some(p=>p.endsWith('/recover')||p.endsWith('/user')));
 active=false;await assert.rejects(()=>adapter.recovery!(admin,targetId),(e:unknown)=>e instanceof ApiError&&e.status===409);assert.equal(generated,1);
});

test('administration grants only enabled reservoirs (Amaní y Betania)',async()=>{
 const {membershipInput}=await import('../lib/platform/admin.ts');
 const actor={id:'00000000-0000-4000-8000-000000000001',email:'admin@demo.local',role:'administrador',active:true,can_export:true,reservoirs:['amani','betania']} as unknown as Principal;
 const base={role:'investigador',active:true,can_export:false,revision:1,activation_blocked:false};
 assert.deepEqual(membershipInput({...base,reservoirs:['amani']},actor,['amani','betania']).reservoirs,['amani']);
 assert.deepEqual(membershipInput({...base,reservoirs:['amani','betania']},actor,['amani','betania']).reservoirs,['amani','betania']);
 assert.throws(()=>membershipInput({...base,reservoirs:['otro']},{...actor,reservoirs:['amani','betania','otro']},['amani','betania','otro']),(e:unknown)=>e instanceof ApiError&&e.status===400);
});
