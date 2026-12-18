// Local smoke test. Needs: npm i -D playwright-core, Google Chrome, and `npm run dev:fake` running (see README). Not part of the app.
import { chromium } from "playwright-core";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push("pageerror " + e.message)); p.on("console", (m) => m.type() === "error" && errs.push("console " + m.text()));
const base = "http://localhost:3111";
await p.goto(base + "/today"); console.log("redirect to", p.url());
await p.fill("#password", "pw"); await p.click("button"); await p.waitForURL("**/today");
console.log("title:", await p.textContent("h1"));
await p.click("text=Find 3 topics"); await p.waitForSelector("text=Use this topic", { timeout: 30000 });
console.log("topics:", await p.locator("article").count());
await p.locator("text=Use this topic").first().click(); await p.waitForSelector("text=Write script in my voice");
await p.click("text=Write script in my voice"); await p.waitForSelector("text=Script", { timeout: 30000 });
await p.waitForSelector("textarea");
console.log("guardrail msg:", (await p.locator("ul.alert, .alert.ok").first().textContent())?.slice(0, 100));
const lock = p.locator("button:has-text('Lock script')"); console.log("lock disabled before fill:", await lock.isDisabled());
const ta = p.locator("textarea").nth(3); await ta.fill("I'm building one at Genartml and it failed on Hinglish names.");
console.log("lock disabled after fill:", await lock.isDisabled());
await lock.click(); await p.waitForSelector("text=Locked"); 
await p.click("text=Build edit prompt"); await p.waitForSelector("pre.code"); console.log("edit prompt chars:", (await p.textContent("pre.code")).length);
await p.click("button.step:has-text('Shoot')"); await p.waitForTimeout(800);
await p.click("button.step:has-text('Posted')"); await p.waitForTimeout(800);
await p.selectOption("select[name=format]", "broll"); await p.fill("input[name=length_s]", "15"); await p.click("text=Save tags"); await p.waitForTimeout(800);
await p.screenshot({ path: "/tmp/e2e/today.png", fullPage: true });
for (const path of ["week", "calendar", "insights", "creators", "road", "ideas", "library", "settings"]) { await p.goto(base + "/" + path); await p.waitForLoadState("networkidle"); console.log(path, "->", (await p.textContent("h1"))?.trim()); await p.screenshot({ path: `/tmp/e2e/${path}.png`, fullPage: true }); }
console.log("ERRORS:", errs);
await b.close();
