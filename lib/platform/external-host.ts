import { loginHtml } from './login-page.ts';
import { PUBLIC_FONT_PATHS } from './appearance.ts';
import { allowed } from './access.ts';
import { ApiError, createPlatformApi, type ApiDependencies } from './api.ts';
import { safeConsultationSearch } from './presentation.ts';
import { forTeamSession, publicHomeHtml, publicCatalogHtml, publicSampleHtml, publicNotFoundHtml, PUBLIC_SAMPLE_ASSETS } from './public-pages.ts';
import { reservoirSample } from './reservoir-catalog.ts';
import { publicSampleApi } from './public-api.ts';
import { scientificApi } from './scientific-api.ts';
import { hermesPublicApi } from './hermes-api.ts';
import { hermesDashboardHtml } from './hermes-pages.ts';
// Cross-origin HTTPS services receive only this site's origin, never private paths.
// OSM requires the genuine site Referer; same-origin suppressed it for map tiles.
// Page-like paths outside these private prefixes are unknown pages: answer 404 instead of sending visitors to /login.
const PRIVATE_PREFIX=/^\/(?:plataforma|assets|j2-data|reservoirs|muestra|fonts|platform-demo)(?:\/|$)/;
const privateHeaders={'Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
// Public pages change their team link when a session cookie exists, so caches must key on Cookie.
const hasSession=(request:Request)=>/(?:^|;\s*)sedimentos_session=[A-Za-z0-9._-]+/.test(request.headers.get('cookie')??'');
const publicHeaders=(signedIn:boolean)=>({'Content-Type':'text/html; charset=utf-8','Cache-Control':signedIn?'private, no-cache':'public, max-age=300','Vary':'Cookie','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
/** Requests for both pages and assets must pass the gate before ASSETS.fetch. */
export function createExternalHost(deps:ApiDependencies,assets:{fetch(request:Request):Promise<Response>}) {
  const api=createPlatformApi({...deps,cookiePath:'/'});
  const science=deps.science?scientificApi(deps,deps.science):null;
  const dates=Array.from(new Set(deps.observations.map(row=>row.fecha))).sort();
  const ids=deps.reservoirs.map(r=>r.id);
  return async(request:Request):Promise<Response>=>{
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/public/v1/hermes/'))return hermesPublicApi(request);
    if(url.pathname==='/hermes'){if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Método no permitido',{status:405,headers:privateHeaders});return new Response(null,{status:302,headers:{Location:'/explorar'+url.search,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
    // El explorador público solo necesita saber si hay una sesión del equipo para mostrar el modo autenticado;
    // responde siempre 200 (sin exponer identidad) para no generar errores 401 en la consola del visitante.
    if(url.pathname==='/api/public/v1/sesion'){
      const session=request.method==='GET'?await api(new Request(new URL('/api/v1/session',url),{method:'GET',headers:request.headers})):null;
      let body:{autenticado:boolean;rol?:string;descargas?:boolean}={autenticado:false};
      if(session?.ok){try{const data=await session.json() as {user?:{role?:string;can_export?:boolean}};if(data.user)body={autenticado:true,rol:data.user.role,descargas:data.user.can_export===true};}catch{/* sin sesión */}}
      return new Response(JSON.stringify(body),{status:request.method==='GET'?200:405,headers:{...privateHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
    }
    if(url.pathname.startsWith('/api/public/v1/'))return publicSampleApi(request);
    if(url.pathname.startsWith('/api/v1/procesamiento/')||url.pathname.startsWith('/api/v1/admin/entregas'))return science?science(request):new Response(JSON.stringify({error:'Recepción de productos no configurada.'}),{status:503,headers:{...privateHeaders,'Content-Type':'application/json'}});
    if(url.pathname.startsWith('/api/v1/'))return api(request);
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Método no permitido',{status:405,headers:privateHeaders});
    if(url.pathname==='/'||url.pathname==='/explorar'||url.pathname==='/catalogo'||url.pathname==='/muestra'){
      const id=url.searchParams.get('embalse');
      const html=url.pathname==='/'?publicHomeHtml():url.pathname==='/catalogo'?publicCatalogHtml():url.pathname==='/muestra'?publicSampleHtml(id??'amani'):hermesDashboardHtml();
      const signedIn=hasSession(request);
      return new Response(request.method==='HEAD'?null:signedIn?forTeamSession(html):html,{status:url.pathname==='/muestra'&&id&&!reservoirSample(id)?404:200,headers:publicHeaders(signedIn)});
    }
    if(url.pathname==='/login')return new Response(request.method==='HEAD'?null:loginHtml(deps.configured,safeConsultationSearch(url.search,dates,ids)),{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8'}});
    // Only the exact, licensed font assets needed by the public login are public.
    // Project maps, application code and data continue through the session gate.
    if([...PUBLIC_FONT_PATHS,...PUBLIC_SAMPLE_ASSETS].includes(url.pathname)){
      const response=await assets.fetch(request);
      const headers=new Headers(response.headers);
      headers.set('Cache-Control','public, max-age=604800');
      headers.set('X-Content-Type-Options','nosniff');
      return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
    }
    if(!PRIVATE_PREFIX.test(url.pathname)&&!/\.[a-z0-9]{1,8}$/i.test(url.pathname)){const signedIn=hasSession(request);return new Response(request.method==='HEAD'?null:signedIn?forTeamSession(publicNotFoundHtml()):publicNotFoundHtml(),{status:404,headers:publicHeaders(signedIn)});}
    try {
      const user=await deps.authenticate(request);
      if(!deps.reservoirs.some(r=>allowed(user,'view',r.id))&&!(deps.science&&(await deps.science.catalog(user.reservoirs)).length))throw new ApiError(403,'Sin acceso a los embalses del proyecto.');
      // Legacy sample files belong to Amaní; new packages use /reservoirs/:id/.
      const canonical=new URL(decodeURIComponent(url.pathname).replaceAll('\\','/'),url.origin).pathname;
      if(canonical.includes('%'))throw new ApiError(400,'Ruta de recurso no válida.');
      const owner=canonical.startsWith('/j2-data/')?'amani':canonical.match(/^\/reservoirs\/([a-z0-9_-]+)\//)?.[1];
      if(owner&&(!ids.includes(owner)||!allowed(user,'view',owner)))throw new ApiError(403,'Sin acceso al embalse.');
      if(!await deps.consume(`web:${user.id}`,120,60))return new Response('Límite de solicitudes',{status:429,headers:{...privateHeaders,'Retry-After':'60'}});
      if(/\.(?:tiff?|cog)$/i.test(decodeURIComponent(url.pathname))){
        if(!owner||!allowed(user,'export',owner))throw new ApiError(403,'Su cuenta no tiene permiso de descarga.');
        if(!await deps.consume(`export:${user.id}`,5,86400))return new Response('Límite de exportaciones',{status:429,headers:privateHeaders});
        await deps.audit(user.id,'export_original',owner);
      }
      const response=await assets.fetch(request);
      const headers=new Headers(response.headers);for(const [key,value] of Object.entries(privateHeaders))headers.set(key,value);
      return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
    }catch(error){
      if(error instanceof ApiError&&error.status===403)return new Response(error.message,{status:403,headers:privateHeaders});
      if(error instanceof ApiError&&error.status===401)return new Response(null,{status:302,headers:{...privateHeaders,Location:'/login'+(url.pathname==='/plataforma'?safeConsultationSearch(url.search,dates,ids):'')}});
      return new Response('Acceso temporalmente no disponible',{status:503,headers:privateHeaders});
    }
  };
}
