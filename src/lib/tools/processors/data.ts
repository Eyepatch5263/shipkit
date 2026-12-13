import Papa from 'papaparse';
import YAML from 'yaml';
import Ajv from 'ajv';

export function formatJson(source: string, indent: string | number = 2) { return JSON.stringify(JSON.parse(source), null, indent === 'tab' ? '\t' : Number(indent)); }
export function validateJson(source: string) {
  try { JSON.parse(source); return 'Valid JSON — syntax is correct.'; }
  catch (error) { const message=error instanceof Error?error.message:'Invalid JSON syntax.';const pos=/position\s+(\d+)/i.exec(message)?.[1];const line=pos?source.slice(0,Number(pos)).split('\n').length:undefined;return `Invalid JSON${line?` near line ${line}`:''}: ${message}`; }
}
export function minifyJson(source: string) { return JSON.stringify(JSON.parse(source)); }
export function jsonToYaml(source: string) { return YAML.stringify(JSON.parse(source)); }
export function yamlToJson(source: string, indent: string | number = 2) { return JSON.stringify(YAML.parse(source), null, Number(indent)); }
export function csvToJson(source: string, headers = true) { const parsed=Papa.parse(source,{header:headers,skipEmptyLines:true});if(parsed.errors.length)throw new Error(parsed.errors.map(x=>`Row ${x.row??0}: ${x.message}`).join('\n'));return JSON.stringify(parsed.data,null,2); }
export function validateSchema(schemaText: string, inputText: string) { const schema=JSON.parse(schemaText);const data=JSON.parse(inputText);const validate=new Ajv({allErrors:true,strict:false}).compile(schema as never);if(validate(data))return 'Valid — the JSON document matches this schema.';return(validate.errors??[]).map(e=>`${e.instancePath||'/'} ${e.message??'is invalid'}`).join('\n'); }
