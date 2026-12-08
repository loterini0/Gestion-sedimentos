import { ApiError, type ApiDependencies } from './api.ts';
import { allowed, type Principal } from './access.ts';
import { uuid } from './admin.ts';
import { isVariable, observationsCsv, presentObservation, type Observation } from './contract.ts';
import { MAX_PACKAGE_JSON, parseDelivery, packageGaps, NDTI_LEGEND, type Delivery, type DeliverySummary, type DeliveryFile, type DeliveryManifest, type FileKey } from './delivery-contract.ts';

export interface ScientificRepository {
  catalog(ids:string[]):Promise<{id:string;name:string;region:string}[]>;
  list(actor:Principal,admin:boolean,page:number,reservoir?:string):Promise<DeliverySummary[]>;
  get(id:string):Promise<Delivery>;
  series(reservoir:string):Promise<Observation[]>;
  create(actor:Principal,manifest:DeliveryManifest):Promise<Delivery>;
  upload(actor:Principal,delivery:Delivery,file:DeliveryFile):Promise<{upload_url:string}>;
  check(actor:Principal,delivery:Delivery):Promise<Delivery>;
  change(actor:Principal,delivery:Delivery,operation:'activar'|'retirar'):Promise<Delivery>;
  asset(delivery:Delivery,file:DeliveryFile):Promise<Response>;
}
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'};
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers});
export async function boundedJson(request:Request,limit=MAX_PACKAGE_JSON){
  if(!request.headers.get('content-type')?.startsWith('application/json'))throw new ApiError(415,'Use JSON.');
  if(!request.body)throw new ApiError(400,'Falta el JSON.');
  const reader=request.body.getReader(),parts:Uint8Array[]=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new ApiError(413,'El JSON excede el tamaño permitido.');}parts.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
  try{const body=JSON.parse(new TextDecoder().decode(bytes));if(!body||typeof body!=='object'||Array.isArray(body))throw Error();return body as Record<string,unknown>;}catch{throw new ApiError(400,'JSON no válido.');}
}
function grant(actor:Principal,reservoir:string){if(!reservoir||!allowed(actor,'view',reservoir))throw new ApiError(403,'Embalse no autorizado.');}
export function deliveryView(d:Delivery){
  const m=d.manifest;
  return {...d,manifest:undefined,reservoir:{id:d.embalse,name:m.embalse.nombre,region:m.embalse.region},observations:m.observaciones.map(presentObservation),
    boundary:m.contorno&&m.archivos.some(f=>f.key==='poligono_geojson'&&f.calidad==='valido')?m.contorno:null,
    products:m.archivos.filter(f=>f.uso==='vista').map(f=>({key:f.key,producto:f.producto,calidad:f.calidad,bounds:f.bounds,url:f.calidad==='valido'?`/api/v1/procesamiento/archivo/${d.id}/${f.key}`:null})),
    originals:m.archivos.filter(f=>f.uso==='original').map(f=>({key:f.key,nombre:f.nombre,bytes:f.bytes,calidad:f.calidad,url:`/api/v1/procesamiento/archivo/${d.id}/${f.key}`})),
    source:m.fuente,inventory:m.inventario,report:m.informe,gaps:packageGaps(m),ndti_legend:NDTI_LEGEND};
}
export function scientificApi(deps:ApiDependencies,repository:ScientificRepository){return async(request:Request):Promise<Response>=>{
  try{
    const url=new URL(request.url),path=url.pathname.replace(/\/$/,''),admin=path.startsWith('/api/v1/admin/entregas');
    if(request.headers.get('origin')&&request.headers.get('origin')!==url.origin)throw new ApiError(403,'Origen no autorizado.');
    if(!deps.configured)throw new ApiError(503,'Recepción no configurada.');
    const actor=await deps.authenticate(request);
    if(!allowed(actor,admin?'manage_users':'view'))throw new ApiError(403,'Operación no autorizada.');
    if(!await deps.consume(`science:${admin?'admin:':''}${actor.id}`,admin?80:120,60))throw new ApiError(429,'Límite de solicitudes. Espere un minuto.');
    if(admin){
      const details=path.match(/^\/api\/v1\/admin\/entregas\/([^/]+)$/);
      if(details&&request.method==='GET'&&uuid(details[1])){const d=await repository.get(details[1]);grant(actor,d.embalse);return json({delivery:d});}
      if(path==='/api/v1/admin/entregas'&&request.method==='GET'){
        const page=Number(url.searchParams.get('pagina')??0);if(!Number.isSafeInteger(page)||page<0||page>1000)throw new ApiError(400,'Página no válida.');
        return json({items:await repository.list(actor,true,page),reservoirs:await repository.catalog(actor.reservoirs)});
      }
      if(path==='/api/v1/admin/entregas'&&request.method==='POST'){
        let manifest:DeliveryManifest;try{manifest=parseDelivery(await boundedJson(request));}catch(e){if(e instanceof ApiError)throw e;throw new ApiError(400,e instanceof Error?e.message:'Paquete no válido.');}
        grant(actor,manifest.embalse.id);
        return json({delivery:await repository.create(actor,manifest),message:'Borrador privado creado. Aún no es consultable por el equipo.'},201);
      }
      const match=path.match(/^\/api\/v1\/admin\/entregas\/([^/]+)\/(enlace-carga|comprobar|activar|retirar)$/);
      if(request.method!=='POST'||!match||!uuid(match[1]))throw new ApiError(404,'Operación no disponible.');
      const d=await repository.get(match[1]);grant(actor,d.embalse);
      const body=await boundedJson(request,2048);
      if(!Number.isSafeInteger(body.revision)||body.revision!==d.revision)throw new ApiError(409,'La entrega cambió. Actualice la lista.');
      if(match[2]==='enlace-carga'){
        if(d.estado!=='borrador')throw new ApiError(409,'Los archivos de una versión comprobada son inmutables.');
        const file=d.manifest.archivos.find(f=>f.key===body.key);if(!file)throw new ApiError(400,'Archivo no declarado en el paquete.');
        return json(await repository.upload(actor,d,file));
      }
      if(match[2]==='comprobar')return json({delivery:await repository.check(actor,d)});
      if(body.confirmar!==true)throw new ApiError(400,'Confirme el cambio de disponibilidad del equipo.');
      return json({delivery:await repository.change(actor,d,match[2] as 'activar'|'retirar')});
    }
    if(request.method!=='GET')throw new ApiError(405,'Método no permitido.');
    if(path==='/api/v1/procesamiento/embalses')return json({items:await repository.catalog(actor.reservoirs)});
    const fileMatch=path.match(/^\/api\/v1\/procesamiento\/archivo\/([^/]+)\/([a-z_]+)$/);
    if(fileMatch){
      if(!uuid(fileMatch[1]))throw new ApiError(404,'Archivo no disponible.');
      const d=await repository.get(fileMatch[1]);grant(actor,d.embalse);
      if(d.estado!=='activo'&&actor.role!=='administrador')throw new ApiError(404,'Versión no disponible para consulta.');
      const file=d.manifest.archivos.find(f=>f.key===fileMatch[2]);if(!file)throw new ApiError(404,'Archivo no declarado.');
      if(file.uso==='vista'&&file.calidad!=='valido')throw new ApiError(403,'Esta capa no tiene calidad válida.');
      if(file.uso==='original'){
        if(!allowed(actor,'export',d.embalse))throw new ApiError(403,'No tiene permiso de descarga de originales.');
        if(!await deps.consume(`export:${actor.id}`,5,86400))throw new ApiError(429,'Se alcanzó la cuota diaria de exportaciones.');
        await deps.audit(actor.id,'export_delivery:'+d.id+':'+file.key,d.embalse);
      }
      const response=await repository.asset(d,file),h=new Headers(response.headers);
      for(const [k,v] of Object.entries(headers))if(k!=='Content-Type')h.set(k,v);
      h.set('Content-Type',file.mime);h.set('Content-Disposition',`${file.uso==='original'?'attachment':'inline'}; filename="${file.nombre}"`);
      return new Response(response.body,{status:response.status,headers:h});
    }
    if(path==='/api/v1/procesamiento/paquete'){
      const id=url.searchParams.get('entrega');if(!uuid(id))throw new ApiError(400,'Seleccione una entrega.');
      const d=await repository.get(id);grant(actor,d.embalse);
      if(d.estado!=='activo')throw new ApiError(404,'Esta versión no está habilitada para consulta.');
      return json(deliveryView(d));
    }
    const reservoir=url.searchParams.get('embalse')??'';grant(actor,reservoir);
    if(path==='/api/v1/procesamiento/entregas')return json({items:await repository.list(actor,false,0,reservoir)});
    if(!['/api/v1/procesamiento/series','/api/v1/procesamiento/exportar'].includes(path))throw new ApiError(404,'Recurso no disponible.');
    const variable=url.searchParams.get('variable');if((variable!==null&&!isVariable(variable))||(path.endsWith('/exportar')&&variable===null))throw new ApiError(400,'Variable desconocida.');
    const rows=(await repository.series(reservoir)).filter(r=>variable===null||r.variable===variable).map(presentObservation);
    if(path.endsWith('/exportar')){
      if(!allowed(actor,'export',reservoir))throw new ApiError(403,'No tiene permiso de descarga.');
      if(!await deps.consume(`export:${actor.id}`,5,86400))throw new ApiError(429,'Se alcanzó la cuota diaria de exportaciones.');
      await deps.audit(actor.id,'export_scientific_csv',reservoir);
      return new Response(observationsCsv(rows),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="${reservoir}-${variable}-procesamiento.csv"`}});
    }
    return json({items:rows,mode:'procesamiento'});
  }catch(e){return json({error:e instanceof ApiError?e.message:'El servicio de productos no está disponible. La demostración no sustituye los resultados.'},e instanceof ApiError?e.status:503);}
};}
