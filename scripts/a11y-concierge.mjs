import puppeteer from "puppeteer-core";
import fs from "node:fs";
const axeSource=fs.readFileSync("node_modules/axe-core/axe.min.js","utf8");
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
await p.setViewport({width:1440,height:1000});
await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});
await new Promise(r=>setTimeout(r,5600));
let bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Chat now")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,600));
await p.evaluate(axeSource);
const res=await p.evaluate(async()=>await window.axe.run(document,{runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}));
console.log("Widget open violations:",res.violations.length);
for(const v of res.violations) console.log(`- [${v.impact}] ${v.id}: ${v.nodes.length}`,v.nodes[0]?.target?.join(" "),v.nodes[0]?.failureSummary?.split("\n")[1]);
// mobile
await p.setViewport({width:390,height:844,isMobile:true,deviceScaleFactor:2});
await p.goto("http://localhost:5173/start-project",{waitUntil:"networkidle0"});
await new Promise(r=>setTimeout(r,400));
const launch=await p.$('button[aria-label="Open TK AI Concierge"]');
if(launch) await launch.click();
await new Promise(r=>setTimeout(r,500));
await p.screenshot({path:"screenshots/concierge-mobile-open.png"});
await p.evaluate(axeSource);
const res2=await p.evaluate(async()=>await window.axe.run(document,{runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}));
console.log("Mobile widget violations:",res2.violations.length);
for(const v of res2.violations) console.log(`- [${v.impact}] ${v.id}: ${v.nodes.length}`,v.nodes[0]?.target?.join(" "));
await b.close();
