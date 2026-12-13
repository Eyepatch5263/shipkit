import type { ToolField, ToolId } from './types';
const area=(name:string,label:string,placeholder:string,rows=8,helper?:string):ToolField=>({name,label,kind:'textarea',placeholder,rows,helper});
const field=(name:string,label:string,placeholder:string,kind:ToolField['kind']='text',helper?:string):ToolField=>({name,label,kind,placeholder,helper});
const select=(name:string,label:string,options:string[],defaultValue=options[0]):ToolField=>({name,label,kind:'select',options:options.map(x=>({label:x,value:x})),defaultValue});
const check=(name:string,label:string,value=false):ToolField=>({name,label,kind:'checkbox',defaultValue:String(value)});
const input=area('input','Input','Paste or type here…');
export function fieldsForTool(id:ToolId):readonly ToolField[]{
 switch(id){
  case 'json-formatter':return [area('input','JSON input','{\n  "ship": "it"\n}'),select('indent','Indentation',['2 spaces','4 spaces','Tab'],'2 spaces')];
  case 'json-validator':case 'json-minifier':return [area('input','JSON input','{ "ship": "it" }')];
  case 'json-to-yaml':return [area('input','JSON input','{\n  "app": "shipkit",\n  "ready": true\n}')];
  case 'yaml-to-json':return [area('input','YAML input','app: shipkit\nready: true'),select('indent','Indentation',['2 spaces','4 spaces'])];
  case 'csv-to-json':return [area('input','CSV input','name,role\nAda,Engineer\nGrace,Compiler designer'),check('headers','First row contains headers',true)];
  case 'base64-encoder-decoder':return [area('input','Text or Base64','ShipKit — build and ship'),select('action','Action',['encode','decode'])];
  case 'url-encoder-decoder':return [area('input','URL component','ship it / safely? a=b&c=d'),select('action','Action',['encode','decode'])];
  case 'jwt-decoder':return [area('input','JWT token','Paste a JWT (header.payload.signature)…',6,'The signature is never verified. Avoid pasting secrets.')];
  case 'hash-generator':return [area('input','Text to hash','ShipKit'),select('algorithm','Algorithm',['SHA-256','SHA-384','SHA-512','SHA-1 (legacy)'],'SHA-256')];
  case 'uuid-generator':return [field('count','Number of UUIDs','5','number')];
  case 'html-entity-encoder-decoder':return [area('input','Text or HTML entities','<div>Ship & kit</div>'),select('action','Action',['encode','decode'])];
  case 'regex-tester':return [field('pattern','Regular expression','(ship|sail)+'),area('input','Test text','Ship it, sail away.'),check('global','Global',true),check('ignoreCase','Ignore case',true),check('multiline','Multiline')];
  case 'cron-expression-parser':return [field('input','Five-field cron expression','*/15 9-17 * * 1-5')];
  case 'timestamp-converter':return [field('input','Unix timestamp (seconds or milliseconds)','1700000000'),field('timezone','IANA time zone','UTC')];
  case 'unix-time-converter':return [field('input','Date and time','2026-12-13T12:00','date')];
  case 'color-converter':return [field('input','Color value','#3157D5'),field('picker','Color picker','#3157d5','color')];
  case 'text-diff-checker':return [area('left','Original text','The quick brown fox\njumps over the dog.'),area('right','Changed text','The quick blue fox\njumps over a dog.')];
  case 'markdown-previewer':return [area('input','Markdown source','# ShipKit\n\nBuild and ship with **useful tools**.',12)];
  case 'website-inspector':case 'http-header-checker':case 'open-graph-preview':return [field('url','Public URL','https://example.com','text','Only public HTTP(S) on standard ports. Private addresses are blocked.')];
  case 'redirect-checker':return [field('url','Public URL','https://example.com','text','At most 8 redirects; private targets are blocked.')];
  case 'ssl-certificate-checker':return [field('host','Public hostname','example.com','text','Public DNS names only; TLS port 443.')];
  case 'dns-lookup':return [field('host','Hostname','example.com'),select('type','Record type',['A','AAAA','CNAME','MX','TXT','NS','CAA','SOA'])];
  case 'robots-txt-generator':return [field('agent','User-agent','*'),area('rules','Rules (one per line)','Disallow: /admin/\nAllow: /admin/help',5),field('sitemap','Sitemap URL (optional)','https://example.com/sitemap.xml')];
  case 'http-request-builder':return [select('method','Method',['GET','POST','PUT','PATCH','DELETE']),field('url','Request URL','https://api.example.com/v1/items'),area('headers','Headers (JSON object)','{\n  "Accept": "application/json"\n}',4),area('query','Query parameters (JSON object)','{}',3),area('body','JSON body','{\n  "name": "ShipKit"\n}',5)];
  case 'curl-converter':return [area('input','cURL command',"curl 'https://api.example.com/items' -H 'Accept: application/json'",8)];
  case 'webhook-tester':return [];
  case 'json-schema-validator':return [area('schema','JSON Schema (Draft-07)','{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  "type": "object",\n  "required": ["name"],\n  "properties": { "name": { "type": "string" } },\n  "additionalProperties": false\n}',9,'Draft-07 is validated locally. External $ref URLs are not fetched.'),area('input','JSON document','{\n  "name": "ShipKit"\n}',6,'Paste any valid JSON value to check against the schema.')];
  case 'dockerfile-generator':return [{name:'preset',label:'Application preset',kind:'select',options:[{label:'Node.js production (npm)',value:'node'},{label:'Python production',value:'python'},{label:'Static site (Nginx)',value:'static'}],defaultValue:'node'}];
  case 'docker-compose-generator':return [field('services','Services (comma-separated)','app, postgres','text','Supported: app, postgres, redis, nginx. An app plus Postgres uses a required password variable, not a generated secret.'),field('port','Application host port','3000','number','Maps this host port to the app container port 3000.')];
  case 'gitignore-generator':return [area('stack','Languages and frameworks (one per line)','node\nnext\nmacos',6,'Supported: node, next, typescript, vite, react, python, django, java, dotnet, go, rust, php, macos, windows, vscode, jetbrains, docker. Common aliases include node.js, next.js, ts, c# and golang.')];
  case 'env-formatter':return [area('input','Environment variables','APP_NAME=ShipKit\nNODE_ENV=production',8,'Supports KEY=value, optional export prefixes, quoted values and full-line or trailing comments. Duplicate keys and unclosed quotes are reported. Values stay in this browser.'),select('format','Output format',['env','export','json','yaml'])];
  case 'nginx-config-generator':return [select('mode','Configuration type',['proxy','static']),field('domain','Server name','example.com','text','Use a hostname, localhost or *.example.com; Nginx directives and spaces are rejected.'),field('upstream','Upstream address','app:3000','text','Reverse-proxy mode accepts a hostname or IPv4 address and a port from 1 to 65535.')];
  default:return [input];
 }
}
export function defaultsFor(fields:readonly ToolField[]):Record<string,string|boolean>{return Object.fromEntries(fields.map((f)=>[f.name,f.kind==='checkbox'?f.defaultValue==='true':f.defaultValue??'']));}
