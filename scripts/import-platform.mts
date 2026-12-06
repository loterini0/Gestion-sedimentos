import { readFile, writeFile } from 'node:fs/promises';
import { parseObservations, parseObservationsCsv } from '../lib/platform/contract.ts';
const [input,output]=process.argv.slice(2);
if(!input||!output){console.error('Uso: node --experimental-strip-types scripts/import-platform.mts entrada.csv salida.json');process.exit(1);}
try {
  const source=await readFile(input,'utf8');
  if(Buffer.byteLength(source)>5_000_000)throw Error('Archivo mayor a 5 MB.');
  const rows=input.toLowerCase().endsWith('.csv')?parseObservationsCsv(source):parseObservations(JSON.parse(source));
  // Exclusive create: never overwrite a validated version or publish automatically.
  await writeFile(output,JSON.stringify({schema_version:'1.0',scientific_validation:'pending',observations:rows},null,2)+'\n',{flag:'wx'});
  console.log(`${rows.length} registros con estructura válida. Salida: ${output}. Revisión científica pendiente.`);
}catch(error){console.error(error instanceof Error?error.message:'Error de importación');process.exitCode=1;}
