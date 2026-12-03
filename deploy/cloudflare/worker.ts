import { createExternalHost } from '../../lib/platform/external-host';
import { supabaseAccess, type PlatformConfig } from '../../lib/platform/supabase';
import { DEMO } from '../../lib/platform/demo';
interface ExternalEnv extends PlatformConfig {ASSETS:{fetch(request:Request):Promise<Response>}}
export default {
  fetch(request:Request,env:ExternalEnv):Promise<Response>{
    return createExternalHost({...supabaseAccess(env),observations:DEMO.observations,reservoirs:[DEMO.reservoir],
      layers:()=>({rgb:{...DEMO.image},boundary:{status:'provisional'},ndti:{status:'pending'}})},env.ASSETS)(request);
  },
};
