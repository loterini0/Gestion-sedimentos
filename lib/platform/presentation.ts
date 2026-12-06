import { isVariable, type Observation, type Variable } from './contract.ts';

export const VARIABLE_HELP:Record<Variable,{meaning:string;limit:string}>={
  area_agua:{meaning:'Superficie identificada como espejo de agua en el procesamiento.',limit:'No representa volumen de agua ni volumen de sedimentos.'},
  cobertura_valida:{meaning:'Porcentaje del área del embalse que cuenta con observaciones utilizables.',limit:'Se calcula dentro del polígono del embalse. No equivale a la nubosidad de toda una escena.'},
  ndti_mediana:{meaning:'Mediana del índice (B04 − B03) / (B04 + B03) sobre el agua.',limit:'Indicador relativo de turbidez sin calibrar. No expresa mg/L, NTU ni cantidad de sedimentos.'},
  razon_b04_b03:{meaning:'Relación entre la reflectancia de la banda roja B04 y la verde B03.',limit:'Indicador relativo sin calibrar. No permite asignar por sí solo una concentración o un nivel de contaminación.'},
  b04_mediana:{meaning:'Mediana de la reflectancia en la banda roja B04 sobre el agua.',limit:'Es una reflectancia adimensional; no es una medición directa de sedimentos.'},
};
export function monthAvailability(rows:Observation[],date:string){
  const items=rows.filter(r=>r.fecha===date),valid=items.filter(r=>r.calidad==='valido'&&r.valor!==null).length;
  return {count:items.length,valid,quality:valid===items.length&&valid>0?'valido':items.some(r=>r.calidad==='parcial')||valid>0?'parcial':'no_valido'};
}
export function readConsultation(search:string,dates:string[]){
  const q=new URLSearchParams(search),tab=q.get('vista'),variable=q.get('variable'),date=q.get('mes');
  return {tab:tab==='series'||tab==='data'?tab:'map',variable:variable&&isVariable(variable)?variable:'ndti_mediana' as Variable,date:date&&dates.includes(date)?date:dates.at(-1)??''};
}
export function consultationSearch(tab:string,variable:Variable,date:string,reservoir?:string){
  const query=new URLSearchParams({vista:['map','series','data'].includes(tab)?tab:'map',variable,mes:date});
  if(reservoir&&/^[a-z0-9_-]{1,64}$/.test(reservoir))query.set('embalse',reservoir);
  return '?'+query.toString();
}
export function safeConsultationSearch(search:string,dates:string[],reservoirs?:string[]){
  const q=new URLSearchParams(search);
  if(!['vista','variable','mes','embalse'].some(k=>q.has(k)))return '';
  const view=readConsultation(search,dates);
  const id=q.get('embalse');
  return consultationSearch(view.tab,view.variable,view.date,id&&reservoirs?.includes(id)?id:undefined);
}
