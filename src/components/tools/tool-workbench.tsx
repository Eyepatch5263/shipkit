'use client';
import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { Copy, Download, RotateCcw, Play } from 'lucide-react';
import type { ToolDefinition, ToolField, ToolValues } from '@/lib/tools/types';
import { fieldsForTool, defaultsFor } from '@/lib/tools/forms';
import { executeTool } from '@/lib/tools/execute';

function Field({spec,value,onChange}:{spec:ToolField;value:string|boolean;onChange:(v:string|boolean)=>void}){
 if(spec.kind==='checkbox')return <label className="field-check"><input type="checkbox" checked={Boolean(value)} onChange={(e)=>onChange(e.target.checked)}/><span>{spec.label}</span></label>;
 if(spec.kind==='select')return <label className="field-wrap"><span className="field-label">{spec.label}</span><select className="field-control" value={String(value)} onChange={(e)=>onChange(e.target.value)}>{spec.options?.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
 if(spec.kind==='textarea')return <label className="field-wrap"><span className="field-label">{spec.label}</span><textarea className="editor" rows={spec.rows??6} value={String(value)} placeholder={spec.placeholder} onChange={(e)=>onChange(e.target.value)}/>{spec.helper&&<small className="notice">{spec.helper}</small>}</label>;
 return <label className="field-wrap"><span className="field-label">{spec.label}</span><input className="field-control" type={spec.kind==='date'?'datetime-local':spec.kind} value={String(value)} placeholder={spec.placeholder} onChange={(e)=>onChange(e.target.value)}/>{spec.helper&&<small className="notice">{spec.helper}</small>}</label>;
}
export function ToolWorkbench({tool}:{tool:ToolDefinition}){
 const fields=useMemo(()=>fieldsForTool(tool.id),[tool.id]);
 const [values,setValues]=useState<ToolValues>(()=>defaultsFor(fields));const [result,setResult]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [notice,setNotice]=useState('');
 const update=(name:string,value:string|boolean)=>setValues(v=>({...v,[name]:value}));
 async function run(){setBusy(true);setError('');setNotice('');try{const output=await executeTool(tool.id,values);setResult(output);setNotice(tool.processingMode==='browser'?'Processed locally in your browser.':'Result returned by the tool.');}catch(e){setError(e instanceof Error?e.message:'Something went wrong. Check the input and try again.');}finally{setBusy(false);}}
 async function copy(){if(!result)return;await navigator.clipboard.writeText(result);setNotice('Copied to clipboard.');}
 function download(){if(!result)return;const blob=new Blob([result],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`shipkit-${tool.slug}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
 function reset(){setValues(defaultsFor(fields));setResult('');setError('');setNotice('');}
 return <><div className="workspace"><section className="panel" aria-label={`${tool.name} input`}><div className="panel-label"><span>Input</span><button className="text-button" type="button" onClick={reset}><RotateCcw size={14}/> Reset</button></div><div className="field-stack">{fields.map(f=><Field key={f.name} spec={f} value={values[f.name]??''} onChange={v=>update(f.name,v)}/>)}</div><div className="tool-actions"><button className="button" type="button" onClick={run} disabled={busy}><Play size={15}/>{busy?'Working…':'Run tool'}</button><button className="button-outline" type="button" onClick={reset}>Clear</button></div>{error&&<div className="error" role="alert">{error}</div>}<p className="notice">{tool.privacyNote}</p></section><section className="panel" aria-label={`${tool.name} output`}><div className="panel-label"><span>Output</span><div className="inline-actions"><button className="icon-button" title="Copy output" aria-label="Copy output" onClick={copy} disabled={!result}><Copy size={15}/></button><button className="icon-button" title="Download output" aria-label="Download output" onClick={download} disabled={!result}><Download size={15}/></button></div></div><div className="output-box" aria-live="polite">{result?(tool.id==='markdown-previewer'?<div className="markdown-preview"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{result}</ReactMarkdown></div>:result):<span className="empty-output">Your result will appear here.</span>}</div>{notice&&<p className="notice" role="status">{notice}</p>}</section></div></>;
}
