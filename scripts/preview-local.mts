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

const dist=fileURLToPath(new URL('../deploy/cloudflare/dist/',import.meta.url));
const port=Number(process.env.PORT??4173);
const ACCOUNTS:Record<string,Principal>={
  'consulta@demo.local':{id:'demo-consulta',email:'consulta@demo.local',role:'consulta',active:true,can_export:false,reservoirs:[...ENABLED_RESERVOIRS]},
  'investigador@demo.local':{id:'demo-investigador',email:'investigador@demo.local',role:'investigador',active:true,can_export:true,reservoirs:[...ENABLED_RESERVOIRS]},
  'admin@demo.local':{id:'demo-admin',email:'admin@demo.local',role:'administrador',active:true,can_export:true,reservoirs:[...ENABLED_RESERVOIRS]},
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
