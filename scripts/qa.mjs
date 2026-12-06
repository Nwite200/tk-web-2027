import puppeteer from "puppeteer-core";
import fs from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const base = process.env.BASE_URL || "http://localhost:5173";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => {
  try { localStorage.setItem("tk.consent.v1", "granted"); } catch {}
});
page.on("console", (msg) => { if (msg.type() === "error") console.log("CONSOLE ERROR:", msg.text()); });
page.on("pageerror", (error) => console.log("PAGE ERROR:", error.message));

async function audit(path, width, height, fullPage = false, name = "") {
  await page.setViewport({ width, height, isMobile: width < 768, deviceScaleFactor: width < 768 ? 2 : 1, hasTouch: width < 768 });
  await page.goto(base + path, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  if (fullPage) {
    await page.evaluate(async () => {
      document.documentElement.style.scrollBehavior = "auto";
      const step = Math.floor(window.innerHeight * 0.6);
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 160));
      }
      window.scrollTo(0, 0);
    });
    await new Promise((r) => setTimeout(r, 700));
  }
  const data = await page.evaluate(() => {
    const bad = Array.from(document.querySelectorAll("body *"))
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return rect.width > 0 && rect.right > window.innerWidth + 2 && style.position !== "fixed" && style.visibility !== "hidden";
      })
      .slice(0, 12)
      .map((el) => ({ tag: el.tagName, cls: String(el.className).slice(0, 120), right: Math.round(el.getBoundingClientRect().right), width: Math.round(el.getBoundingClientRect().width) }));
    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      title: document.title,
      h1: document.querySelector("h1")?.textContent?.slice(0, 120),
      bad,
    };
  });
  console.log(`\n[${width}px] ${path}`);
  console.log(JSON.stringify(data, null, 2));
  if (name) await page.screenshot({ path: `screenshots/${name}.png`, fullPage });
}

const mode = process.argv[2] || "mobile";
if (mode === "mobile") {
  await audit("/", 390, 844, false, "mobile-home-pptr");
  await audit("/pricing", 390, 844, false, "mobile-pricing");
  await audit("/start-project", 390, 844, false, "mobile-assessment");
} else if (mode === "desktop") {
  await audit("/", 1440, 1100, true, "desktop-home");
  await audit("/services", 1440, 1100, true, "desktop-services");
  await audit("/pricing", 1440, 1100, true, "desktop-pricing");
  await audit("/work", 1440, 1100, true, "desktop-work");
  await audit("/about", 1440, 1100, true, "desktop-about");
  await audit("/start-project", 1440, 1100, true, "desktop-assessment");
} else if (mode === "admin") {
  await page.setViewport({ width: 1440, height: 1100 });
  await page.goto(base + "/admin/login", { waitUntil: "networkidle0" });
  await page.screenshot({ path: "screenshots/admin-login.png" });
  const buttons = await page.$$("button");
  for (const button of buttons) {
    const text = await page.evaluate((el) => el.textContent, button);
    if (text && text.includes("Fill demo credentials")) { await button.click(); break; }
  }
  await new Promise((r) => setTimeout(r, 300));
  await page.click('button[type="submit"]');
  await new Promise((r) => setTimeout(r, 1500));
  console.log("After login URL:", page.url());
  await page.screenshot({ path: "screenshots/admin-overview.png" });
  for (const [path, name] of [["/admin/leads", "admin-leads"], ["/admin/leads/ld_priya", "admin-lead-detail"], ["/admin/ai-intelligence", "admin-ai"], ["/admin/analytics", "admin-analytics"], ["/admin/projects", "admin-projects"], ["/admin/settings", "admin-settings"]]) {
    await page.goto(base + path, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 500));
    await page.screenshot({ path: `screenshots/${name}.png` });
    console.log("Shot", path);
  }
}

await browser.close();
