import puppeteer from "puppeteer-core";
const base="http://localhost:5173";
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
p.on("console",m=>{if(m.type()==="error") console.log("CONSOLE ERROR:",m.text())});
p.on("pageerror",e=>console.log("PAGE ERROR:",e.message));
await p.setViewport({width:1280,height:900});
await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
await p.goto(base+"/start-project",{waitUntil:"networkidle0"});

async function clickText(selector, text) {
  const handles = await p.$$(selector);
  for (const h of handles) {
    const t = await p.evaluate(el=>el.textContent||"", h);
    if (t.includes(text)) { await h.click(); return true; }
  }
  throw new Error("Could not find "+selector+" with text "+text);
}
// step 1
await p.type("#field-contact\\.name","Adaeze Test");
await p.type("#field-contact\\.email","adaeze@testcompany.com");
await p.type("#field-contact\\.phone","+234 803 555 0199");
await p.type("#field-contact\\.company","Testfield Logistics");
await p.select("#field-contact\\.country","Nigeria");
await p.type("#field-contact\\.website","testfield.com");
await p.click("button[type=button]::-p-text(Continue)");
await new Promise(r=>setTimeout(r,500));
// step 2
await p.select("#field-business\\.industry","Logistics & Transport");
await p.select("#field-business\\.size","51–200 people");
await p.select("#field-business\\.stage","Established and growing");
await p.select("#field-business\\.systems","Multiple connected systems");
await p.click("button[type=button]::-p-text(Continue)");
await new Promise(r=>setTimeout(r,500));
// step 3
await clickText("button","Custom software");
await clickText("button","AI automation");
await p.click("button[type=button]::-p-text(Continue)");
await new Promise(r=>setTimeout(r,500));
// step 4
await p.type("#field-challenge\\.problem","Our dispatch team copies delivery requests from email and WhatsApp into a shared spreadsheet. We need a single queue with clear ownership and automatic customer updates.");
await p.type("#field-challenge\\.currentProcess","Requests arrive through email and two WhatsApp groups. A coordinator assigns them in a spreadsheet each morning and calls drivers with updates.");
await p.type("#field-challenge\\.notWorking","Jobs are missed during peak periods, customers call for status and we cannot measure on-time delivery. Reporting takes a full day manually.");
await p.type("#field-challenge\\.success","One dispatch queue with automatic notifications to customers, a driver status view and a daily on-time delivery report produced without manual work.");
await p.click("button[type=button]::-p-text(Continue)");
await new Promise(r=>setTimeout(r,500));
// step 5
await clickText("button","₦3m – ₦7.5m");
await p.select("#field-budget\\.start","Within 1–2 months");
await p.select("#field-budget\\.delivery","Standard phased delivery");
await p.click("button[type=button]::-p-text(Continue)");
await new Promise(r=>setTimeout(r,500));
// step 6
await clickText("button","Video meeting");
await p.type("#field-meeting\\.notes","Mornings are best. We have an internal operations lead who will join.");
await p.click('input[type="checkbox"]');
await p.click("button[type=submit]");
await new Promise(r=>setTimeout(r,1800));
console.log("THANK YOU URL:",p.url());
const body = await p.evaluate(()=>document.body.innerText);
console.log("Contains reference:", /TK-\d{4}-[A-Z0-9]{4}/.test(body), body.match(/TK-\d{4}-[A-Z0-9]{4}/)?.[0]);
await p.screenshot({path:"screenshots/e2e-thankyou.png",fullPage:false});

// login
await p.goto(base+"/admin/login",{waitUntil:"networkidle0"});
const fill = await p.$$("button");
for (const btn of fill) { const t = await p.evaluate(el=>el.textContent,btn); if (t?.includes("Fill demo")) await btn.click(); }
await p.click('button[type="submit"]');
await new Promise(r=>setTimeout(r,1500));
console.log("ADMIN URL:",p.url());
await p.goto(base+"/admin/leads",{waitUntil:"networkidle0"});
await new Promise(r=>setTimeout(r,600));
const leadsText = await p.evaluate(()=>document.body.innerText);
console.log("Lead appears in admin:", leadsText.includes("Testfield Logistics"));
await p.screenshot({path:"screenshots/e2e-admin-leads.png"});
// open the lead by extracting the visible row link
const leadId = await p.evaluate(() => {
  const db = JSON.parse(localStorage.getItem("tk.db.v3") || "{}");
  return (db.leads || []).find((lead) => lead.contact.company === "Testfield Logistics")?.id ?? null;
});
console.log("Lead id:", leadId);
if (leadId) await p.goto(base + "/admin/leads/" + leadId, { waitUntil: "networkidle0" });
await new Promise(r=>setTimeout(r,700));
console.log("LEAD URL:",p.url());
await p.screenshot({path:"screenshots/e2e-lead-detail.png",fullPage:false});
const detailText=await p.evaluate(()=>document.body.innerText);
console.log("Has assessment:", detailText.includes("Transparent scoring breakdown"));
// add note
await p.click('button::-p-text(Notes & activity)').catch(()=>{});
await new Promise(r=>setTimeout(r,400));
const noteVisible = await p.$("#lead-note");
if (noteVisible) { await p.type("#lead-note","E2E test note: discovery call requested for next week."); await p.click('button::-p-text(Save note)'); await new Promise(r=>setTimeout(r,400)); console.log("Note saved:", (await p.evaluate(()=>document.body.innerText)).includes("E2E test note")); }
// create proposal
await p.click('button::-p-text(Create proposal)').catch(()=>{});
await new Promise(r=>setTimeout(r,1000));
console.log("PROPOSAL URL:",p.url());
await p.screenshot({path:"screenshots/e2e-proposal.png"});
await b.close();
