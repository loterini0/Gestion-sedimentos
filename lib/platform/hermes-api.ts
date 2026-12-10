const HERMES_BASE='https://ojaco12.github.io/hermes-monitor/api/v1/';
const RESERVOIRS=new Set(['amani','betania']);
const JSON_RESOURCES=new Set(['resumen.json','serie_mensual.json','serie_escena.json','alertas.json','capas.json','poligonos.json','dominio.geojson','bitacora.json','cuenca.geojson','cuenca_bosque.json','clasificador.json']);
const ASSET_PATH=/^(amani|betania)\/capas\/\d{4}-\d{2}_(?:rgb|ndti|ndwi|ndci|rf|sst)\.png$/;
const POLYGON_PERIOD=/^\d{4}-\d{2}\.geojson$/;
const TTL=60*60*1000, STALE=24*60*60*1000, MAX_BYTES=15*1024*1024;
type Cached={body:ArrayBuffer;contentType:string;expires:number;staleUntil:number};
class UpstreamError extends Error{status:number;constructor(message:string,status:number){super(message);this.status=status;}}
const cache=new Map<string,Cached>();
const inflight=new Map<string,Promise<Cached>>();
const headers=(contentType:string,stale=false)=>({'Content-Type':contentType,'Cache-Control':'public, max-age=300, s-maxage=3600','X-Content-Type-Options':'nosniff','X-Hermes-Cache':stale?'stale':'fresh'});
function jsonError(message:string,status:number){return new Response(JSON.stringify({error:message}),{status,headers:{...headers('application/json; charset=utf-8'),'Cache-Control':'no-store'}});}
async function load(key:string,fetcher:typeof fetch,accept:string):Promise<Cached>{
 const existing=cache.get(key);if(existing&&existing.expires>Date.now())return existing;
 const pending=inflight.get(key);if(pending)return pending;
 const task=(async()=>{
  let response:Response|undefined;
  for(let attempt=0;attempt<3;attempt++){
   try{
    response=await fetcher(new URL(key,HERMES_BASE),{headers:{Accept:accept},signal:AbortSignal.timeout(9000),redirect:'error'});
    if(response.ok)break;
    if(response.status<500&&response.status!==429)throw new UpstreamError('Fuente HERMES no disponible.',response.status);
   }catch(error){if(error instanceof UpstreamError||attempt===2)throw error;}
   if(attempt<2)await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));
  }
  if(!response?.ok)throw new Error('Fuente HERMES no disponible.');
  const contentType=response.headers.get('content-type')??'';
  if(accept==='application/json'&&!contentType.toLowerCase().includes('json'))throw new Error('Respuesta HERMES no válida.');
  if(accept==='image/png'&&!contentType.toLowerCase().startsWith('image/png'))throw new Error('Capa HERMES no válida.');
  const body=await response.arrayBuffer();if(body.byteLength===0||body.byteLength>MAX_BYTES)throw new Error('Recurso HERMES fuera del tamaño permitido.');
  if(accept==='application/json'){try{JSON.parse(new TextDecoder().decode(body));}catch{throw new Error('JSON HERMES no válido.');}}
  const item={body,contentType,expires:Date.now()+TTL,staleUntil:Date.now()+STALE};cache.set(key,item);return item;
 })();
 inflight.set(key,task);
 try{return await task;}finally{inflight.delete(key);}
}
function rewriteLayerUrls(value:unknown,reservoir:string):unknown{
 if(!value||typeof value!=='object')return value;
 if(Array.isArray(value))return value.map(item=>rewriteLayerUrls(item,reservoir));
 const result:Record<string,unknown>={...(value as Record<string,unknown>)};
 if(typeof result.url==='string'&&ASSET_PATH.test(result.url)&&result.url.startsWith(reservoir+'/'))result.url='/api/public/v1/hermes/'+reservoir+'/asset?path='+encodeURIComponent(result.url);
 for(const [key,item] of Object.entries(result))if(key!=='url')result[key]=rewriteLayerUrls(item,reservoir);
 return result;
}
export async function hermesPublicApi(request:Request,fetcher:typeof fetch=fetch):Promise<Response>{
 const url=new URL(request.url);
 if(request.method!=='GET'&&request.method!=='HEAD')return jsonError('Método no permitido.',405);
 const parts=url.pathname.split('/').filter(Boolean);
 // /api/public/v1/hermes/estado | catalogo | :reservoir/:resource
 if(parts.length<5||parts[0]!=='api'||parts[1]!=='public'||parts[2]!=='v1'||parts[3]!=='hermes')return jsonError('Recurso no disponible.',404);
 let key:string,accept='application/json';
 if(parts.length===5&&['estado','catalogo'].includes(parts[4]))key=parts[4]==='estado'?'estado.json':'catalogo.json';
 else if(parts.length===6&&RESERVOIRS.has(parts[4])){
  const reservoir=parts[4],resource=parts[5];
  if(resource==='asset'){
   const path=url.searchParams.get('path')??'';
   if(!ASSET_PATH.test(path)||!path.startsWith(reservoir+'/'))return jsonError('Capa no disponible.',404);
   key=path;accept='image/png';
  }else{
   if(!JSON_RESOURCES.has(resource))return jsonError('Recurso no disponible.',404);
   key=reservoir+'/'+resource;
  }
 }else if(parts.length===7&&RESERVOIRS.has(parts[4])&&parts[5]==='poligono'&&POLYGON_PERIOD.test(parts[6])){
  key=parts[4]+'/poligonos/'+parts[6];
 }else return jsonError('Recurso no disponible.',404);
 try{
  const item=await load(key,fetcher,accept);
  const body=accept==='application/json'&&key.endsWith('/capas.json')
    ?new TextEncoder().encode(JSON.stringify(rewriteLayerUrls(JSON.parse(new TextDecoder().decode(item.body)),parts[4]))).buffer
    :item.body;
  return new Response(request.method==='HEAD'?null:body,{status:200,headers:headers(item.contentType)});
 }catch(error){
  const fallback=cache.get(key);
  if(fallback&&fallback.staleUntil>Date.now()){
   const staleBody=accept==='application/json'&&key.endsWith('/capas.json')?new TextEncoder().encode(JSON.stringify(rewriteLayerUrls(JSON.parse(new TextDecoder().decode(fallback.body)),parts[4]))).buffer:fallback.body;
   return new Response(request.method==='HEAD'?null:staleBody,{status:200,headers:headers(fallback.contentType,true)});
  }
  if(error instanceof UpstreamError&&error.status===404)return jsonError('Recurso no publicado por HERMES.',404);
  return jsonError('No fue posible consultar HERMES. Intente más tarde.',503);
 }
}
