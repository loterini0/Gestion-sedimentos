/** Portable API entrypoint for Android. Does not depend on the Sites login gate. */
import { createPlatformApi } from '../../lib/platform/api.ts';
import { supabaseAccess, type PlatformConfig } from '../../lib/platform/supabase.ts';
import { DEMO } from '../../lib/platform/demo.ts';
export default {
  fetch(request:Request,env:PlatformConfig):Promise<Response> {
    return createPlatformApi({
      ...supabaseAccess(env),observations:DEMO.observations,reservoirs:[DEMO.reservoir],
      layers:()=>({rgb:{status:'local_demo',fecha:DEMO.image.fecha},boundary:{status:'local_demo',quality:'provisional'},ndti:{status:'pending'}}),
    })(request);
  },
};
