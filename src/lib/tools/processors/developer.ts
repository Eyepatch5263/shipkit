import { diffLines } from 'diff';
import type { ToolValues } from '../types';

export function testRegex(pattern: string, input: string, flags = '') {
  if (pattern.length > 300 || input.length > 20_000) throw new Error('Keep the pattern under 300 characters and the test text under 20,000 characters.');
  if (/\([^)]*[+*][^)]*\)[+*{]/.test(pattern) || /\([^)]*\|[^)]*\)[+*{]/.test(pattern)) throw new Error('This pattern contains a nested or ambiguous repetition that may take too long. Simplify it before testing.');
  const regex = new RegExp(pattern, flags);
  const matches = Array.from(input.matchAll(regex));
  return matches.length ? matches.map((match, i) => `${i + 1}. ${JSON.stringify(match[0])} at index ${match.index}\n   Groups: ${JSON.stringify(match.slice(1))}`).join('\n') : 'No matches found.';
}
const cronRanges = [[0,59],[0,23],[1,31],[1,12],[0,7]];
function validCronField(field: string, min: number, max: number) {
  if (!field) return false;
  return field.split(',').every((part) => {
    const [base, step] = part.split('/');
    if (step && (!/^\d+$/.test(step) || Number(step) < 1)) return false;
    if (base === '*') return true;
    const range = base?.split('-');
    if (range?.length === 2) { const a=Number(range[0]), b=Number(range[1]); return Number.isInteger(a)&&Number.isInteger(b)&&a>=min&&b<=max&&a<=b; }
    const n=Number(base); return Number.isInteger(n)&&n>=min&&n<=max;
  });
}
export function parseCron(expression: string) {
  const fields = expression.trim().split(/\s+/); if (fields.length !== 5) throw new Error('Use the standard five fields: minute hour day-of-month month day-of-week.');
  const labels=['Minute (0–59)','Hour (0–23)','Day of month (1–31)','Month (1–12)','Day of week (0–7, Sun=0 or 7)'];
  const rows=fields.map((field,i)=>{ const [min,max]=cronRanges[i]!; return `${labels[i]}: ${field} — ${validCronField(field,min,max)?'valid syntax':'invalid value or range'}`; });
  if (rows.some((row)=>row.endsWith('invalid value or range'))) throw new Error(rows.join('\n'));
  return `${rows.join('\n')}\n\nTimezone: interpreted by the scheduler that runs this expression; ShipKit does not assume a timezone or promise upcoming run times.`;
}
export function convertTimestamp(value: string, timezone: string) {
  const n=Number(value); if (!Number.isFinite(n)) throw new Error('Enter a numeric Unix timestamp.');
  const millis=Math.abs(n)<100_000_000_000?n*1000:n; const date=new Date(millis); if (Number.isNaN(date.getTime())) throw new Error('Timestamp is outside the supported date range.');
  let local: string; try { local=new Intl.DateTimeFormat('en-US',{dateStyle:'full',timeStyle:'long',timeZone:timezone||'UTC'}).format(date); } catch { throw new Error('Enter a valid IANA timezone, such as UTC or America/New_York.'); }
  return `UTC: ${date.toISOString()}\n${timezone||'UTC'}: ${local}\nUnix seconds: ${Math.floor(millis/1000)}\nUnix milliseconds: ${millis}`;
}
export function dateToUnix(value: string) { const d=new Date(value); if(Number.isNaN(d.getTime())) throw new Error('Enter a valid date and time.'); return `Unix seconds: ${Math.floor(d.getTime()/1000)}\nUnix milliseconds: ${d.getTime()}\nUTC: ${d.toISOString()}`; }
function parseColor(text: string) {
  const h=text.trim(); const short=/^#?([\da-f])([\da-f])([\da-f])$/i.exec(h); const full=/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h);
  if(short||full){const m=short||full!;return [parseInt(m[1]!.length===1?m[1]!.repeat(2):m[1]!,16),parseInt(m[2]!.length===1?m[2]!.repeat(2):m[2]!,16),parseInt(m[3]!.length===1?m[3]!.repeat(2):m[3]!,16)] as const;}
  const rgb=/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(h); if(rgb){const c=rgb.slice(1,4).map(Number); if(c.some(x=>x<0||x>255)) throw new Error('RGB channels must be from 0 to 255.'); return c as [number,number,number];}
  throw new Error('Enter a HEX value (#3157D5) or an rgb(r, g, b) value.');
}
export function convertColor(value: string) {
  const [r,g,b]=parseColor(value); const rn=r/255,gn=g/255,bn=b/255; const max=Math.max(rn,gn,bn),min=Math.min(rn,gn,bn),delta=max-min; let h=0; const l=(max+min)/2; let s=0;
  if(delta){s=delta/(1-Math.abs(2*l-1));switch(max){case rn:h=((gn-bn)/delta)%6;break;case gn:h=(bn-rn)/delta+2;break;default:h=(rn-gn)/delta+4;}h=Math.round(h*60);if(h<0)h+=360;}
  const hex='#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  return `HEX: ${hex}\nRGB: rgb(${r}, ${g}, ${b})\nRGBA: rgba(${r}, ${g}, ${b}, 1)\nHSL: hsl(${h}, ${Math.round(s*100)}%, ${Math.round(l*100)}%)\nHSLA: hsla(${h}, ${Math.round(s*100)}%, ${Math.round(l*100)}%, 1)`;
}
export function compareText(left: string,right: string) { return diffLines(left,right).map((part)=>`${part.added?'+ ':part.removed?'- ':'  '}${part.value}`).join(''); }
export function developerOperation(id: string, values: ToolValues) {
  switch(id){
    case 'regex-tester': { const flags=[values.global?'g':'',values.ignoreCase?'i':'',values.multiline?'m':''].join(''); return testRegex(String(values.pattern??''),String(values.input??''),flags); }
    case 'cron-expression-parser': return parseCron(String(values.input??''));
    case 'timestamp-converter': return convertTimestamp(String(values.input??''),String(values.timezone??'UTC'));
    case 'unix-time-converter': return dateToUnix(String(values.input??''));
    case 'color-converter': return convertColor(String(values.input??''));
    case 'text-diff-checker': return compareText(String(values.left??''),String(values.right??''));
    case 'markdown-previewer': return String(values.input??'');
    default: throw new Error('This developer utility is not registered.');
  }
}
