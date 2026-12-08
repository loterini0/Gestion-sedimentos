import { parseObservations, type Observation, type DataType, type Quality, validDate } from './contract.ts';

export const MAX_PACKAGE_JSON=2_000_000;
export const MAX_FILE_BYTES=50_000_000;
export const MAX_TOTAL_BYTES=150_000_000;
export const NDTI_LEGEND={min:-1,max:1,unit:'adimensional',label:'NDTI · indicador relativo sin calibrar',colors:['#264653','#F5F5DC','#9C4A22']};
export const FILE_RULES={
  serie_csv:['text/csv','csv','serie','original'],serie_origen:['application/json','json','serie','original'],
  poligono_geojson:['application/geo+json','geojson','poligono_agua','original'],inventario_json:['application/json','json','inventario','original'],
  rgb_cog:['image/tiff','tif','rgb','original'],ndti_cog:['image/tiff','tif','ndti','original'],mascara_cog:['image/tiff','tif','mascara_agua','original'],
  rgb_vista:['image/png','png','rgb','vista'],ndti_vista:['image/png','png','ndti','vista'],mascara_vista:['image/png','png','mascara_agua','vista'],
} as const;
export type FileKey=keyof typeof FILE_RULES;
export interface DeliveryFile {key:FileKey;nombre:string;bytes:number;sha256:string;mime:string;producto:string;uso:'original'|'vista';calidad:Quality;bounds?:number[];epsg?:number}
export interface DeliveryManifest {
  schema_version:'1.0';embalse:{id:string;nombre:string;region:string;pais:string};periodo:string;version:string;tipo_dato:DataType;fuente:string;
  observaciones:Observation[];contorno:Record<string,unknown>|null;inventario:{fuente:string;numero_escenas:number;escenas:{id:string;fecha?:string}[]};
  archivos:DeliveryFile[];informe:{preparador:string;advertencias:string[]};
}
export type DeliveryState='borrador'|'listo'|'activo'|'archivado'|'retirado';
export interface DeliverySummary {id:string;embalse:string;periodo:string;version:string;tipo_dato:DataType;estado:DeliveryState;revision:number;created_at:string;check_report?:Record<string,unknown>}
export interface Delivery extends DeliverySummary {manifest:DeliveryManifest}
export const identifier=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9_-]{1,64}$/.test(v);
export const monthly=(v:unknown):v is string=>validDate(v)&&v.endsWith('-01');
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
function text(v:unknown,name:string,max=250){if(typeof v!=='string'||!v.trim()||v.length>max)throw Error(name+' no es válido.');return v.trim();}
export function boundsValid(v:unknown):v is number[]{return Array.isArray(v)&&v.length===4&&v.every(x=>typeof x==='number'&&Number.isFinite(x))&&v[0]>=-180&&v[2]<=180&&v[1]>=-90&&v[3]<=90&&v[0]<v[2]&&v[1]<v[3];}
/** Geographic/domain validation; topological validation is performed by the Python preparer. */
export function validateBoundary(value:unknown,reservoir:string,period:string){
  if(!object(value)||value.type!=='FeatureCollection'||!Array.isArray(value.features)||!value.features.length||value.features.length>100)throw Error('Se requiere un GeoJSON FeatureCollection de polígonos.');
  if(value.crs)throw Error('GeoJSON debe estar en EPSG:4326, sin un CRS alternativo.');
  let count=0;const extent=[Infinity,Infinity,-Infinity,-Infinity];
  for(const feature of value.features){
    if(!object(feature)||feature.type!=='Feature'||!object(feature.geometry))throw Error('Objeto GeoJSON no válido.');
    const properties=feature.properties;
    if(object(properties)&&((properties.embalse!==undefined&&properties.embalse!==reservoir)||(properties.fecha!==undefined&&(!validDate(properties.fecha)||properties.fecha.slice(0,7)!==period.slice(0,7)))))throw Error('El contorno no corresponde al embalse y mes.');
    const g=feature.geometry,polygons=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:null;
    if(!Array.isArray(polygons)||!polygons.length)throw Error('Solo se admiten Polygon y MultiPolygon.');
    for(const polygon of polygons){
      if(!Array.isArray(polygon)||!polygon.length)throw Error('Polígono vacío.');
      for(const ring of polygon){
        if(!Array.isArray(ring)||ring.length<4)throw Error('Anillo GeoJSON incompleto.');
        for(const p of ring){if(++count>50000||!Array.isArray(p)||p.length<2||p.length>3||p.some(v=>typeof v!=='number'||!Number.isFinite(v))||Math.abs(p[0])>180||Math.abs(p[1])>90)throw Error('Coordenadas no válidas en EPSG:4326.');extent[0]=Math.min(extent[0],p[0]);extent[1]=Math.min(extent[1],p[1]);extent[2]=Math.max(extent[2],p[0]);extent[3]=Math.max(extent[3],p[1]);}
        const first=ring[0],last=ring.at(-1);if(first[0]!==last[0]||first[1]!==last[1])throw Error('Anillo GeoJSON sin cerrar.');
      }
    }
  }
  if(!boundsValid(extent))throw Error('Extensión del contorno no válida.');
  return {boundary:value,bounds:extent};
}
export function parseDelivery(input:unknown):DeliveryManifest {
  if(!object(input)||input.schema_version!=='1.0'||!object(input.embalse)||!identifier(input.embalse.id)||!monthly(input.periodo))throw Error('Revise el esquema, embalse y mes (AAAA-MM-01) del paquete.');
  const embalse={id:input.embalse.id,nombre:text(input.embalse.nombre,'Nombre'),region:text(input.embalse.region,'Región'),pais:text(input.embalse.pais,'País')};
  const periodo=input.periodo,version=text(input.version,'Versión',80),fuente=text(input.fuente,'Fuente');
  if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(version)||!['observado','simulado','demo'].includes(String(input.tipo_dato)))throw Error('Revise versión y tipo_dato.');
  const tipo_dato=input.tipo_dato as DataType,observaciones=parseObservations(input.observaciones);
  if(observaciones.length>5||observaciones.some(r=>r.embalse!==embalse.id||r.fecha!==periodo||r.version!==version||r.tipo_dato!==tipo_dato)||new Set(observaciones.map(r=>r.variable)).size!==observaciones.length)throw Error('Las series deben pertenecer a un solo embalse, mes, versión y tipo de dato, sin variables repetidas.');
  const contorno=input.contorno==null?null:validateBoundary(input.contorno,embalse.id,periodo).boundary;
  if(!object(input.inventario)||!Array.isArray(input.inventario.escenas)||input.inventario.escenas.length>1000)throw Error('Inventario de escenas no válido.');
  const escenas=input.inventario.escenas.map((s:unknown)=>{if(!object(s))throw Error('Escena no válida.');const id=text(s.id,'ID de escena');if(s.fecha!==undefined&&!validDate(s.fecha))throw Error('Fecha de escena no válida.');return{id,...(s.fecha?{fecha:s.fecha as string}:{})};});
  if(input.inventario.numero_escenas!==escenas.length||new Set(escenas.map(s=>s.id)).size!==escenas.length)throw Error('El número de escenas no coincide con el inventario.');
  if(tipo_dato==='observado'&&!escenas.length)throw Error('Un producto observado necesita inventario de escenas.');
  const inventario={fuente:text(input.inventario.fuente,'Fuente del inventario'),numero_escenas:escenas.length,escenas};
  if(!Array.isArray(input.archivos)||!input.archivos.length||input.archivos.length>10)throw Error('Declare entre 1 y 10 archivos del paquete.');
  const archivos=input.archivos.map((raw:unknown):DeliveryFile=>{
    if(!object(raw)||typeof raw.key!=='string'||!Object.hasOwn(FILE_RULES,raw.key))throw Error('Tipo de archivo desconocido.');
    const key=raw.key as FileKey,[mime,ext,producto,uso]=FILE_RULES[key];
    if(raw.mime!==mime||raw.producto!==producto||raw.uso!==uso||raw.nombre!==key+'.'+ext||!Number.isSafeInteger(raw.bytes)||Number(raw.bytes)<1||Number(raw.bytes)>MAX_FILE_BYTES||typeof raw.sha256!=='string'||!/^[a-f0-9]{64}$/.test(raw.sha256)||!['valido','parcial','no_valido'].includes(String(raw.calidad)))throw Error('Revise nombre, tamaño, SHA-256, formato y calidad de '+key+'.');
    if(uso==='vista'&&(!boundsValid(raw.bounds)||Number(raw.bytes)>5_000_000))throw Error('La vista PNG debe tener extensión WGS 84 y pesar hasta 5 MB.');
    if(!['image/tiff','image/png'].includes(mime)&&Number(raw.bytes)>2_000_000)throw Error('Los archivos de texto deben pesar hasta 2 MB.');
    if((ext==='tif'||ext==='geojson')&&(!Number.isSafeInteger(raw.epsg)||Number(raw.epsg)<1||(ext==='geojson'&&raw.epsg!==4326)))throw Error('EPSG no válido.');
    return{key,nombre:raw.nombre as string,bytes:raw.bytes as number,sha256:raw.sha256,mime,producto,uso,calidad:raw.calidad as Quality,...(uso==='vista'?{bounds:raw.bounds as number[]}:{}),...(raw.epsg?{epsg:raw.epsg as number}:{})};
  });
  if(new Set(archivos.map(f=>f.key)).size!==archivos.length||archivos.reduce((sum,f)=>sum+f.bytes,0)>MAX_TOTAL_BYTES||!archivos.some(f=>f.key==='serie_csv'))throw Error('Se requiere serie_csv, sin archivos repetidos y hasta 150 MB por paquete.');
  if(!!contorno!==archivos.some(f=>f.key==='poligono_geojson'))throw Error('El contorno y su archivo GeoJSON deben entregarse juntos.');
  for(const f of archivos.filter(f=>f.uso==='vista'))if(!archivos.some(x=>x.uso==='original'&&x.producto===f.producto))throw Error('Cada vista necesita su COG original.');
  if(!archivos.some(f=>f.key==='inventario_json'))throw Error('Falta el inventario JSON original.');
  if(!object(input.informe)||!Array.isArray(input.informe.advertencias)||input.informe.advertencias.length>30)throw Error('Falta el informe del preparador.');
  const informe={preparador:text(input.informe.preparador,'Preparador'),advertencias:input.informe.advertencias.map((v:unknown)=>text(v,'Advertencia',500))};
  return{schema_version:'1.0',embalse,periodo,version,tipo_dato,fuente,observaciones,contorno,inventario,archivos,informe};
}
export function packageGaps(m:DeliveryManifest){return ['rgb','ndti','mascara_agua','poligono_agua'].filter(producto=>!m.archivos.some(f=>f.producto===producto&&f.calidad==='valido'&&(producto==='poligono_agua'||f.uso==='vista')));}
export const assetPath=(d:Delivery,key:FileKey)=>`entregas/${d.embalse}/${d.id}/${d.manifest.archivos.find(f=>f.key===key)!.nombre}`;
