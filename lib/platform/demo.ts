import bundle from '../../public/platform-demo/amani.json' with {type:'json'};
import { parseObservations } from './contract.ts';
export const DEMO = {...bundle, observations: parseObservations(bundle.observations)};
