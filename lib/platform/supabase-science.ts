import { onlyEnabled } from './reservoir-policy.ts';
import { ApiError } from './api.ts';
import type { Principal } from './access.ts';
import type { PlatformConfig } from './supabase.ts';
import { parseObservations, parseObservationsCsv, presentObservation } from './contract.ts';
import { identifier, parseDelivery, assetPath, type Delivery, type DeliveryFile, type DeliveryManifest, type DeliverySummary } from './delivery-contract.ts';
import type { ScientificRepository } from './scientific-api.ts';
const BUCKET='sedimentos-originales';
const summary='id,embalse,periodo,version,tipo_dato,estado,revision,created_at,check_report';
const stable=(value:unknown):string=>JSON.stringify(value,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const hex=(buffer:ArrayBuffer)=>Array.from(new Uint8Array(buffer),v=>v.toString(16).padStart(2,'0')).join('');
async function bytes(response:Response,limit:number){
  if(!response.body)throw new ApiError(503,'Archivo vacío.');
  const reader=response.body.getReader(),parts:Uint8Array[]=[];let size=0;
  try{while(true){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>limit){await reader.cancel();throw new ApiError(409,'El archivo excede el tamaño declarado.');}parts.push(next.value);}}finally{reader.releaseLock();}
  const result=new Uint8Array(size);let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length;}return result;
}
export function supabaseScience(config:PlatformConfig,transport:typeof fetch=fetch):ScientificRepository {
  const base=config.SUPABASE_URL?.replace(/\/$/,'');
  async function raw(path:string,init:RequestInit={}){
    if(!base?.startsWith('https://')||!config.SUPABASE_SERVICE_ROLE_KEY)throw new ApiError(503,'Recepción no configurada.');
    return transport(base+path,{...init,signal:AbortSignal.timeout(20000),headers:{apikey:config.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+config.SUPABASE_SERVICE_ROLE_KEY,'Accept-Encoding':'identity',...init.headers}});
  }
  async function call<T>(path:string,body?:unknown):Promise<T>{
    const response=await raw(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await response.json().catch(()=>null);
    if(!response.ok){
      const error=data as {message?:string;code?:string}|null;
      const message=String(error?.message??'');
      if(message.includes('DELIVERY_FORBIDDEN'))throw new ApiError(403,'Su cuenta no tiene permiso sobre esta entrega.');
      if(message.includes('DELIVERY_CONFLICT'))throw new ApiError(409,'La entrega cambió. Actualice la lista.');
      if(message.includes('DELIVERY_STATE'))throw new ApiError(409,'Revise el estado de la entrega y compruebe los archivos antes de habilitarla.');
      if(message.includes('DELIVERY_MISSING'))throw new ApiError(404,'Entrega no disponible.');
      if(message.includes('DELIVERY_INVALID'))throw new ApiError(400,'El paquete no cumple el contrato.');
      if(error?.code==='23505')throw new ApiError(409,'Ya existe esa versión para el embalse y mes. Reanude el borrador o use otra versión.');
      throw new ApiError(503,'No se pudo consultar el almacenamiento científico.');
    }return data as T;
  }
  function ids(values:string[]){const safe=values.filter(identifier);if(!safe.length)return null;return '('+safe.join(',')+')';}
  async function get(id:string){
    const rows=await call<Delivery[]>(`/rest/v1/platform_deliveries?id=eq.${id}&select=${summary},manifest`);
    if(rows.length!==1)throw new ApiError(404,'Entrega no disponible.');
    return{...rows[0],manifest:parseDelivery(rows[0].manifest)};
  }
  async function mutate(actor:Principal,id:string,operation:string,revision?:number,manifest?:DeliveryManifest,report?:unknown){
    const data=await call<Delivery|Delivery[]>('/rest/v1/rpc/platform_delivery_change',{p_actor:actor.id,p_id:id,p_operation:operation,p_revision:revision??null,p_manifest:manifest??null,p_report:report??null});
    const d=Array.isArray(data)?data[0]:data;if(!d||d.id!==id)throw new ApiError(503,'No se pudo confirmar el estado. Actualice la lista.');return d;
  }
  const objectUrl=(d:Delivery,f:DeliveryFile)=>'/storage/v1/object/'+BUCKET+'/'+assetPath(d,f.key);
  async function info(d:Delivery,f:DeliveryFile){
    const response=await raw('/storage/v1/object/info/'+BUCKET+'/'+assetPath(d,f.key));
    if(!response.ok){if([400,404].includes(response.status))return null;throw new ApiError(503,'No se pudo verificar el almacenamiento.');}
    const metadata=await response.json() as {size?:number;metadata?:{size?:number}};return metadata.size??metadata.metadata?.size??null;
  }
  async function asset(d:Delivery,f:DeliveryFile){
    const response=await raw(objectUrl(d,f));
    if(!response.ok)throw new ApiError(503,'El archivo no está disponible. No se sustituirá por una muestra.');
    if(response.headers.get('content-length')&&Number(response.headers.get('content-length'))!==f.bytes){await response.body?.cancel();throw new ApiError(503,'El tamaño del archivo no coincide con la versión comprobada.');}
    return response;
  }
  return {
    catalog:async(grants)=>{const filter=ids(grants);if(!filter)return[];const rows=await call<{id:string;nombre:string;region:string}[]>(`/rest/v1/platform_reservoirs?id=in.${filter}&select=id,nombre,region&order=nombre.asc&limit=500`);return onlyEnabled(rows.map(r=>({id:r.id,name:r.nombre,region:r.region})));},
    list:async(actor,admin,page,reservoir)=>{
      const filter=ids(reservoir?[reservoir]:actor.reservoirs);if(!filter)return[];
      return call<DeliverySummary[]>(`/rest/v1/platform_deliveries?embalse=in.${filter}&select=${summary}${admin?'':'&estado=eq.activo'}&order=periodo.desc,created_at.desc&limit=${admin?20:240}&offset=${admin?page*20:0}`);
    },get,
    series:async reservoir=>{
      if(!identifier(reservoir))throw new ApiError(400,'Embalse no válido.');
      const rows=await call<{observaciones:unknown}[]>(`/rest/v1/platform_deliveries?embalse=eq.${reservoir}&estado=eq.activo&select=observaciones:manifest->observaciones&order=periodo.asc&limit=240`);
      return rows.length?parseObservations(rows.flatMap(r=>r.observaciones as unknown[])).map(presentObservation):[];
    },
    create:async(actor,manifest)=>mutate(actor,crypto.randomUUID(),'crear',undefined,manifest),
    upload:async(_actor,d,f)=>{
      const existing=await info(d,f);
      if(existing!==null){if(existing!==f.bytes)throw new ApiError(409,'Existe un archivo distinto. Cree otra versión; no se sobrescriben archivos.');return{already_uploaded:true,upload_url:''};}
      const data=await call<{url:string}>('/storage/v1/object/upload/sign/'+BUCKET+'/'+assetPath(d,f.key),{});
      const signed=new URL(base!+'/storage/v1'+data.url),expected='/storage/v1/object/upload/sign/'+BUCKET+'/'+assetPath(d,f.key);
      if(signed.origin!==new URL(base!).origin||signed.pathname!==expected||!signed.searchParams.get('token'))throw new ApiError(502,'El almacenamiento no devolvió un enlace de carga válido.');
      return{upload_url:signed.href};
    },
    check:async(actor,d)=>{
      if(d.estado!=='borrador')throw new ApiError(409,'La entrega ya fue comprobada.');
      const checked:string[]=[];
      for(const f of d.manifest.archivos){
        if(await info(d,f)!==f.bytes)throw new ApiError(409,'Falta el archivo o su tamaño no coincide: '+f.nombre);
        if(f.mime==='image/tiff'){
          const response=await raw(objectUrl(d,f),{headers:{Range:'bytes=0-31'}});
          if(!response.ok||!response.body)throw new ApiError(409,'No se pudo leer la cabecera TIFF de '+f.nombre);
          const reader=response.body.getReader();let first:Uint8Array|undefined;
          try{first=(await reader.read()).value;}finally{await reader.cancel();}
          if(!first||first.length<4||!((first[0]===73&&first[1]===73&&[42,43].includes(first[2])&&first[3]===0)||(first[0]===77&&first[1]===77&&first[2]===0&&[42,43].includes(first[3]))))throw new ApiError(409,'Cabecera TIFF no válida: '+f.nombre);
        }else{
          const content=await bytes(await asset(d,f),f.bytes);
          if(content.length!==f.bytes||hex(await crypto.subtle.digest('SHA-256',content))!==f.sha256)throw new ApiError(409,'SHA-256 no coincide: '+f.nombre);
          if(f.mime==='image/png'){
            const magic=[137,80,78,71,13,10,26,10];const view=new DataView(content.buffer);
            if(content.length<33||!magic.every((v,i)=>content[i]===v)||view.getUint32(16)>2048||view.getUint32(20)>2048||!view.getUint32(16)||!view.getUint32(20))throw new ApiError(409,'Vista PNG no válida o mayor a 2048 píxeles.');
          }else{
            const text=new TextDecoder().decode(content);
            if(f.key==='serie_csv'&&stable(parseObservationsCsv(text))!==stable(d.manifest.observaciones))throw new ApiError(409,'La serie CSV no coincide con el paquete.');
            if(f.key==='poligono_geojson'&&stable(JSON.parse(text))!==stable(d.manifest.contorno))throw new ApiError(409,'El GeoJSON no coincide con el paquete.');
            if(f.key==='inventario_json'&&stable(parseDelivery({...d.manifest,inventario:JSON.parse(text)}).inventario)!==stable(d.manifest.inventario))throw new ApiError(409,'El inventario no coincide con el paquete.');
          }
        }checked.push(f.key);
      }
      return mutate(actor,d.id,'verificar',d.revision,undefined,{files_checked:true,archivos:checked,checked_at:new Date().toISOString(),alcance:'JSON/CSV/GeoJSON/PNG: SHA-256 y contrato. COG: tamaño y cabecera TIFF; georreferenciación, NoData y dominio se verifican con el preparador Python. No es calibración ni validación científica.'});
    },
    change:async(actor,d,operation)=>mutate(actor,d.id,operation,d.revision),asset,
  };
}
