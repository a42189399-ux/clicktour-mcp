#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { captureTour } from "../src/capture.mjs";
import { renderTourHtml } from "../src/render.mjs";
import { validateTourSpec } from "../src/schema.mjs";
import { loadTheme } from "../src/themes/free.mjs";
import { startFixtureServer } from "../tests/fixture-app.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "docs");

// Pro checkout link is injected only after a live checkout URL is verified.
const PRO_URL = process.env.CLICKTOUR_PRO_URL || "#pro-pack";

async function main() {
  await mkdir(docsDir, { recursive: true });
  const fixture = await startFixtureServer();
  try {
    const spec = validateTourSpec({
      title: "PulseBoard — Interactive Tour",
      subtitle: "Generated automatically by clicktour-mcp (MIT free core, zero external CDN).",
      baseUrl: fixture.url,
      theme: "clean-light",
      imageFormat: "jpeg",
      imageQuality: 84,
      steps: [
        {
          id: "overview",
          title: "Track activation at a glance",
          description: "Click + New Project to start building your next interactive product walkthrough.",
          highlight: "#btn-new-project",
          placement: "bottom",
        },
        {
          id: "name-project",
          title: "Give your walkthrough a name",
          description: "Every tour compiles into one portable HTML file you host anywhere for free.",
          action: { type: "click", selector: "#btn-new-project" },
          highlight: "#project-name-input",
          placement: "right",
        },
        {
          id: "publish-tour",
          title: "Create in one click",
          description: "No Chrome extension recording, no monthly per-seat tax, zero watermarks.",
          action: { type: "fill", selector: "#project-name-input", value: "Product Launch v2" },
          highlight: "#btn-save-project",
          placement: "top",
        },
        {
          id: "dev-settings",
          title: "Automate via MCP or CI",
          description: "Let Claude Code, Cursor, or Codex rebuild your landing-page demo on every release.",
          action: { type: "click", selector: "#btn-save-project" },
          highlight: "#nav-settings",
          placement: "right",
        },
        {
          id: "copy-token",
          title: "Ready to embed anywhere",
          description: "Drop demo.html into GitHub Pages, Vercel, or an iframe snippet in under 60 seconds.",
          action: { type: "click", selector: "#nav-settings" },
          highlight: "#api-section",
          placement: "bottom",
        },
      ],
    });

    const capture = await captureTour(spec);
    if (capture.stats.missingHighlights > 0) {
      throw new Error(`Showcase capture missed ${capture.stats.missingHighlights} highlights`);
    }
    const theme = await loadTheme("clean-light");
    const demoHtml = renderTourHtml(capture, theme);
    await writeFile(path.join(docsDir, "demo-free.html"), demoHtml, "utf8");

    const isExternalPro = /^https?:\/\//i.test(PRO_URL);
    const proBtn = isExternalPro
      ? `<a class="btn btn-primary" href="${PRO_URL}" target="_blank" rel="noopener noreferrer">Get Pro Pack — $19 one-time</a>`
      : `<a class="btn btn-primary" href="#pro-pack">Get Pro Pack — $19 one-time</a>`;

    const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>clicktour-mcp — Clickable HTML Product Demos from Playwright + MCP</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; color: #0f172a; background: #f8fafc; line-height: 1.55; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 48px 20px 72px; }
  .eyebrow { display: inline-block; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #4338ca; background: #e0e7ff; padding: 4px 11px; border-radius: 999px; margin-bottom: 14px; }
  h1 { margin: 0; font-size: clamp(2rem, 4.4vw, 3.1rem); line-height: 1.12; letter-spacing: -0.03em; max-width: 780px; }
  .lead { margin: 14px 0 24px; font-size: 1.1rem; color: #475569; max-width: 680px; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 28px; }
  .btn { display: inline-flex; align-items: center; padding: 11px 18px; border-radius: 10px; font-weight: 600; font-size: 0.95rem; text-decoration: none; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; }
  .btn-primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
  pre { background: #0f172a; color: #e2e8f0; padding: 16px 18px; border-radius: 12px; overflow-x: auto; font-size: 0.88rem; margin: 0 0 32px; }
  .demo-shell { border-radius: 16px; overflow: hidden; box-shadow: 0 24px 60px rgba(15,23,42,0.12); border: 1px solid #e2e8f0; background: #fff; margin-bottom: 48px; }
  .demo-shell iframe { width: 100%; height: 790px; border: 0; display: block; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-bottom: 40px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px; }
  .card h3 { margin: 0 0 8px; font-size: 1.02rem; }
  .card p { margin: 0; color: #475569; font-size: 0.92rem; }
  .pro { background: #0f172a; color: #f8fafc; border-radius: 18px; padding: 30px; }
  .pro h2 { margin: 0 0 8px; font-size: 1.6rem; }
  .pro p { color: #cbd5e1; margin: 0 0 18px; max-width: 720px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
  .chip { background: #1e293b; border: 1px solid #334155; color: #e2e8f0; padding: 5px 11px; border-radius: 999px; font-size: 0.8rem; font-family: ui-monospace, monospace; }
  footer { margin-top: 38px; color: #64748b; font-size: 0.86rem; }
</style>
</head>
<body>
  <div class="wrap">
    <span class="eyebrow">MIT Open Source · Playwright + MCP</span>
    <h1>Stop paying $50/mo for clickable product demos.</h1>
    <p class="lead"><strong>clicktour-mcp</strong> turns any local or live web app URL and a short YAML flow (or a prompt inside Claude Code / Cursor / Codex) into one zero-dependency, watermark-free HTML walkthrough you host anywhere.</p>
    <div class="actions">
      <a class="btn btn-primary" href="#live-demo">Try the live demo</a>
      <a class="btn" href="./demo-free.html" target="_blank">Open standalone HTML</a>
      <a class="btn" href="https://github.com/a42189399-ux/clicktour-mcp" target="_blank" rel="noopener noreferrer">GitHub (MIT)</a>
      ${proBtn}
    </div>
    <pre><code>git clone https://github.com/a42189399-ux/clicktour-mcp.git &amp;&amp; cd clicktour-mcp &amp;&amp; npm install
node bin/clicktour-mcp.mjs init tour.yaml
node bin/clicktour-mcp.mjs build tour.yaml --out demo.html --theme clean-light</code></pre>

    <div class="demo-shell" id="live-demo">
      <iframe src="./demo-free.html" title="PulseBoard interactive walkthrough"></iframe>
    </div>

    <div class="grid">
      <div class="card"><h3>Zero SaaS lock-in</h3><p>Output is a single offline HTML5 file with inline CSS, JS, and screenshots. Zero external scripts, CDNs, or tracking.</p></div>
      <div class="card"><h3>Built for AI agents</h3><p>Ships with a stdio MCP server (5 tools) and an Agent <code>SKILL.md</code> so coding agents rebuild demos straight from your codebase.</p></div>
      <div class="card"><h3>Exact DOM hotspots</h3><p>Playwright captures real bounding boxes and smartly flips callout cards away from viewport edges.</p></div>
    </div>

    <section class="pro" id="pro-pack">
      <h2>ClickTour Pro Pack — $19 one-time (no subscription)</h2>
      <p>Upgrade your tours for landing pages, Product Hunt launches, and client agency deliverables with 12 director-grade themes, CSS spotlight zoom, cubic Bezier animated cursor + click ripple, role-based branching flows, bilingual EN/ZH switcher example, and an automated <code>.webm</code> teaser video exporter.</p>
      <div class="chips">
        <span class="chip">spotlight-cinema</span>
        <span class="chip">bezier-cursor</span>
        <span class="chip">macos-sequoia-window</span>
        <span class="chip">safari-glass-light</span>
        <span class="chip">linear-obsidian</span>
        <span class="chip">iphone-pro-frame</span>
        <span class="chip">browser-arc-minimal</span>
        <span class="chip">terminal-hacker</span>
        <span class="chip">saas-editorial-warm</span>
        <span class="chip">high-contrast-a11y</span>
        <span class="chip">split-sidebar-guide</span>
        <span class="chip">branching-chooser</span>
      </div>
      ${proBtn}
    </section>

    <footer>Built with clicktour-mcp · MIT Core · Self-hosted demo weight: ${Math.round(Buffer.byteLength(demoHtml, "utf8") / 1024)} KB</footer>
  </div>
<script>
  window.addEventListener("message", function (e) {
    if (e.data && e.data.type === "clicktour:resize" && e.data.height > 200) {
      var f = document.querySelector("#live-demo iframe");
      if (f) f.style.height = (e.data.height + 16) + "px";
    }
  });
</script>
</body>
</html>`;

    await writeFile(path.join(docsDir, "index.html"), indexHtml, "utf8");
    console.log(
      JSON.stringify(
        {
          ok: true,
          demoPath: path.join(docsDir, "demo-free.html"),
          demoBytes: Buffer.byteLength(demoHtml, "utf8"),
          indexPath: path.join(docsDir, "index.html"),
          stats: capture.stats,
        },
        null,
        2
      )
    );
  } finally {
    await fixture.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
