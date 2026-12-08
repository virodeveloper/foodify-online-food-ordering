// Renders every Mermaid diagram in the docs to a PNG in docs/diagrams/, for
// use in reports and slides. Needs internet access (loads mermaid from a CDN).
// Usage:  node scripts/render-diagrams.mjs
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(root, "docs/diagrams");
mkdirSync(outDir, { recursive: true });

// File -> names of its diagrams, in the order they appear.
const sources = {
  "docs/ARCHITECTURE.md": [
    "01-system-context",
    "02-layered-architecture",
    "03-sequence-place-order",
    "04-order-status-state-machine",
    "05-data-model",
    "06-aws-deployment",
  ],
  "docs/SOLID.md": ["07-solid-class-diagram"],
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });

for (const [file, names] of Object.entries(sources)) {
  const markdown = readFileSync(path.join(root, file), "utf8");
  const blocks = [...markdown.matchAll(/```mermaid\n([\s\S]*?)```/g)].map((match) => match[1]);
  if (blocks.length !== names.length) {
    throw new Error(`${file}: found ${blocks.length} diagrams but ${names.length} names`);
  }

  for (const [index, code] of blocks.entries()) {
    await page.setContent(`<!doctype html><meta charset="utf-8">
      <body style="margin:0;background:#ffffff">
        <div id="frame" style="display:inline-block;padding:24px;background:#ffffff">
          <pre class="mermaid"></pre>
        </div>
        <script type="module">
          import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11.4.0/dist/mermaid.esm.min.mjs";
          document.querySelector(".mermaid").textContent = ${JSON.stringify(code)};
          mermaid.initialize({ startOnLoad: false, theme: "neutral", flowchart: { useMaxWidth: false, wrappingWidth: 420 }, sequence: { useMaxWidth: false }, er: { useMaxWidth: false }, class: { useMaxWidth: false }, state: { useMaxWidth: false } });
          try { await mermaid.run({ querySelector: ".mermaid" }); document.body.dataset.done = "ok"; }
          catch (error) { document.body.dataset.done = "error: " + error.message; }
        </script>
      </body>`);
    await page.waitForFunction(() => document.body.dataset.done, null, { timeout: 30000 });
    const state = await page.evaluate(() => document.body.dataset.done);
    if (state !== "ok") throw new Error(`${names[index]}: ${state}`);
    await page.locator("#frame").screenshot({ path: path.join(outDir, `${names[index]}.png`) });
    console.log(`${names[index]}.png`);
  }
}

await browser.close();
