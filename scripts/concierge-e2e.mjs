import puppeteer from "puppeteer-core";
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
p.on("console",m=>{if(m.type()==="error") console.log("CONSOLE ERROR:",m.text())});
p.on("pageerror",e=>console.log("PAGE ERROR:",e.message));
await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
await p.setViewport({width:1440,height:1000});
await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});
await new Promise(r=>setTimeout(r,5500));
let buttons=await p.$$("button"); for(const btn of buttons){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Chat now")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,600));
const input=await p.$('textarea[aria-label="Message TK AI Concierge"]');
await input.type("I need software for my supermarket");
await p.keyboard.press("Enter");
await new Promise(r=>setTimeout(r,1500));
let text=await p.evaluate(()=>document.body.innerText);
await input.type("We use spreadsheets and WhatsApp across two shops and one warehouse. We need stock visibility and fewer manual updates.");
await p.keyboard.press("Enter");
await new Promise(r=>setTimeout(r,1500));
text=await p.evaluate(()=>document.body.innerText);
console.log("Action offered:", text.includes("Share details with the team"));
// click action
buttons=await p.$$("button"); for(const btn of buttons){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Share details with the team")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,500));
// fill form by visible inputs in widget
const fields=await p.evaluate(()=>{
  const w=document.querySelector('[aria-label="Conversation with TK AI Concierge"]')?.parentElement?.parentElement;
  return Array.from(document.querySelectorAll('input,select,textarea')).filter(el=>el.getBoundingClientRect().width>0 && el.getBoundingClientRect().top>0).map(el=>({tag:el.tagName,type:el.type,ph:el.getAttribute('placeholder'),aria:el.getAttribute('aria-label'),top:Math.round(el.getBoundingClientRect().top)}));
});
console.log("Form fields:", JSON.stringify(fields.slice(-20)));
// rely on placeholders via labels
const name=await p.$('input[autocomplete="name"]'); if(name){await name.click(); await name.type("Concierge Buyer");}
const email=await p.$('input[autocomplete="email"]'); if(email){await email.click(); await email.type("buyer@supermarket.example");}
const company=await p.$('input[autocomplete="organization"]'); if(company){await company.click(); await company.type("FreshMart Supermarket");}
// select industry: the visible form select with options
const selectHandles=await p.$$("select");
for(const sel of selectHandles){const opts=await p.evaluate(el=>Array.from(el.options).map(o=>o.value),sel); if(opts.includes("retail-ecommerce")){await sel.select("retail-ecommerce");}}
// industry is in form; perhaps also form select for meetings etc. budget leave not sure
// consent checkbox last visible
const checkboxes=await p.$$('input[type="checkbox"]'); if(checkboxes.length) await checkboxes[checkboxes.length-1].click();
await p.screenshot({path:"screenshots/concierge-lead-form.png"});
// submit Send to the team
buttons=await p.$$("button"); for(const btn of buttons){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Send to the team")){await btn.click();break;}}
await new Promise(r=>setTimeout(r,1200));
text=await p.evaluate(()=>document.body.innerText);
console.log("Lead success:", /recorded with reference/i.test(text));
await p.screenshot({path:"screenshots/concierge-lead-success.png"});
const data=await p.evaluate(()=>{const db=JSON.parse(localStorage.getItem("tk.db.v3"));const lead=db.leads.find(l=>l.contact.email==="buyer@supermarket.example");const conv=db.conversations.find(c=>c.leadId===lead?.id);return {lead:lead?{ref:lead.ref,score:lead.score,status:lead.status,source:lead.source,company:lead.contact.company}:null,conversation:conv?{id:conv.id,status:conv.status,summary:conv.summary?.slice(0,120)}:null};});
console.log(JSON.stringify(data,null,2));
// admin leads check
await p.goto("http://localhost:5173/admin/login",{waitUntil:"networkidle0"});
buttons=await p.$$("button"); for(const btn of buttons){const t=await p.evaluate(el=>el.textContent,btn);if(t?.includes("Fill demo")){await btn.click();break;}}
await p.click('button[type="submit"]'); await new Promise(r=>setTimeout(r,1400));
await p.goto("http://localhost:5173/admin/leads",{waitUntil:"networkidle0"}); await new Promise(r=>setTimeout(r,500));
console.log("Lead visible in admin:", (await p.evaluate(()=>document.body.innerText)).includes("FreshMart Supermarket"));
await b.close();
