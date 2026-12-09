// Exports every /playground artboard as a PNG, in both tones, at its 1:1 size.
// Needs `npm run dev` running. Usage: node scripts/export-marketing.mjs [--scale 2] [--base http://127.0.0.1:3000]
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const BASE = arg("base", "http://127.0.0.1:3000");
const SCALE = Number(arg("scale", "1"));
const OUT = join(import.meta.dirname, "../../marketing");
const IDS = ["post", "card", "story", "ladder", "spotlight", "header", "rules"];
const TONES = ["light", "dark"];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1800, height: 2200 }, deviceScaleFactor: SCALE, reducedMotion: "reduce" });
try {
  for (const tone of TONES) {
    await mkdir(join(OUT, tone), { recursive: true });
    for (const id of IDS) {
      const res = await page.goto(`${BASE}/playground?tone=${tone}&only=${id}`, { waitUntil: "networkidle", timeout: 120_000 });
      if (!res?.ok()) throw new Error(`${id} (${tone}): HTTP ${res?.status()}`);
      const board = page.locator(`[data-artboard="${id}"]`);
      await board.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
      // Dev overlays (Agentation, the Next.js badge) are fixed and would paint over the artboard.
      await page.evaluate(() => {
        document.querySelectorAll("nextjs-portal").forEach((el) => el.remove());
        for (const el of document.body.querySelectorAll("*")) {
          if (!el.closest("[data-artboard]") && getComputedStyle(el).position === "fixed") el.style.display = "none";
        }
      });
      const file = join(OUT, tone, `${id}${SCALE === 1 ? "" : `@${SCALE}x`}.png`);
      await board.screenshot({ path: file, animations: "disabled" });
      console.log(file);
    }
  }
} finally {
  await browser.close();
}
