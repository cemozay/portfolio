// node shot.mjs path out width height [scroll] [full]
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
const jobs = JSON.parse(process.argv[2]);
const srv = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3200"], { stdio: "ignore" });
for (let i = 0; i < 60; i++) { try { await fetch("http://localhost:3200/en"); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all(jobs.map(async (j) => {
  const p = await b.newPage({ viewport: { width: j.w, height: j.h }, reducedMotion: j.still ? "reduce" : "no-preference" });
  p.on("console", (m) => m.type() === "error" && console.log(j.out, m.text().slice(0, 300))); p.on("pageerror", (e) => console.log(j.out, String(e).slice(0, 300)));
  await p.goto("http://localhost:3200" + j.path); if (j.ready) await p.waitForSelector("canvas[data-ready=true]", { timeout: 30000 }).catch(() => console.log(j.out, "not ready"));
  if (j.js) await p.evaluate(j.js); await p.waitForTimeout(j.wait ?? 600);
  await p.screenshot({ path: ".superpowers/sdd/shots/" + j.out + ".png", fullPage: !!j.full });
}));
await b.close(); srv.kill();
