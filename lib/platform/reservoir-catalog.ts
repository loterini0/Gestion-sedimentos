import { DEMO } from './demo.ts';
import type { Observation } from './contract.ts';
import outline from './public-outline.json' with {type:'json'};

export interface ReservoirSample {
  id:string; name:string; region:string; center:[number,number];
  manifest_url:string;
  image:{url:string;sourceFile:string;bounds:number[];date:string;source:string};
  boundary:{url:string;sourceFile:string};
  outline:{viewBox:string;path:string};
  observations:Observation[];
}
/** Only explicitly published samples belong here. Add a complete package per reservoir. */
export const PUBLIC_RESERVOIRS:ReservoirSample[]=[{
  id:DEMO.reservoir.id,name:DEMO.reservoir.name,region:DEMO.reservoir.region,
  center:[5.49,-74.912],
  manifest_url:'/j2-data/manifest.json',
  image:{url:'/muestra/amani-rgb.jpg',sourceFile:'public/j2-data/amani_web.jpg',bounds:DEMO.image.bounds,date:DEMO.image.fecha,source:DEMO.image.source},
  boundary:{url:'/muestra/amani-contorno.geojson',sourceFile:'public/j2-data/amani_boundary.geojson'},
  outline,observations:DEMO.observations,
}];
export const reservoirSample=(id:string,catalog:ReservoirSample[]=PUBLIC_RESERVOIRS)=>catalog.find(r=>r.id===id)??null;
export function publicCatalog(){return PUBLIC_RESERVOIRS.map(({id,name,region,center})=>({id,name,region,center,href:'/explorar?embalse='+encodeURIComponent(id),status:'Demostración'}));}
