import { onlyEnabled } from './reservoir-policy.ts';
import { membershipInput, uuid, type TeamAdministration } from './admin.ts';
import type { ScientificRepository } from './scientific-api.ts';
import { allowed, type Principal } from './access.ts';
import { isVariable, observationsCsv, presentObservation, validDate, type Observation } from './contract.ts';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export interface ApiDependencies {
  authenticate(request: Request): Promise<Principal>;
  login(email: string, password: string): Promise<{access_token: string; expires_in: number}>;
  consume(key: string, limit: number, seconds: number): Promise<boolean>;
  audit(userId: string, action: string, reservoir: string): Promise<void>;
  observations: Observation[];
  reservoirs: { id: string; name: string; region: string; manifest_url?:string }[];
  layers(reservoir: string): unknown;
  configured: boolean;
  administration?:TeamAdministration;
  science?:ScientificRepository;
  cookiePath?: '/' | '/api/v1';
  recover?(email:string):Promise<void>;
  resetPassword?(token:string,password:string):Promise<void>;
}
const json = (data: unknown, status = 200, extra: Record<string,string> = {}) => new Response(JSON.stringify(data), {
  status, headers: {'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff',...extra},
});
async function smallJsonBody(request:Request) {
  if(!request.body)throw new ApiError(400,'JSON inválido.');
  const reader=request.body.getReader();const chunks:Uint8Array[]=[];let size=0;
  try{while(true){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>2048){await reader.cancel();throw new ApiError(413,'Solicitud demasiado grande.');}chunks.push(next.value);}}
  finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  try{return JSON.parse(new TextDecoder().decode(bytes)) as Record<string,unknown>;}catch{throw new ApiError(400,'JSON inválido.');}
}
export function createPlatformApi(deps: ApiDependencies) {
  return async (request: Request): Promise<Response> => {
    try {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/$/,'');
      const origin = request.headers.get('origin');
      // Same-origin web; native requests have no Origin. Do not enable wildcard CORS.
      if (origin && origin !== url.origin) throw new ApiError(403,'Origen no autorizado.');
      if (path === '/api/v1/status' && request.method === 'GET') return json({schema_version:'1.0',mode:'demo',auth_configured:deps.configured,scientific_data_ready:false});
      const cookiePath=deps.cookiePath??'/api/v1';
      if (request.method === 'POST' && path === '/api/v1/logout') return json({ok:true},200,{'Set-Cookie':`sedimentos_session=; HttpOnly; Secure; SameSite=Strict; Path=${cookiePath}; Max-Age=0`});
      if (!deps.configured) throw new ApiError(503,'El acceso del equipo todavía no está configurado. La demostración no contiene resultados científicos.');
      if (request.method==='POST'&&['/api/v1/recuperacion','/api/v1/restablecer'].includes(path)) {
        if(!request.headers.get('content-type')?.startsWith('application/json'))throw new ApiError(415,'Use JSON.');
        const body=await smallJsonBody(request),ip=(request.headers.get('cf-connecting-ip')??'unknown').slice(0,64);
        if(!await deps.consume(`recovery-ip:${ip}`,5,60))throw new ApiError(429,'Demasiados intentos. Espere un minuto.');
        if(path==='/api/v1/recuperacion'){
          if(!deps.recover)throw new ApiError(503,'La recuperación por correo aún no está disponible.');
          if(typeof body?.email!=='string'||body.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))throw new ApiError(400,'Ingrese un correo electrónico válido.');
          const email=body.email.trim().toLowerCase();
          if(!await deps.consume(`recovery-email:${email}`,1,60))throw new ApiError(429,'Espere un minuto antes de solicitar otro enlace.');
          await deps.recover(email);
          return json({message:'Si la cuenta existe y el envío está habilitado para su correo, recibirá un enlace de recuperación. Revise también la carpeta de correo no deseado.'},202);
        }
        if(!deps.resetPassword)throw new ApiError(503,'La recuperación aún no está disponible.');
        if(typeof body?.token!=='string'||body.token.length>8192||!/^[a-zA-Z0-9._-]+$/.test(body.token)||typeof body.password!=='string'||body.password.length<12||body.password.length>128)throw new ApiError(400,'El enlace debe ser válido y la contraseña debe tener entre 12 y 128 caracteres.');
        await deps.resetPassword(body.token,body.password);
        return json({ok:true},200,{'Set-Cookie':`sedimentos_session=; HttpOnly; Secure; SameSite=Strict; Path=${cookiePath}; Max-Age=0`});
      }
      if (path === '/api/v1/login' && request.method === 'POST') {
        if (!request.headers.get('content-type')?.startsWith('application/json')) throw new ApiError(415,'Use JSON.');
        const body=await smallJsonBody(request);
        if (!body || typeof body.email !== 'string' || typeof body.password !== 'string' || body.password.length > 512 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) throw new ApiError(400,'Correo o contraseña inválidos.');
        // Distributed quota in PostgreSQL, not an in-memory per-worker counter.
        const ip=request.headers.get('cf-connecting-ip')??'unknown';
        if (!await deps.consume(`login-ip:${ip.slice(0,64)}`,20,60)) throw new ApiError(429,'Demasiados intentos. Espere un minuto.');
        if (!await deps.consume(`login:${body.email.toLowerCase()}`,5,60)) throw new ApiError(429,'Demasiados intentos. Espere un minuto.');
        const session = await deps.login(body.email,body.password);
        if (!/^[a-zA-Z0-9._-]+$/.test(session.access_token)) throw new ApiError(502,'Sesión no válida.');
        const maxAge=Math.min(Math.max(Math.floor(session.expires_in),1),3600);
        return json(session,200,{'Set-Cookie':`sedimentos_session=${session.access_token}; HttpOnly; Secure; SameSite=Strict; Path=${cookiePath}; Max-Age=${maxAge}`});
      }
      if(path.startsWith('/api/v1/admin/')){
        const actor=await deps.authenticate(request);
        if(!allowed(actor,'manage_users'))throw new ApiError(403,'Esta sección requiere una cuenta administradora.');
        if(!deps.administration)throw new ApiError(503,'La administración aún no está configurada.');
        if(!await deps.consume(`admin:${actor.id}`,request.method==='GET'?60:10,60))throw new ApiError(429,'Demasiados cambios. Espere un minuto.');
        const registered=onlyEnabled(deps.science?Array.from(new Map([...await deps.science.catalog(actor.reservoirs),...deps.reservoirs].map(r=>[r.id,r])).values()):deps.reservoirs);
        if(path==='/api/v1/admin/usuarios'&&request.method==='GET'){
          const page=Number(url.searchParams.get('pagina')??0);
          if(!Number.isSafeInteger(page)||page<0||page>1000)throw new ApiError(400,'Página no válida.');
          return json({...await deps.administration.list(actor,page),actor_id:actor.id,reservoirs:registered.filter(r=>actor.reservoirs.includes(r.id)).map(({id,name})=>({id,name}))});
        }
        if(!request.headers.get('content-type')?.startsWith('application/json'))throw new ApiError(415,'Use JSON.');
        const body=await smallJsonBody(request);
        if(!body||typeof body!=='object'||Array.isArray(body))throw new ApiError(400,'Use un objeto JSON.');
        if(path==='/api/v1/admin/usuarios'&&request.method==='POST'){
          if(typeof body.email!=='string'||body.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()))throw new ApiError(400,'Ingrese un correo válido.');
          return json(await deps.administration.create(actor,body.email.trim().toLowerCase(),membershipInput(body,actor,registered.map(r=>r.id),true)),201);
        }
        const match=path.match(/^\/api\/v1\/admin\/usuarios\/([^/]+)(\/(?:enlace|recuperacion))?$/),id=match?.[1];
        if(!uuid(id))throw new ApiError(404,'Operación de administración no disponible.');
        if(id===actor.id)throw new ApiError(409,'No puede modificar su propia cuenta desde este panel.');
        if(!match?.[2]&&request.method==='PATCH')return json({profile:await deps.administration.update(actor,id,membershipInput(body,actor,registered.map(r=>r.id)))});
        if(match?.[2]==='/enlace'&&request.method==='POST')return json(await deps.administration.link(actor,id));
        if(match?.[2]==='/recuperacion'&&request.method==='POST'){
          if(body.confirmar!==true)throw new ApiError(400,'Confirme la recuperación de esta cuenta.');
          if(!deps.administration.recovery)throw new ApiError(503,'La recuperación administrada no está configurada.');
          return json(await deps.administration.recovery(actor,id));
        }
        throw new ApiError(405,'Operación de administración no permitida.');
      }
      if (request.method !== 'GET') throw new ApiError(405,'Método no permitido.');
      const user = await deps.authenticate(request);
      if (!allowed(user,'view')) throw new ApiError(403,'Cuenta sin acceso.');
      if (!await deps.consume(`api:${user.id}`,60,60)) throw new ApiError(429,'Límite de consultas. Espere un minuto.');
      if (path === '/api/v1/session') return json({user:{id:user.id,email:user.email,role:user.role,can_export:allowed(user,'export'),reservoirs:user.reservoirs},mode:'demo'});
      if (path === '/api/v1/embalses') {const catalog=deps.science?Array.from(new Map([...await deps.science.catalog(user.reservoirs),...deps.reservoirs].map(r=>[r.id,r])).values()):deps.reservoirs;return json({mode:'demo',items:onlyEnabled(catalog).filter(item=>allowed(user,'view',item.id))});}
      if (!['/api/v1/series','/api/v1/capas','/api/v1/exportar'].includes(path)) throw new ApiError(404,'Recurso no encontrado.');
      const reservoir = url.searchParams.get('embalse') ?? '';
      if (!allowed(user,'view',reservoir) || !reservoir) throw new ApiError(403,'Embalse no autorizado.');
      if (!deps.reservoirs.some(item=>item.id===reservoir)&&!(deps.science&&(await deps.science.catalog(user.reservoirs)).some(r=>r.id===reservoir))) throw new ApiError(404,'Embalse no disponible.');
      if (path === '/api/v1/capas') return json({mode:'demo',items:deps.layers(reservoir)});
      const variable = url.searchParams.get('variable') ?? '';
      if (!isVariable(variable)) throw new ApiError(400,'Variable desconocida.');
      const from=url.searchParams.get('desde'), to=url.searchParams.get('hasta');
      if ((from&&!validDate(from)) || (to&&!validDate(to)) || (from&&to&&from>to)) throw new ApiError(400,'Periodo inválido.');
      const rows=deps.observations.filter(row=>row.embalse===reservoir&&row.variable===variable&&(!from||row.fecha>=from)&&(!to||row.fecha<=to));
      if (path === '/api/v1/exportar') {
        if (!allowed(user,'export',reservoir)) throw new ApiError(403,'Su cuenta no tiene permiso de descarga.');
        if (!await deps.consume(`export:${user.id}`,5,86400)) throw new ApiError(429,'Se alcanzó el límite diario de exportaciones.');
        await deps.audit(user.id,'export_csv',reservoir);
        return new Response(observationsCsv(rows),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="${reservoir}-${variable}-demo.csv"`,'Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
      }
      return json({schema_version:'1.0',mode:'demo',count:rows.length,items:rows.map(presentObservation)});
    } catch (error) {
      const status=error instanceof ApiError?error.status:503;
      return json({error:error instanceof ApiError?error.message:'Servicio temporalmente no disponible.'},status,status===429?{'Retry-After':'60'}:{});
    }
  };
}
