"use strict";
const $=id=>document.getElementById(id);
let inputs=null, report=null, readVersion=0;
const sampleA="code,name,price\n0001,Alpha,10\n0002,Beta,20\n0003,Gamma,30\n0004,Delta,40\n0004,Duplicate,41\n,Unknown,0";
const sampleB="code,name,price\n0001,Alpha,10\n0002,Beta,25\n0004,Delta,40\n0005,Epsilon,0";
function clearResult() {report=null;$("results").hidden=true;}
function error(e) {$("error").textContent=e.message;$("error").hidden=false;}
function load(a,b,delimiter) {
  clearResult(); inputs=null; $("key-panel").hidden=true; $("error").hidden=true;
  const before=CsvDiff.parse(a,delimiter),after=CsvDiff.parse(b,delimiter);
  const keys=before.headers.filter(h=>after.headers.includes(h));
  if(!keys.length)throw Error("No matching column names in the two files.");
  inputs={before,after}; const field=$("keys");
  field.replaceChildren(Object.assign(document.createElement("legend"),{textContent:"Shared columns"}));
  keys.forEach((key,i)=>{
    const label=document.createElement("label"),input=document.createElement("input");
    input.type="checkbox";input.value=key;input.checked=i===0;label.append(input,document.createTextNode(key));field.append(label);
  });$("key-panel").hidden=false;
}
$("read").onclick=async()=>{
  $("error").hidden=true;clearResult();inputs=null;$("key-panel").hidden=true;
  const version=++readVersion;
  try {
    const files=[$("before").files[0],$("after").files[0]];
    if(files.some(f=>!f))throw Error("Choose both files first.");
    if(files.some(f=>f.size>10*1024*1024))throw Error("Each file must be at most 10 MiB.");
    const encoding=$("encoding").value,delimiter=$("delimiter").value==="tab"?"\t":$("delimiter").value;
    const texts=await Promise.all(files.map(async f=>new TextDecoder(encoding,{fatal:true}).decode(await f.arrayBuffer())));
    if(version===readVersion)load(...texts,delimiter);
  }catch(e){if(version===readVersion)error(e);}
};
$("example").onclick=()=>{readVersion++;try{load(sampleA,sampleB,",");}catch(e){error(e);}};
for(const name of ["before","after","delimiter","encoding"]) $(name).onchange=()=>{
  readVersion++;inputs=null;clearResult();$("key-panel").hidden=true;$("error").hidden=true;
};
$("keys").onchange=clearResult;
$("compare").onclick=()=>{
  clearResult();$("error").hidden=true;
  try{
    if(!inputs)throw Error("Read the headers first.");
    const keys=[...$("keys").querySelectorAll("input:checked")].map(e=>e.value);
    report=CsvDiff.reconcile(inputs.before,inputs.after,keys);
    const metrics=$("metrics");metrics.replaceChildren();
    const labels={beforeRows:"Before rows",afterRows:"After rows",unchanged:"Unchanged",added:"Added",removed:"Removed",changed:"Changed",duplicateKeyGroups:"Ambiguous keys",missingBefore:"Missing keys (before)",missingAfter:"Missing keys (after)"};
    for(const [k,label] of Object.entries(labels)){
      const card=document.createElement("div");card.className="metric";
      card.append(Object.assign(document.createElement("strong"),{textContent:report.summary[k]}),Object.assign(document.createElement("span"),{textContent:label}));metrics.append(card);
    }
    const details=$("detail");details.replaceChildren();
    for(const [name,data] of [["Added",report.added],["Removed",report.removed],["Changed",report.changed],["Ambiguous key groups",report.duplicateKeys],["Missing keys (before)",report.missingKeys.before],["Missing keys (after)",report.missingKeys.after]]){
      const section=document.createElement("details");const title=document.createElement("summary");title.textContent=name+" ("+data.length+")";section.append(title);
      const pre=document.createElement("pre");pre.textContent=JSON.stringify(data.slice(0,50),null,2)+(data.length>50?"\nPreview: first 50 only. Download JSON for all rows.":"");section.append(pre);details.append(section);
    }
    $("schema").textContent="Columns added: "+(report.schema.added.join(", ")||"none")+" · Columns removed: "+(report.schema.removed.join(", ")||"none")+". Ambiguous and missing keys are not matched.";
    $("results").hidden=false;
  }catch(e){error(e);}
};
$("download").onclick=()=>{
  if(!report)return;
  const uri=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
  const link=document.createElement("a");link.href=uri;link.download="csv-diff-report.json";link.click();setTimeout(()=>URL.revokeObjectURL(uri),1000);
};
