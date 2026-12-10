/**
 * Vista previa local sin Supabase ni Cloudflare: sirve la compilación de deploy/cloudflare/dist
 * con el mismo enrutador del Worker y cuentas de demostración en memoria.
 * Uso: npm run build:external && node --experimental-strip-types scripts/preview-local.mts
 * Solo para desarrollo local: nunca se despliega ni se importa desde el Worker.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createExternalHost } from '../lib/platform/external-host.ts';
import { ApiError } from '../lib/platform/api.ts';
import type { Principal } from '../lib/platform/access.ts';
import { PUBLIC_RESERVOIRS } from '../lib/platform/reservoir-catalog.ts';
import { ENABLED_RESERVOIRS } from '../lib/platform/reservoir-policy.ts';
import type { TeamAdministration, TeamProfile } from '../lib/platform/admin.ts';
import type { ScientificRepository } from '../lib/platform/scientific-api.ts';
import type { Delivery, DeliveryManifest } from '../lib/platform/delivery-contract.ts';
import { parseObservations, observationsCsv, type Observation } from '../lib/platform/contract.ts';

const dist=fileURLToPath(new URL('../deploy/cloudflare/dist/',import.meta.url));
const port=Number(process.env.PORT??4173);
const ACCOUNTS:Record<string,Principal>={
  'consulta@demo.local':{id:'demo-consulta',email:'consulta@demo.local',role:'consulta',active:true,can_export:false,reservoirs:[...ENABLED_RESERVOIRS]},
  'investigador@demo.local':{id:'demo-investigador',email:'investigador@demo.local',role:'investigador',active:true,can_export:true,reservoirs:[...ENABLED_RESERVOIRS]},
  'admin@demo.local':{id:'00000000-0000-4000-8000-000000000001',email:'admin@demo.local',role:'administrador',active:true,can_export:true,reservoirs:[...ENABLED_RESERVOIRS]},
};
// Administración y entregas en memoria (sintéticas): permiten revisar esas pantallas sin Supabase.
// Se reinician al detener la vista previa y nunca tocan la base de datos real.
const profiles=new Map<string,TeamProfile>(Object.values(ACCOUNTS).map((u,i)=>{const id=u.id.length===36?u.id:`00000000-0000-4000-8000-00000000000${i+2}`;return [id,{user_id:id,email:u.email,role:u.role,active:true,can_export:u.can_export,reservoirs:[...u.reservoirs],activation_pending:false,activation_blocked:false,revision:1}];}));
const activation='http://127.0.0.1/activacion-de-demostracion';
const administration:TeamAdministration={
  list:async()=>({items:[...profiles.values()],has_more:false}),
  create:async(_actor,email,m)=>{const id=crypto.randomUUID();const profile={user_id:id,email,...m,active:false,activation_pending:true,revision:1};profiles.set(id,profile);return {profile,activation_link:activation};},
  update:async(_actor,id,m)=>{const old=profiles.get(id);if(!old)throw new ApiError(404,'Cuenta no encontrada.');if(old.revision!==m.revision)throw new ApiError(409,'El registro cambió; recargue.');const profile={...old,...m,revision:old.revision+1};profiles.set(id,profile);return profile;},
  link:async()=>({activation_link:activation}),
};
const demoRows=JSON.parse(await readFile(new URL('../public/platform-demo/amani.json',import.meta.url),'utf8')).observations as Observation[];
const lastMonth=demoRows.map(r=>r.fecha).sort().at(-1)!;
const observations=parseObservations(demoRows.filter(r=>r.fecha===lastMonth).map(r=>({...r,embalse:'amani',version:'demo-local'})));
const csv=new TextEncoder().encode(observationsCsv(observations));
const inventory={fuente:'Vista previa local (sintética)',numero_escenas:0,escenas:[]};
const inv=new TextEncoder().encode(JSON.stringify(inventory));
const sha=async(b:Uint8Array)=>Buffer.from(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)).toString('hex');
const manifest:DeliveryManifest={schema_version:'1.0',embalse:{id:'amani',nombre:'Amaní',region:'Caldas',pais:'Colombia'},periodo:lastMonth,version:'demo-local',tipo_dato:'demo',fuente:'Vista previa local (sintética)',observaciones:observations,contorno:null,inventario:inventory,archivos:[
  {key:'serie_csv',nombre:'serie_csv.csv',bytes:csv.length,sha256:await sha(csv),mime:'text/csv',producto:'serie',uso:'original',calidad:'valido'},
  {key:'inventario_json',nombre:'inventario_json.json',bytes:inv.length,sha256:await sha(inv),mime:'application/json',producto:'inventario',uso:'original',calidad:'valido'},
],informe:{preparador:'preview-local',advertencias:['Entrega sintética de la vista previa local: no son resultados científicos.']}};
const delivery:Delivery={id:'00000000-0000-4000-8000-0000000000d1',embalse:'amani',periodo:lastMonth,version:'demo-local',tipo_dato:'demo',estado:'activo',revision:1,created_at:new Date().toISOString(),manifest};
const science:ScientificRepository={
  catalog:async ids=>ids.includes('amani')?[{id:'amani',name:'Amaní',region:'Caldas'}]:[],
  list:async(actor,_admin,_page,reservoir)=>actor.reservoirs.includes('amani')&&(!reservoir||reservoir==='amani')?[(({manifest:_unused,...summary})=>{void _unused;return summary;})(delivery)]:[],
  get:async id=>{if(id!==delivery.id)throw new ApiError(404,'Entrega no encontrada.');return delivery;},
  series:async reservoir=>reservoir==='amani'?observations:[],
  create:async()=>{throw new ApiError(501,'La vista previa local no recibe paquetes.');},
  upload:async()=>{throw new ApiError(501,'La vista previa local no recibe paquetes.');},
  check:async(_actor,d)=>d,
  change:async()=>{throw new ApiError(501,'La vista previa local no cambia entregas.');},
  asset:async(_d,file)=>new Response(file.key==='serie_csv'?csv:inv,{headers:{'Content-Type':file.mime}}),
};
const TYPES:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/geo+json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain','.csv':'text/csv'};
const assets={async fetch(request:Request){
  const path=normalize(decodeURIComponent(new URL(request.url).pathname)).replace(/^([/\\])+/,'');
  const file=join(dist,path);
  if(!file.startsWith(dist))return new Response('Ruta no válida',{status:400});
  try{return new Response(await readFile(file),{headers:{'Content-Type':TYPES[extname(file)]??'application/octet-stream'}});}
  catch{return new Response(await readFile(join(dist,'index.html')),{headers:{'Content-Type':TYPES['.html']}});}
}};
const cookie=(request:Request)=>/(?:^|;\s*)sedimentos_session=([^;]+)/.exec(request.headers.get('cookie')??'')?.[1];
const handler=createExternalHost({
  configured:true,
  authenticate:async request=>{const token=cookie(request);const user=token?ACCOUNTS[Buffer.from(token,'base64url').toString()]:undefined;if(!user)throw new ApiError(401,'Inicie sesión para consultar los resultados.');return user;},
  login:async(email,password)=>{if(!ACCOUNTS[email]||password!=='demo')throw new ApiError(401,'Correo o contraseña incorrectos.');return {access_token:Buffer.from(email).toString('base64url'),expires_in:3600};},
  consume:async()=>true,audit:async()=>{},
  observations:PUBLIC_RESERVOIRS.flatMap(r=>r.observations),
  reservoirs:PUBLIC_RESERVOIRS.map(({id,name,region,manifest_url})=>({id,name,region,manifest_url})),
  layers:()=>null,
  administration,science,
},assets);
createServer(async(req,res)=>{
  const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(chunk as Buffer);
  const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string')headers.set(k,v);
  // Las cookies Secure no viajan por http://localhost en todos los navegadores; la vista previa las relaja.
  const request=new Request('http://127.0.0.1:'+port+req.url,{method:req.method,headers,body:chunks.length&&req.method!=='GET'&&req.method!=='HEAD'?Buffer.concat(chunks):undefined});
  const response=await handler(request);
  const out:Record<string,string>={};response.headers.forEach((v,k)=>{out[k]=k==='set-cookie'?v.replace('; Secure',''):v;});
  res.writeHead(response.status,out);res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port,'127.0.0.1',()=>console.log(`Vista previa local en http://127.0.0.1:${port} · cuentas *@demo.local, contraseña «demo»`));
