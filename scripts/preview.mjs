import puppeteer from "puppeteer-core";
const base="http://localhost:5173";
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
async function shot(route,name,w=1440,h=1000,scroll=0){
  await p.setViewport({width:w,height:h,isMobile:w<768,deviceScaleFactor:w<768?2:1,hasTouch:w<768});
  await p.goto(base+route,{waitUntil:"networkidle0"});
  await new Promise(r=>setTimeout(r,500));
  if(scroll) { await p.evaluate((y)=>{document.documentElement.style.scrollBehavior="auto";window.scrollTo(0,y)},scroll); await new Promise(r=>setTimeout(r,400)); }
  await p.screenshot({path:`docs/preview/${name}.png`});
  console.log(name);
}
await shot("/","home-desktop",1440,1000,0);
await shot("/","home-mobile",390,844,0);
await shot("/start-project","assessment",1440,1000,0);
await shot("/pricing","pricing",1440,1000,620);
await shot("/services/ai-automation","service-ai",1440,1000,0);
await shot("/admin/login","admin-login",1440,1000,0);
const bs=await p.$$("button"); for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Fill demo")) await btn.click();}
await p.click('button[type="submit"]'); await new Promise(r=>setTimeout(r,1600));
await shot("/admin","admin-overview",1440,1000,0);
await shot("/admin/leads","admin-leads",1440,1000,0);
await shot("/admin/leads/ld_priya","admin-ai",1440,1000,0);
await shot("/admin/analytics","admin-analytics",1440,1000,340);
await shot("/admin","admin-mobile",390,844,0);
await b.close();
