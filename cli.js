#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const {parse,reconcile} = require("./core");
const args=process.argv.slice(2);
if (args.length<4||args[2]!=="--key") {
  console.error("Usage: node cli.js before.csv after.csv --key code[,period] [--delimiter comma|semicolon|tab] [--encoding utf-8|windows-1251]");
  process.exitCode=2;
} else {
  try {
    let delimiter=",", encoding="utf-8";
    for(let i=4;i<args.length;i+=2){
      if(args[i]==="--delimiter"&&["comma","semicolon","tab"].includes(args[i+1])) delimiter={comma:",",semicolon:";",tab:"\t"}[args[i+1]];
      else if(args[i]==="--encoding"&&["utf-8","windows-1251"].includes(args[i+1])) encoding=args[i+1];
      else throw Error("Invalid option: "+args[i]);
    }
    const read=p=>new TextDecoder(encoding,{fatal:true}).decode(fs.readFileSync(p));
    const r=reconcile(parse(read(args[0]),delimiter),parse(read(args[1]),delimiter),args[3].split(","));
    console.log(JSON.stringify(r,null,2));
  } catch(e) {console.error(e.message);process.exitCode=1;}
}
