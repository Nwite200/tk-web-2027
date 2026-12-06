import puppeteer from "puppeteer-core";
const base="http://localhost:5173";
const browser=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const page=await browser.newPage();
await page.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
await page.setViewport({width:390,height:844,isMobile:true,deviceScaleFactor:2,hasTouch:true});
const routes=["/services","/services/ai-automation","/industries","/work","/work/property-enquiry-platform","/pricing","/insights","/insights/ai-agents-need-boundaries","/contact","/start-project","/privacy"];
for (const route of routes){
 await page.goto(base+route,{waitUntil:"networkidle0"});
 await new Promise(r=>setTimeout(r,250));
 const info=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,h1:document.querySelector("h1")?.textContent?.slice(0,60)}));
 console.log(route,info.sw,info.iw,info.h1);
}
await page.screenshot({path:"screenshots/mobile-pricing-390.png"});
await page.goto(base+"/pricing",{waitUntil:"networkidle0"}); await page.screenshot({path:"screenshots/mobile-pricing-390.png"});
await page.goto(base+"/services/ai-automation",{waitUntil:"networkidle0"}); await page.screenshot({path:"screenshots/mobile-service-390.png"});
await page.goto(base+"/start-project",{waitUntil:"networkidle0"}); await page.screenshot({path:"screenshots/mobile-assessment-390.png"});
// admin mobile
await page.goto(base+"/admin/login",{waitUntil:"networkidle0"});
const bs=await page.$$("button"); for(const b of bs){const t=await page.evaluate(el=>el.textContent,b);if(t?.includes("Fill demo")) await b.click();}
await page.click('button[type="submit"]'); await new Promise(r=>setTimeout(r,1600));
for (const route of ["/admin","/admin/leads","/admin/leads/ld_priya","/admin/analytics","/admin/settings"]) {
 await page.goto(base+route,{waitUntil:"networkidle0"}); await new Promise(r=>setTimeout(r,250));
 const info=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
 console.log("ADMIN",route,info.sw,info.iw);
}
await page.screenshot({path:"screenshots/admin-mobile-overview.png"});
await page.goto(base+"/admin/leads",{waitUntil:"networkidle0"}); await page.screenshot({path:"screenshots/admin-mobile-leads.png"});
await browser.close();
