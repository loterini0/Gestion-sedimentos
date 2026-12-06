import { loginHtml } from './login-page.ts';
import { PUBLIC_FONT_PATHS } from './appearance.ts';
import { allowed } from './access.ts';
import { ApiError, createPlatformApi, type ApiDependencies } from './api.ts';
import { safeConsultationSearch } from './presentation.ts';
// Cross-origin HTTPS services receive only this site's origin, never private paths.
// OSM requires the genuine site Referer; same-origin suppressed it for map tiles.
const privateHeaders={'Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
/** Requests for both pages and assets must pass the gate before ASSETS.fetch. */
export function createExternalHost(deps:ApiDependencies,assets:{fetch(request:Request):Promise<Response>}) {
  const api=createPlatformApi({...deps,cookiePath:'/'});
  const dates=Array.from(new Set(deps.observations.map(row=>row.fecha))).sort();
  return async(request:Request):Promise<Response>=>{
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/v1/'))return api(request);
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Método no permitido',{status:405,headers:privateHeaders});
    if(url.pathname==='/login')return new Response(request.method==='HEAD'?null:loginHtml(deps.configured,safeConsultationSearch(url.search,dates)),{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8'}});
    // Only the exact, licensed font assets needed by the public login are public.
    // Project maps, application code and data continue through the session gate.
    if(PUBLIC_FONT_PATHS.includes(url.pathname)){
      const response=await assets.fetch(request);
      const headers=new Headers(response.headers);
      headers.set('Cache-Control','public, max-age=604800');
      headers.set('X-Content-Type-Options','nosniff');
      return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
    }
    try {
      const user=await deps.authenticate(request);
      if(!allowed(user,'view','amani'))throw new ApiError(403,'Sin acceso al embalse.');
      if(!await deps.consume(`web:${user.id}`,120,60))return new Response('Límite de solicitudes',{status:429,headers:{...privateHeaders,'Retry-After':'60'}});
      if(/\.(?:tiff?|cog)$/i.test(decodeURIComponent(url.pathname))){
        if(!allowed(user,'export','amani'))throw new ApiError(403,'Su cuenta no tiene permiso de descarga.');
        if(!await deps.consume(`export:${user.id}`,5,86400))return new Response('Límite de exportaciones',{status:429,headers:privateHeaders});
        await deps.audit(user.id,'export_original','amani');
      }
      if(url.pathname==='/')return new Response(null,{status:302,headers:{...privateHeaders,Location:'/plataforma'}});
      const response=await assets.fetch(request);
      const headers=new Headers(response.headers);for(const [key,value] of Object.entries(privateHeaders))headers.set(key,value);
      return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
    }catch(error){
      if(error instanceof ApiError&&error.status===403)return new Response(error.message,{status:403,headers:privateHeaders});
      if(error instanceof ApiError&&error.status===401)return new Response(null,{status:302,headers:{...privateHeaders,Location:'/login'+(url.pathname==='/plataforma'?safeConsultationSearch(url.search,dates):'')}});
      return new Response('Acceso temporalmente no disponible',{status:503,headers:privateHeaders});
    }
  };
}
