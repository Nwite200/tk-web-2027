import puppeteer from "puppeteer-core";
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
p.on("pageerror",e=>console.log("PAGEERR",e.message));
await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
await p.setViewport({width:1280,height:950});
await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});
await new Promise(r=>setTimeout(r,5400));
let bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Chat now")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,600));
const input=await p.$('textarea[aria-label="Message TK AI Concierge"]');
await input.type("I need to speak to a human about an enterprise procurement process");
await p.keyboard.press("Enter"); await new Promise(r=>setTimeout(r,1400));
bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Request a human handover")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,500));
await p.screenshot({path:"screenshots/concierge-handover-form.png"});
const name=await p.$('input[autocomplete="name"]'); if(name){await name.click();await name.type("Enterprise Visitor");}
const email=await p.$('input[autocomplete="email"]'); if(email){await email.click();await email.type("enterprise@example.com");}
// first email might be absent; select by type email visible
if(!email){const emails=await p.$$('input[type="email"]'); if(emails[0]){await emails[0].click();await emails[0].type("enterprise@example.com");}}
const checks=await p.$$('input[type="checkbox"]'); if(checks.length) await checks[checks.length-1].click();
bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Request handover")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,1200));
const text=await p.evaluate(()=>document.body.innerText);
console.log("Handover recorded in chat:", text.includes("I have recorded a handover"));
const data=await p.evaluate(()=>{const db=JSON.parse(localStorage.getItem("tk.db.v3"));return {handovers:db.handovers.filter(h=>h.email==="enterprise@example.com").length,conversations:db.conversations[0]?.status,messages:db.conversations[0]?.messages.length};});
console.log(data);
await p.screenshot({path:"screenshots/concierge-handover-success.png"});
// new conversation
bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Start a new conversation")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,500));
const count=await p.evaluate(()=>{const db=JSON.parse(localStorage.getItem("tk.db.v3"));return db.conversations.length;});
console.log("conversation count after new:",count);
await b.close();
