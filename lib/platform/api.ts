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
  reservoirs: { id: string; name: string; region: string }[];
  layers(reservoir: string): unknown;
  configured: boolean;
  cookiePath?: '/' | '/api/v1';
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
      if (request.method !== 'GET') throw new ApiError(405,'Método no permitido.');
      const user = await deps.authenticate(request);
      if (!allowed(user,'view')) throw new ApiError(403,'Cuenta sin acceso.');
      if (!await deps.consume(`api:${user.id}`,60,60)) throw new ApiError(429,'Límite de consultas. Espere un minuto.');
      if (path === '/api/v1/session') return json({user:{email:user.email,role:user.role,can_export:allowed(user,'export'),reservoirs:user.reservoirs},mode:'demo'});
      if (path === '/api/v1/embalses') return json({mode:'demo',items:deps.reservoirs.filter(item => allowed(user,'view',item.id))});
      if (!['/api/v1/series','/api/v1/capas','/api/v1/exportar'].includes(path)) throw new ApiError(404,'Recurso no encontrado.');
      const reservoir = url.searchParams.get('embalse') ?? '';
      if (!allowed(user,'view',reservoir) || !reservoir) throw new ApiError(403,'Embalse no autorizado.');
      if (!deps.reservoirs.some(item=>item.id===reservoir)) throw new ApiError(404,'Embalse no disponible.');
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
