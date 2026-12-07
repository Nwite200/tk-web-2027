import puppeteer from "puppeteer-core";
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
await p.evaluateOnNewDocument(()=>{
  localStorage.setItem("tk.consent.v1","granted");
  sessionStorage.setItem("tk.concierge.dismissed.v1","1");
  sessionStorage.setItem("tk.concierge.greeted.v1","1");
});
await p.setViewport({width:1440,height:1000});
await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});
await new Promise(r=>setTimeout(r,600));
// open chat
let bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Ask TK AI")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,700));
const input=await p.$('textarea[aria-label="Message TK AI Concierge"]');
await input.type("I manage stock across two shops and a warehouse using spreadsheets. We oversell and spend hours reconciling every day.");
await p.keyboard.press("Enter");
await new Promise(r=>setTimeout(r,1700));
await p.screenshot({path:"screenshots/final-concierge-chat.png"});
// showcase
await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});
await p.evaluate(()=>document.documentElement.style.scrollBehavior="auto");
const y=await p.evaluate(()=>{const el=[...document.querySelectorAll('h2')].find(e=>e.textContent.includes('AI that prepares'));return el?el.getBoundingClientRect().top+scrollY-85:6000;});
await p.evaluate((yy)=>scrollTo(0,yy),y);await new Promise(r=>setTimeout(r,2500));
await p.screenshot({path:"screenshots/final-concierge-showcase.png"});
// admin
await p.setViewport({width:1440,height:1000});
await p.goto("http://localhost:5173/admin/login",{waitUntil:"networkidle0"});
bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Fill demo")){await btn.click();break;}}
await p.click('button[type="submit"]');await new Promise(r=>setTimeout(r,1500));
await p.goto("http://localhost:5173/admin/concierge",{waitUntil:"networkidle0"});await new Promise(r=>setTimeout(r,600));
await p.screenshot({path:"screenshots/final-admin-concierge.png"});
await p.goto("http://localhost:5173/admin/concierge?tab=conversations&conversation=cc_demo_retail",{waitUntil:"networkidle0"});await new Promise(r=>setTimeout(r,500));await p.screenshot({path:"screenshots/final-admin-concierge-transcript.png"});
// mobile widget
await p.setViewport({width:390,height:844,isMobile:true,deviceScaleFactor:2});
await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});await new Promise(r=>setTimeout(r,400));
bs=await p.$$("button");for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Ask TK AI")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,600));await p.screenshot({path:"screenshots/final-concierge-mobile.png"});
await b.close();
