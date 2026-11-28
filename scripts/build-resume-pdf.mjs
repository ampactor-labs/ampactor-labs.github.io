// Renders public/resume.html to public/resume.pdf with headless Chromium, so
// a recruiter can attach a file instead of printing one. Run locally when
// src/data/resume.json changes (`npm run resume:pdf`), and commit the result
// alongside public/resume.html so deploys don't need a browser. Fails if the
// PDF runs past two pages, so the print layout cannot quietly grow.
import { chromium } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = join(import.meta.dirname, "..");
const html = join(root, "public", "resume.html");
const out = join(root, "public", "resume.pdf");
const MAX_PAGES = 2;

if (!existsSync(html)) {
  console.error("public/resume.html is missing: run `npm run resume:build` first.");
  process.exit(1);
}

const browser = await chromium
  .launch()
  .catch(() => chromium.launch({ channel: "chrome" }));
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
  await page.emulateMedia({ media: "print" });
  await page.pdf({ path: out, format: "Letter", printBackground: true });
} finally {
  await browser.close();
}

const pages = (readFileSync(out, "latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
console.log(`public/resume.pdf: ${pages} page${pages === 1 ? "" : "s"}`);
if (pages > MAX_PAGES) {
  console.error(`The résumé prints to ${pages} pages; the limit is ${MAX_PAGES}.`);
  process.exit(1);
}
