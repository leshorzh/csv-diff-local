"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {parse,reconcile}=require("../core");
const fs=require("node:fs");
const path=require("node:path");
test("synthetic example accounts for every row",()=>{
  const read=n=>parse(fs.readFileSync(path.join(__dirname,"../examples",n),"utf8"));
  const r=reconcile(read("before.csv"),read("after.csv"),["code"]);
  assert.deepEqual(r.summary,{beforeRows:6,afterRows:4,unchanged:1,added:1,removed:1,changed:1,duplicateKeyGroups:1,duplicateBeforeRows:2,duplicateAfterRows:1,missingBefore:1,missingAfter:0});
  assert.equal(r.changed[0].key[0],"0002");assert.equal(r.changed[0].fields[0].after,"25");
  assert.equal(r.summary.beforeRows,r.unchanged+r.changed.length+r.removed.length+r.summary.duplicateBeforeRows+r.summary.missingBefore);
  assert.equal(r.summary.afterRows,r.unchanged+r.changed.length+r.added.length+r.summary.duplicateAfterRows+r.summary.missingAfter);
});
test("quoted delimiter, escaped quote, multiline and CRLF",()=>assert.deepEqual(parse('id,name\r\n01,"A, ""B""\nC"\r\n').rows[0].values,{id:"01",name:'A, "B"\nC'}));
test("preserves BOM, zero, empty and whitespace",()=>assert.deepEqual(parse("\uFEFFid,val\n0001,0\n0002,\n0003,  ").rows.map(r=>r.values.val),["0","","  "]));
test("does not collapse leading zeroes",()=>{const r=reconcile(parse("id\n01"),parse("id\n1"),["id"]);assert.equal(r.added.length,1);assert.equal(r.removed.length,1);});
test("empty, zero and literal NULL are different",()=>{const r=reconcile(parse("id,v\na,\nb,NULL"),parse("id,v\na,0\nb,"),["id"]);assert.equal(r.changed.length,2)});
test("duplicates on either side prevent matching",()=>{const r=reconcile(parse("id,v\n1,a"),parse("id,v\n1,b\n1,c"),["id"]);assert.equal(r.duplicateKeys.length,1);assert.equal(r.changed.length,0)});
test("composite keys avoid collisions",()=>{const r=reconcile(parse('a,b,v\n"x,y",z,1\nx,"y,z",2'),parse('a,b,v\nx,"y,z",2\n"x,y",z,1'),["a","b"]);assert.equal(r.unchanged,2)});
test("schema changes reported separately",()=>{const r=reconcile(parse("id,z\n1,a"),parse("id,new\n1,b"),["id"]);assert.deepEqual(r.schema,{added:["new"],removed:["z"],compared:[]});assert.equal(r.unchanged,1)});
test("missing and partial composite key",()=>{const r=reconcile(parse("a,b\n1,"),parse("a,b\n1,0"),["a","b"]);assert.equal(r.summary.missingBefore,1);assert.equal(r.added.length,1)});
test("semicolon and tabs",()=>{assert.equal(parse("id;val\n01;0",";").rows[0].values.id,"01");assert.equal(parse("id\tval\n01\t0","\t").rows[0].values.val,"0")});
test("rejects malformed, duplicate and blank headers",()=>{for(const t of ['id,v\n1,"abc','id,v\n1','id,id\n1,2',',x\na,b','id,v\n1,"a"x','id,v\n1,x"y'])assert.throws(()=>parse(t))});
test("rejects missing or repeated key columns",()=>{const a=parse("id\n1");assert.throws(()=>reconcile(a,a,[]));assert.throws(()=>reconcile(a,a,["foo"]));assert.throws(()=>reconcile(a,a,["id","id"]))});
test("handles object-like column names as data",()=>{const r=reconcile(parse("__proto__,v\n1,a"),parse("__proto__,v\n1,b"),["__proto__"]);assert.equal(r.changed.length,1)});
test("header-only file and blank lines",()=>{const r=reconcile(parse("id\n\n"),parse("id\n01\n"),["id"]);assert.equal(r.summary.beforeRows,0);assert.equal(r.added.length,1)});
test("row accounting across 100 deterministic mixed cases",()=>{
  for(let seed=0;seed<100;seed++){
    let make=(n,offset)=>"id,v\n"+Array.from({length:n},(_,i)=>(((seed+i*3+offset)%9===0)?"":String((i*i+seed+offset)%11).padStart(3,"0"))+","+((i+offset)%5)).join("\n");
    const r=reconcile(parse(make(seed%17,0)),parse(make(seed%19,2)),["id"]);
    const s=r.summary;
    assert.equal(s.beforeRows,s.unchanged+s.changed+s.removed+s.duplicateBeforeRows+s.missingBefore);
    assert.equal(s.afterRows,s.unchanged+s.changed+s.added+s.duplicateAfterRows+s.missingAfter);
  }
});
