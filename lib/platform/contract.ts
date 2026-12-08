export const VARIABLES = {
  area_agua: { label: 'Área de agua', unit: 'km²', min: 0, max: Infinity },
  cobertura_valida: { label: 'Cobertura válida', unit: '%', min: 0, max: 100 },
  ndti_mediana: { label: 'NDTI mediano', unit: 'adimensional', min: -1, max: 1 },
  razon_b04_b03: { label: 'Razón B04/B03', unit: 'adimensional', min: 0, max: Infinity },
  b04_mediana: { label: 'B04 mediana', unit: 'adimensional', min: 0, max: Infinity },
} as const;
export type Variable = keyof typeof VARIABLES;
export type Quality = 'valido' | 'parcial' | 'no_valido';
export type DataType = 'observado' | 'simulado' | 'demo';
export interface Observation {
  embalse: string; fecha: string; variable: Variable; valor: number | null;
  unidad: string; tipo_dato: DataType; fuente: string; calidad: Quality;
  cobertura_pct: number; version: string;
}
export const FIELDS = ['embalse','fecha','variable','valor','unidad','tipo_dato','fuente','calidad','cobertura_pct','version'] as const;
export function isVariable(value: string): value is Variable { return Object.hasOwn(VARIABLES, value); }
export function validDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number(value.slice(0,4))>=1 &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}
/** Structural/domain checks, not scientific validation or calibration. */
export function parseObservations(input: unknown): Observation[] {
  if (!Array.isArray(input) || !input.length || input.length > 10000) throw new Error('Se requieren entre 1 y 10000 registros.');
  const seen = new Set<string>();
  return input.map((raw, index) => {
    const fail = (message: string): never => { throw new Error(`Registro ${index + 1}: ${message}`); };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('objeto inválido');
    const row = raw as Record<string, unknown>;
    if (FIELDS.some(key => !Object.hasOwn(row,key))) fail('faltan campos obligatorios');
    if (typeof row.embalse !== 'string' || !/^[a-z0-9_-]{1,64}$/.test(row.embalse)) fail('identificador de embalse inválido');
    if (!validDate(row.fecha)) fail('fecha inválida');
    if (typeof row.variable !== 'string' || !isVariable(row.variable)) fail('variable desconocida');
    const variable = row.variable as Variable;
    const def = VARIABLES[variable];
    if (row.unidad !== def.unit) fail(`unidad esperada: ${def.unit}`);
    if (!['observado','simulado','demo'].includes(String(row.tipo_dato))) fail('tipo_dato inválido');
    if (!['valido','parcial','no_valido'].includes(String(row.calidad))) fail('calidad inválida');
    if (typeof row.cobertura_pct !== 'number' || !Number.isFinite(row.cobertura_pct) || row.cobertura_pct < 0 || row.cobertura_pct > 100) fail('cobertura fuera de rango');
    if (row.valor !== null && (typeof row.valor !== 'number' || !Number.isFinite(row.valor) || row.valor < def.min || row.valor > def.max)) fail('valor fuera del dominio');
    if (row.calidad === 'valido' && row.valor === null) fail('un registro válido necesita valor');
    for (const key of ['fuente','version']) if (typeof row[key] !== 'string' || !(row[key] as string).trim() || (row[key] as string).length > 250) fail(`${key} inválido`);
    const key = [row.embalse,row.fecha,row.variable,row.version].join('|');
    if (seen.has(key)) fail('registro duplicado');
    seen.add(key);
    return Object.fromEntries(FIELDS.map(field => [field,row[field]])) as unknown as Observation;
  }).sort((a,b) => a.fecha.localeCompare(b.fecha) || a.variable.localeCompare(b.variable));
}
/** Never publish a partial/invalid numeric value as usable. Preserve gaps and provenance. */
export function presentObservation(row: Observation): Observation {
  return { ...row, valor: row.calidad === 'valido' ? row.valor : null };
}
export function observationsCsv(rows: Observation[]): string {
  const cell = (value: unknown) => {
    const raw = value == null ? '' : String(value);
    const safe = typeof value === 'string' && /^[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replaceAll('"','""')}"`;
  };
  return [FIELDS.join(','), ...rows.map(row => FIELDS.map(field => cell(presentObservation(row)[field])).join(','))].join('\r\n') + '\r\n';
}
/** RFC 4180 subset: comma delimiter, quoted fields and embedded newlines. */
export function parseObservationsCsv(text: string): Observation[] {
  const records: string[][]=[];let record:string[]=[],cell='',quoted=false,closed=false;
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
    if(c==='"'){if(cell||closed)throw Error('Comillas inválidas en CSV.');quoted=true;continue;}
    if(c===','||c==='\n'||c==='\r'){
      record.push(cell);cell='';closed=false;
      if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++;if(record.some(v=>v!==''))records.push(record);record=[];}
      continue;
    }
    if(closed)throw Error('Contenido después de comillas CSV.');
    cell+=c;
  }
  if(quoted)throw Error('Comillas sin cerrar en CSV.');
  if(cell||record.length){record.push(cell);if(record.some(v=>v!==''))records.push(record);}
  const header=records.shift();
  if(!header||header.length!==FIELDS.length||new Set(header).size!==FIELDS.length||FIELDS.some(f=>!header.includes(f)))throw Error('La cabecera debe contener los diez campos acordados.');
  return parseObservations(records.map((cells,i)=>{
    if(cells.length!==header.length)throw Error(`Fila CSV ${i+2}: cantidad de columnas inválida.`);
    const row=Object.fromEntries(header.map((key,j)=>[key,cells[j]]));
    return {...row,valor:row.valor.trim()===''?null:Number(row.valor),cobertura_pct:row.cobertura_pct.trim()===''?NaN:Number(row.cobertura_pct)};
  }));
}
