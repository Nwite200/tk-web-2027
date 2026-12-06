import puppeteer from "puppeteer-core";
const base="http://localhost:5173";
const browser=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const page=await browser.newPage();
const errors=[];
page.on("console",m=>{if(m.type()==="error") errors.push(`console: ${m.text()}`)});
page.on("pageerror",e=>errors.push(`pageerror: ${e.message}`));
await page.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
await page.setViewport({width:1440,height:1000});
const publicRoutes=["/","/about","/services","/services/website-engineering","/services/mobile-applications","/services/custom-software","/services/enterprise-systems","/services/ai-automation","/services/cloud-engineering","/services/technology-consultancy","/industries","/industries/real-estate","/industries/retail-ecommerce","/industries/laundry-cleaning","/industries/education","/industries/professional-services","/work","/work/property-enquiry-platform","/work/retail-operations-hub","/work/school-fees-portal","/pricing","/insights","/insights/ai-agents-need-boundaries","/insights/custom-software-vs-off-the-shelf","/insights/automation-roi-before-you-scale","/insights/data-readiness-for-ai","/contact","/start-project","/start-project/thank-you?ref=TK-2026-TEST","/privacy","/terms","/not-a-real-page"];
for (const route of publicRoutes) {
  errors.length=0;
  const response=await page.goto(base+route,{waitUntil:"networkidle0"});
  await new Promise(r=>setTimeout(r,150));
  const info=await page.evaluate(()=>({title:document.title,h1:document.querySelector("h1")?.textContent?.slice(0,80),sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(`${response?.status()} ${route} | ${info.h1} | overflow=${info.sw>info.iw} | errors=${errors.length}`);
  if(errors.length) console.log("  ",errors.slice(0,2));
}
// contact form
await page.goto(base+"/contact",{waitUntil:"networkidle0"});
await page.type("#contact-name","Contact QA");
await page.type("#contact-email","qa-contact@example.com");
await page.type("#contact-company","QA Company");
await page.type("#contact-message","We need help reviewing an internal operations process and would like a short discovery conversation.");
const consent=await page.$('input[type="checkbox"]'); if(consent) await consent.click();
await page.click('button[type="submit"]');
await new Promise(r=>setTimeout(r,1400));
console.log("Contact success:", (await page.evaluate(()=>document.body.innerText)).includes("Message received"));
// currency toggle
await page.goto(base+"/pricing",{waitUntil:"networkidle0"});
const usd = await page.$$('button'); for (const b of usd){const t=await page.evaluate(el=>el.textContent,b);if(t==="USD"){await b.click();break;}}
await new Promise(r=>setTimeout(r,300));
console.log("USD display:", (await page.evaluate(()=>document.body.innerText)).includes("$750"));
// login
await page.goto(base+"/admin/login",{waitUntil:"networkidle0"});
const bs=await page.$$("button"); for(const b of bs){const t=await page.evaluate(el=>el.textContent,b);if(t?.includes("Fill demo")) await b.click();}
await page.click('button[type="submit"]'); await new Promise(r=>setTimeout(r,1600));
const adminRoutes=["/admin","/admin/leads","/admin/leads/ld_priya","/admin/crm","/admin/ai-intelligence","/admin/proposals","/admin/clients","/admin/projects","/admin/tasks","/admin/support","/admin/analytics","/admin/marketing","/admin/reports","/admin/finance","/admin/team","/admin/settings"];
for (const route of adminRoutes) {
  errors.length=0;
  const response=await page.goto(base+route,{waitUntil:"networkidle0"});
  await new Promise(r=>setTimeout(r,250));
  const info=await page.evaluate(()=>({h1:document.querySelector("h1")?.textContent?.slice(0,70),sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(`${response?.status()} ${route} | ${info.h1} | overflow=${info.sw>info.iw} | errors=${errors.length}`);
  if(errors.length) console.log("  ",errors.slice(0,2));
}
await browser.close();
