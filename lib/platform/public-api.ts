import { PUBLIC_RESERVOIRS, reservoirSample } from './reservoir-catalog.ts';
import { presentObservation } from './contract.ts';

/** The Android guest catalog exposes the same curated samples as /explorar. */
export function publicSampleApi(request:Request):Response {
  const url=new URL(request.url);
  let status=200;
  let body:unknown;
  if(!['GET','HEAD'].includes(request.method)){status=405;body={error:'Método no permitido.'};}
  else if(url.pathname==='/api/public/v1/embalses')body={schema_version:'1.0',mode:'demo',items:PUBLIC_RESERVOIRS.map(({id,name,region,center})=>({id,name,region,center}))};
  else if(url.pathname==='/api/public/v1/paquete'){
    const r=reservoirSample(url.searchParams.get('embalse')??'');
    if(!r){status=404;body={error:'Embalse no publicado.'};}
    else body={schema_version:'1.0',mode:'demo',reservoir:{id:r.id,name:r.name,region:r.region},image:{url:r.image.url,bounds:r.image.bounds,fecha:r.image.date,source:r.image.source},boundary:{url:r.boundary.url,quality:'provisional'},observations:r.observations.map(presentObservation)};
  }else{status=404;body={error:'Recurso público no encontrado.'};}
  return new Response(request.method==='HEAD'?null:JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':status===200?'public, max-age=300':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',...(status===405?{Allow:'GET, HEAD'}:{})}});
}
