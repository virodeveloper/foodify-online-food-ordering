// Turns the saved test output into images for the project report:
//   docs/test-results/*.txt        -> docs/screenshots/tests-*.png  (terminal style)
//   Backend/coverage/index.html    -> docs/screenshots/tests-coverage-report.png
//   e2e/playwright-report          -> docs/screenshots/tests-playwright-report.png
// Usage (after scripts/run-all-tests.sh):  node scripts/capture-evidence.mjs
import { chromium } from "@playwright/test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const resultsDir = path.join(root, "docs/test-results");
const shotsDir = path.join(root, "docs/screenshots");

const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const colourise = (line) =>
  escapeHtml(line)
    .replace(/(✓|√)/g, '<span class="ok">$1</span>')
    .replace(/(✗|×|FAIL|failed)/g, '<span class="bad">$1</span>')
    .replace(/(\d+ passed)/g, '<span class="ok">$1</span>');

const terminalPage = (title, text) => `<!doctype html><meta charset="utf-8">
<style>
  body { margin: 0; background: #1e1e1e; font: 13px/1.45 Menlo, Consolas, monospace; color: #d4d4d4; }
  header { background: #323233; color: #cccccc; padding: 8px 14px; font: 13px system-ui, sans-serif; }
  pre { margin: 0; padding: 14px 18px 20px; white-space: pre-wrap; word-break: break-word; }
  .ok { color: #4ec9b0; } .bad { color: #f48771; }
</style>
<header>${escapeHtml(title)}</header>
<pre>${text.split("\n").map(colourise).join("\n")}</pre>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1180, height: 800 }, deviceScaleFactor: 2 });

for (const file of readdirSync(resultsDir).filter((name) => name.endsWith(".txt")).sort()) {
  const name = file.replace(/\.txt$/, "");
  // Keep the image readable: drop blank runs and very long logs keep head + tail.
  let lines = readFileSync(path.join(resultsDir, file), "utf8").replace(/\n{3,}/g, "\n\n").trimEnd().split("\n");
  if (lines.length > 150) lines = [...lines.slice(0, 95), "", `  ... ${lines.length - 145} more lines, full log in docs/test-results/${file} ...`, "", ...lines.slice(-50)];
  await page.setContent(terminalPage(`Foodify test run: ${name}`, lines.join("\n")));
  await page.screenshot({ path: path.join(shotsDir, `tests-${name}.png`), fullPage: true });
  console.log(`tests-${name}.png`);
}

const coverage = path.join(root, "Backend/coverage/index.html");
if (existsSync(coverage)) {
  await page.goto(pathToFileURL(coverage).href);
  await page.screenshot({ path: path.join(shotsDir, "tests-coverage-report.png"), fullPage: true });
  console.log("tests-coverage-report.png");
}

const report = path.join(root, "e2e/playwright-report/index.html");
if (existsSync(report)) {
  await page.goto(pathToFileURL(report).href);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(shotsDir, "tests-playwright-report.png"), fullPage: true });
  console.log("tests-playwright-report.png");
}

await browser.close();
