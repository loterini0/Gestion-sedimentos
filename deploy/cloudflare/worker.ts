import { createExternalHost } from '../../lib/platform/external-host';
import { supabaseAccess, type PlatformConfig } from '../../lib/platform/supabase';
import { PUBLIC_RESERVOIRS } from '../../lib/platform/reservoir-catalog';
interface ExternalEnv extends PlatformConfig {ASSETS:{fetch(request:Request):Promise<Response>}}
export default {
  fetch(request:Request,env:ExternalEnv):Promise<Response>{
    return createExternalHost({...supabaseAccess(env),observations:PUBLIC_RESERVOIRS.flatMap(r=>r.observations),reservoirs:PUBLIC_RESERVOIRS.map(({id,name,region,manifest_url})=>({id,name,region,manifest_url})),
      layers:id=>{const r=PUBLIC_RESERVOIRS.find(item=>item.id===id);return r?{rgb:{url:r.image.url,bounds:r.image.bounds,date:r.image.date,source:r.image.source},boundary:{status:'provisional'},ndti:{status:'pending'}}:null;}},env.ASSETS)(request);
  },
};
