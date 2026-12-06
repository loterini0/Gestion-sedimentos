import { allowed } from './access.ts';
import { ApiError, createPlatformApi, type ApiDependencies } from './api.ts';
// Cross-origin HTTPS services receive only this site's origin, never private paths.
// OSM requires the genuine site Referer; same-origin suppressed it for map tiles.
const privateHeaders={'Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
const loginHtml=(configured:boolean)=>`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acceso · Gestión de sedimentos</title><style>*{box-sizing:border-box}body{margin:0;background:#f3f7f9;color:#173d49;font:16px Arial,sans-serif;min-height:100vh;display:grid;place-items:center;padding:24px}main{background:white;border:1px solid #dce6ea;border-radius:12px;padding:36px;width:min(100%,460px)}small{color:#007f88;font-size:13px;letter-spacing:1px}h1{font-size:28px;line-height:1.2}p{color:#59727c;line-height:1.6}label{display:block;margin:22px 0 8px}input,button{width:100%;padding:13px;font:inherit;border-radius:6px;border:1px solid #b9cdd4}button{background:#007f88;color:white;border:0;margin-top:26px;cursor:pointer}button:disabled{opacity:.5;cursor:not-allowed}#error{color:#883d3a}footer{font-size:13px;color:#59727c;margin-top:28px}</style></head><body><main><small>PLATAFORMA DE INVESTIGACIÓN</small><h1>Gestión de sedimentos en embalses</h1><p>Ingrese con una cuenta autorizada del proyecto.</p>${configured?'':'<p>El acceso del equipo está en preparación. Contacte a la administración del proyecto.</p>'}<form id="login"><label for="email">Correo</label><input id="email" type="email" autocomplete="username" required><label for="password">Contraseña</label><input id="password" type="password" autocomplete="current-password" required><button ${configured?'':'disabled'}>Iniciar sesión</button><p id="error" role="alert"></p></form><footer>Universidad Nacional de Colombia · Sede Manizales</footer></main><script>document.getElementById('login').addEventListener('submit',async e=>{e.preventDefault();const button=e.target.querySelector('button'),error=document.getElementById('error');button.disabled=true;error.textContent='';try{const response=await fetch('/api/v1/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:document.getElementById('email').value,password:document.getElementById('password').value})});const data=await response.json();if(!response.ok)throw Error(data.error||'No se pudo iniciar sesión.');document.getElementById('password').value='';location.replace('/plataforma');}catch(e){error.textContent=e.message;button.disabled=false;}});</script></body></html>`;
/** Requests for both pages and assets must pass the gate before ASSETS.fetch. */
export function createExternalHost(deps:ApiDependencies,assets:{fetch(request:Request):Promise<Response>}) {
  const api=createPlatformApi({...deps,cookiePath:'/'});
  return async(request:Request):Promise<Response>=>{
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/v1/'))return api(request);
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Método no permitido',{status:405,headers:privateHeaders});
    if(url.pathname==='/login')return new Response(request.method==='HEAD'?null:loginHtml(deps.configured),{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8'}});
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
      if(error instanceof ApiError&&error.status===401)return new Response(null,{status:302,headers:{...privateHeaders,Location:'/login'}});
      return new Response('Acceso temporalmente no disponible',{status:503,headers:privateHeaders});
    }
  };
}
