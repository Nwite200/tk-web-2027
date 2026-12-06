import puppeteer from "puppeteer-core";
const base="http://localhost:5173";
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
async function shot(route,name,width=1440,height=1000,full=true){
  await p.setViewport({width,height,isMobile:width<768,deviceScaleFactor:width<768?2:1});
  await p.goto(base+route,{waitUntil:"networkidle0"});
  await new Promise(r=>setTimeout(r,400));
  if(full){await p.evaluate(async()=>{document.documentElement.style.scrollBehavior="auto";const step=Math.floor(innerHeight*.6);for(let y=0;y<document.body.scrollHeight;y+=step){scrollTo(0,y);await new Promise(r=>setTimeout(r,120));}scrollTo(0,0);});await new Promise(r=>setTimeout(r,700));}
  await p.screenshot({path:`screenshots/${name}.png`,fullPage:full});
  console.log(name);
}
await shot("/services/ai-automation","final-service-ai");
await shot("/industries/real-estate","final-industry");
await shot("/work/property-enquiry-platform","final-case");
await shot("/insights/ai-agents-need-boundaries","final-article");
await shot("/about","final-about");
await shot("/contact","final-contact");
await shot("/start-project","final-assessment");
await shot("/","final-home-desktop");
await shot("/","final-home-1024",1024,900);
await shot("/","final-home-mobile",390,844);
// admin
await p.setViewport({width:1440,height:1000});
await p.goto(base+"/admin/login",{waitUntil:"networkidle0"});
const bs=await p.$$("button"); for(const btn of bs){const t=await p.evaluate(el=>el.textContent,btn); if(t?.includes("Fill demo")) await btn.click();}
await p.click('button[type="submit"]'); await new Promise(r=>setTimeout(r,1500));
await shot("/admin","final-admin-overview",1440,1000,false);
await shot("/admin/leads","final-admin-leads",1440,1000,false);
await shot("/admin/ai-intelligence","final-admin-ai",1440,1000,false);
await shot("/admin/proposals","final-admin-proposals",1440,1000,false);
await shot("/admin/analytics","final-admin-analytics",1440,1000,false);
await shot("/admin/projects","final-admin-projects",1440,1000,false);
await shot("/admin/settings","final-admin-settings",1440,1000,false);
await shot("/admin","final-admin-mobile",390,844,false);
await b.close();
