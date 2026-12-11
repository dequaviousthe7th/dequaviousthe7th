// Turns the given SVGs into the PNG copies the README shows (GitHub's app doesn't draw SVGs in a README).
// Each PNG sits next to its SVG, at twice the SVG's size, with a transparent background.
// Run: node assets/png.mjs assets/img/banner-dark.svg assets/img/banner-light.svg
import { readFileSync, statSync } from "node:fs";
import puppeteer from "puppeteer-core";

const files = process.argv.slice(2).filter((f) => f.endsWith(".svg"));
if (!files.length) process.exit(0);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  for (const file of files) {
    const svg = readFileSync(file, "utf8");
    const box = svg.match(/viewBox="([^"]+)"/)?.[1];
    const [w, h] = box
      ? box.split(/[\s,]+/).slice(2).map(Number)
      : [Number(svg.match(/width="(\d+)/)?.[1]), Number(svg.match(/height="(\d+)/)?.[1])];
    await page.setViewport({ width: Math.ceil(w), height: Math.ceil(h), deviceScaleFactor: 2 });
    const src = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
    await page.setContent(`<html><body style="margin:0;background:transparent"><img id="i" src="${src}" style="display:block;width:${w}px;height:${h}px"></body></html>`);
    await page.waitForFunction(() => document.getElementById("i").complete);
    await new Promise((r) => setTimeout(r, 300));
    const out = file.replace(/\.svg$/, ".png");
    await (await page.$("#i")).screenshot({ path: out, omitBackground: true });
    console.log(out, `${w}x${h}`, statSync(out).size, "bytes");
  }
} finally {
  await browser.close();
}
