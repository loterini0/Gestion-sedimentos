import { env } from 'cloudflare:workers';
import { createPlatformApi } from '../../../../lib/platform/api';
import { supabaseAccess, type PlatformConfig } from '../../../../lib/platform/supabase';
import { DEMO } from '../../../../lib/platform/demo';
export const dynamic='force-dynamic';
function handle(request:Request) {
  const config=env as unknown as PlatformConfig;
  return createPlatformApi({...supabaseAccess(config),observations:DEMO.observations,reservoirs:[DEMO.reservoir],layers:()=>({rgb:{...DEMO.image},boundary:{status:'provisional'},ndti:{status:'pending',message:'Pendiente de recibir el ráster de Óscar.'}})})(request);
}
export const GET=handle;
export const POST=handle;
