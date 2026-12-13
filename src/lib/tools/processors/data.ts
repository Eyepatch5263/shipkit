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
function jsonPosition(source: string, message: string) {
  const position = /position\s+(\d+)/i.exec(message)?.[1];
  if (!position) return '';
  const before = source.slice(0, Number(position));
  const line = before.split('\n').length;
  const column = before.length - before.lastIndexOf('\n');
  return ` (line ${line}, column ${column})`;
}

function parseJsonInput(source: string, label: string): unknown {
  try {
    return JSON.parse(source);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid JSON syntax.';
    throw new Error(`${label} is not valid JSON${jsonPosition(source, message)}: ${message}`);
  }
}

export function validateSchema(schemaText: string, inputText: string) {
  if (schemaText.length > 256_000) throw new Error('The schema is too large (maximum 256 KB).');
  if (inputText.length > 1_000_000) throw new Error('The JSON document is too large (maximum 1 MB).');
  const schema = parseJsonInput(schemaText, 'Schema');
  const data = parseJsonInput(inputText, 'Document');
  const ajv = new Ajv({ allErrors: true, strict: true });

  let validate: ReturnType<typeof ajv.compile>;
  try {
    validate = ajv.compile(schema as never);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown schema error.';
    throw new Error(`Schema is not supported or is invalid: ${message}`);
  }

  if (validate(data)) return '✓ Valid document — matches JSON Schema Draft-07.\nNo validation errors.';

  const errors = validate.errors ?? [];
  const shown = errors.slice(0, 25).map((error, index) => {
    const segments = (error.instancePath || '').split('/').slice(1).map(segment => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
    let path = '$' + segments.map(segment => /^\d+$/.test(segment) ? `[${segment}]` : `.${segment}`).join('');
    let detail = error.message ?? 'does not match the schema';
    if (error.keyword === 'required' && typeof error.params.missingProperty === 'string') {
      const missing = error.params.missingProperty;
      path += /^[$A-Z_][\w$]*$/i.test(missing) ? `.${missing}` : `[${JSON.stringify(missing)}]`;
      detail = 'is required';
    } else if (error.keyword === 'additionalProperties' && typeof error.params.additionalProperty === 'string') {
      detail = `unexpected property “${error.params.additionalProperty}”`;
    }
    return `${index + 1}. ${path} — ${detail} [${error.keyword}]`;
  });
  const omitted = errors.length > shown.length ? `\n…and ${errors.length - shown.length} more.` : '';
  return `✕ Invalid document — ${errors.length} ${errors.length === 1 ? 'issue' : 'issues'} found.\n\n${shown.join('\n')}${omitted}\n\nSchema draft: JSON Schema Draft-07 (local validation; external references are not fetched).`;
}
