import { env } from 'cloudflare:workers';
import { createPlatformApi } from '../../../../lib/platform/api';
import { scientificApi } from '../../../../lib/platform/scientific-api';
import { supabaseAccess, type PlatformConfig } from '../../../../lib/platform/supabase';
import { DEMO } from '../../../../lib/platform/demo';
export const dynamic='force-dynamic';
function handle(request:Request) {
  const config=env as unknown as PlatformConfig;
  const dependencies={...supabaseAccess(config),observations:DEMO.observations,reservoirs:[DEMO.reservoir],layers:()=>({rgb:{...DEMO.image},boundary:{status:'provisional'},ndti:{status:'pending',message:'Pendiente de recibir el ráster de Óscar.'}})};
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/v1/procesamiento/')||path==='/api/v1/admin/entregas'||path.startsWith('/api/v1/admin/entregas/')){
    if(!dependencies.science)return new Response(JSON.stringify({error:'El servicio de productos no está configurado.'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
    return scientificApi(dependencies,dependencies.science)(request);
  }
  return createPlatformApi(dependencies)(request);
}
export const GET=handle;
export const POST=handle;
