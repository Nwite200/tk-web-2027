import puppeteer from "puppeteer-core";
import fs from "node:fs";
const axeSource=fs.readFileSync("node_modules/axe-core/axe.min.js","utf8");
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));await p.setViewport({width:1440,height:1000});
await p.goto("http://localhost:5173/admin/login",{waitUntil:"networkidle0"});const bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Fill demo"))await btn.click();}await p.click('button[type="submit"]');await new Promise(r=>setTimeout(r,1400));
for(const tab of ["overview","conversations","handovers","knowledge","configuration","analytics"]){
 await p.goto(`http://localhost:5173/admin/concierge?tab=${tab}`,{waitUntil:"networkidle0"});await new Promise(r=>setTimeout(r,400));await p.evaluate(axeSource);
 const res=await p.evaluate(async()=>await window.axe.run(document,{runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}));
 console.log(tab,res.violations.length);for(const v of res.violations)console.log(" -",v.id,v.nodes[0]?.target?.join(" "));
}
await b.close();
