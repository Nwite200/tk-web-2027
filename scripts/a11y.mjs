import puppeteer from "puppeteer-core";
import fs from "node:fs";
const axeSource = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new" });
const p = await b.newPage();
await p.evaluateOnNewDocument(() => localStorage.setItem("tk.consent.v1", "granted"));
await p.setViewport({ width: 1440, height: 1000 });
const routes = ["/", "/pricing", "/start-project", "/contact"];
for (const route of routes) {
  await p.goto("http://localhost:5173" + route, { waitUntil: "networkidle0" });
  await p.evaluate(axeSource);
  const res = await p.evaluate(async () => await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }));
  console.log(`\n${route}: ${res.violations.length} violations`);
  for (const v of res.violations) console.log(`- [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length})`, v.nodes[0]?.target?.join(" "));
}
await b.close();
