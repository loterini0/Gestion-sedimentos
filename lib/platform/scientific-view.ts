import type {Observation} from './contract.ts';
import type {DeliverySummary,DeliveryFile} from './delivery-contract.ts';
export interface ScientificView extends DeliverySummary {
 reservoir:{id:string;name:string;region:string};observations:Observation[];boundary:Record<string,unknown>|null;
 products:{key:string;producto:string;calidad:string;bounds:number[];url:string|null}[];
 originals:Pick<DeliveryFile,'key'|'nombre'|'bytes'|'calidad'>[];source:string;
 inventory:{fuente:string;numero_escenas:number;escenas:{id:string;fecha?:string}[]};
 report:{preparador:string;advertencias:string[]};gaps:string[];
}
export function plotDomain(values:number[]){
 const min=Math.min(...values),max=Math.max(...values),pad=Math.max(Math.abs(min)*.05,.01);
 return min===max?{min:min-pad,max:max+pad}:{min,max};
}
/** Calendar gaps remain null; never infer a measurement for an absent delivery. */
export function monthlyPoints(rows:Observation[]){
 if(!rows.length)return[];
 const sorted=[...rows].sort((a,b)=>a.fecha.localeCompare(b.fecha)),byDate=new Map(sorted.map(r=>[r.fecha,r]));
 const index=(date:string)=>Number(date.slice(0,4))*12+Number(date.slice(5,7))-1;
 const start=index(sorted[0].fecha),end=index(sorted.at(-1)!.fecha),result:{date:string;row:Observation|null}[]=[];
 for(let month=start;month<=end&&result.length<240;month++){const date=String(Math.floor(month/12)).padStart(4,'0')+'-'+String(month%12+1).padStart(2,'0')+'-01';result.push({date,row:byDate.get(date)??null});}
 return result;
}
