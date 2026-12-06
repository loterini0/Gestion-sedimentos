export interface ReservoirOption {id:string;name:string;region:string;manifest_url?:string}
export function chooseReservoir(catalog:ReservoirOption[],grants:string[],preferred?:string|null){
  const options=catalog.filter(r=>/^[a-z0-9_-]{1,64}$/.test(r.id)&&grants.includes(r.id));
  const selected=options.find(r=>r.id===preferred)??options[0];
  if(!selected)throw Error('No hay embalses disponibles para esta cuenta.');
  return{options,selected};
}
export function safeManifestPath(path:string|undefined){
  return path&&/^\/(?:j2-data|reservoirs)\/[a-zA-Z0-9_./-]+\.json$/.test(path)&&!path.includes('..')?path:null;
}
