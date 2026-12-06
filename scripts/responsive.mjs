import puppeteer from "puppeteer-core";
const b=await puppeteer.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",headless:"new"});
const p=await b.newPage();
await p.evaluateOnNewDocument(()=>localStorage.setItem("tk.consent.v1","granted"));
for (const [w,h,name] of [[1024,900,"home-1024"],[820,900,"home-820"],[390,844,"home-390"],[768,1024,"home-768"]]) {
 await p.setViewport({width:w,height:h,isMobile:w<768,deviceScaleFactor:1});
 await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});
 await new Promise(r=>setTimeout(r,700));
 await p.screenshot({path:`screenshots/${name}.png`});
 const overflow=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
 console.log(name,overflow);
}
// mobile menu
await p.setViewport({width:390,height:844,isMobile:true,deviceScaleFactor:2});
await p.goto("http://localhost:5173/",{waitUntil:"networkidle0"});
await new Promise(r=>setTimeout(r,400));
await p.click('button[aria-label="Open menu"]');
await new Promise(r=>setTimeout(r,500));
await p.screenshot({path:"screenshots/mobile-menu.png"});
await b.close();
