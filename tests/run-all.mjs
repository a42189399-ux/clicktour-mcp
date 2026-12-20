#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import YAML from "yaml";
import { launchHeadlessBrowser } from "../src/browser.mjs";
import { captureTour, inspectPage } from "../src/capture.mjs";
import { renderTourHtml } from "../src/render.mjs";
import { validateTourSpec } from "../src/schema.mjs";
import { loadTheme } from "../src/themes/free.mjs";
import { startFixtureServer } from "./fixture-app.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const binPath = path.join(root, "bin/clicktour-mcp.mjs");

async function testSchema() {
  const valid = validateTourSpec({
    title: "Demo",
    steps: [{ id: "s1", title: "Step 1", description: "First" }],
  });
  assert.equal(valid.theme, "clean-light");
  assert.throws(() => validateTourSpec({ title: "Bad", steps: [] }));
  assert.throws(() =>
    validateTourSpec({
      title: "Dup",
      steps: [
        { id: "s1", title: "A" },
        { id: "s1", title: "B" },
      ],
    })
  );
  assert.throws(() =>
    validateTourSpec({
      title: "BadBranch",
      steps: [{ id: "s1", title: "A", branches: [{ label: "Go", targetStepId: "nope" }] }],
    })
  );
  console.log("[PASS] schema validation");
}

async function testCaptureRenderAndPlayback(fixtureUrl, tmpDir) {
  const inspected = await inspectPage(fixtureUrl, { limit: 20 });
  assert.ok(inspected.elements.length >= 4, "Expected visible interactive elements");
  assert.ok(
    inspected.elements.some((e) => e.selector.includes("btn-new-project")),
    "Expected #btn-new-project selector suggestion"
  );
  console.log(`[PASS] inspect_page found ${inspected.elements.length} interactive elements`);

  const spec = validateTourSpec({
    title: "PulseBoard Walkthrough",
    subtitle: "Offline test tour",
    baseUrl: fixtureUrl,
    theme: "clean-light",
    steps: [
      {
        id: "open-modal",
        title: "Start a new project",
        description: "Click + New Project to launch the creation modal.",
        highlight: "#btn-new-project",
      },
      {
        id: "name-project",
        title: "Name your tour",
        description: "Enter a descriptive title for your product demo.",
        action: { type: "click", selector: "#btn-new-project" },
        highlight: "#project-name-input",
      },
      {
        id: "save-project",
        title: "Save and publish",
        description: "Save to create your live tour row immediately.",
        action: { type: "fill", selector: "#project-name-input", value: "Launch Demo" },
        highlight: "#btn-save-project",
      },
      {
        id: "settings-api",
        title: "Grab your CLI token",
        description: "Switch to Developer Settings to automate exports in CI.",
        action: { type: "click", selector: "#btn-save-project" },
        highlight: "#nav-settings",
      },
    ],
  });

  const capture = await captureTour(spec);
  assert.equal(capture.stats.stepCount, 4);
  assert.equal(capture.stats.missingHighlights, 0, "All highlights must match");
  assert.equal(capture.stats.matchedHighlights, 4);

  const theme = await loadTheme("clean-light");
  const html = renderTourHtml(capture, theme);
  const outHtml = path.join(tmpDir, "demo.html");
  await writeFile(outHtml, html, "utf8");

  // Ensure zero external runtime dependencies in generated HTML
  assert.ok(!/<script[^>]+src=["']https?:/i.test(html), "External script URL found");
  assert.ok(!/<link[^>]+href=["']https?:/i.test(html), "External stylesheet URL found");
  assert.ok(!/<img[^>]+src=["']https?:/i.test(html), "External image URL found");
  assert.ok(html.length > 20000 && html.length < 3_000_000, `Unexpected html size: ${html.length}`);
  console.log(`[PASS] capture & single-file render (${Math.round(html.length / 1024)} KB, 0 external refs)`);

  // Verify offline playback in Playwright with all http(s) requests blocked
  const browser = await launchHeadlessBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 820 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.route("**/*", (route) => {
      const u = route.request().url();
      if (u.startsWith("file://") || u.startsWith("data:")) route.continue();
      else route.abort();
    });
    await page.goto(pathToFileURL(outHtml).href, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(200);

    let st = await page.evaluate(() => window.__CLICKTOUR__.getState());
    assert.equal(st.current, 0);

    // Click pulsing hotspot -> advances to step 2
    await page.locator("#ct-hotspot").click();
    await page.waitForTimeout(150);
    st = await page.evaluate(() => window.__CLICKTOUR__.getState());
    assert.equal(st.current, 1, "Clicking hotspot must advance to step 2");

    // Keyboard ArrowRight -> advances to step 3
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(150);
    st = await page.evaluate(() => window.__CLICKTOUR__.getState());
    assert.equal(st.current, 2, "ArrowRight must advance to step 3");

    // Check callout box remains cleanly inside stage bounds
    const boundsOk = await page.evaluate(() => {
      const stage = document.getElementById("ct-stage").getBoundingClientRect();
      const card = document.getElementById("ct-callout").getBoundingClientRect();
      return (
        card.left >= stage.left - 1 &&
        card.right <= stage.right + 1 &&
        card.top >= stage.top - 1 &&
        card.bottom <= stage.bottom + 1
      );
    });
    assert.ok(boundsOk, "Callout box clipped outside stage bounds");
    assert.equal(errors.length, 0, `Unexpected browser errors: ${errors.join("; ")}`);
    console.log("[PASS] offline Playwright playback, hotspot click, ArrowRight & callout bounds");
  } finally {
    await browser.close();
  }
}

async function testMcpStdio(fixtureUrl, tmpDir) {
  const specFile = path.join(tmpDir, "mcp-tour.yaml");
  const outHtml = path.join(tmpDir, "mcp-demo.html");
  await writeFile(
    specFile,
    YAML.stringify({
      title: "MCP Handshake Test",
      baseUrl: fixtureUrl,
      theme: "minimal-dark",
      steps: [
        {
          id: "step1",
          title: "Click new project",
          description: "Test MCP build_tour tool.",
          highlight: "#btn-new-project",
        },
        {
          id: "step2",
          title: "Enter name",
          description: "Modal opened cleanly.",
          action: { type: "click", selector: "#btn-new-project" },
          highlight: "#project-name-input",
        },
      ],
    }),
    "utf8"
  );

  const child = spawn(process.execPath, [binPath, "--mcp"], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  let stdoutBuf = "";
  let stderrBuf = "";
  const pending = new Map();
  let nextId = 1;

  child.stderr.on("data", (chunk) => {
    stderrBuf += chunk.toString("utf8");
  });
  child.stdout.on("data", (chunk) => {
    stdoutBuf += chunk.toString("utf8");
    const lines = stdoutBuf.split("\n");
    stdoutBuf = lines.pop() || "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const msg = JSON.parse(line); // Fails immediately if stdout is corrupted
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
      setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          reject(new Error(`Timeout waiting for ${method}`));
        }
      }, 25000);
    });
  }

  try {
    const init = await send("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "clicktour-selftest", version: "1.0.0" },
    });
    assert.equal(init.serverInfo.name, "clicktour-mcp");
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

    const toolsRes = await send("tools/list");
    const names = toolsRes.tools.map((t) => t.name).sort();
    assert.deepEqual(names, ["build_tour", "inspect_page", "list_themes", "scaffold_embed", "validate_tour"]);

    const valRes = await send("tools/call", { name: "validate_tour", arguments: { specPath: specFile } });
    const valJson = JSON.parse(valRes.content[0].text);
    assert.equal(valJson.valid, true);
    assert.equal(valJson.stepCount, 2);

    const listRes = await send("tools/call", { name: "list_themes", arguments: {} });
    const listJson = JSON.parse(listRes.content[0].text);
    assert.equal(listJson.free.length, 2);

    const buildRes = await send("tools/call", {
      name: "build_tour",
      arguments: { specPath: specFile, outputPath: outHtml },
    });
    const buildJson = JSON.parse(buildRes.content[0].text);
    assert.equal(buildJson.ok, true);
    assert.equal(buildJson.stats.missingHighlights, 0);
    const created = await readFile(outHtml, "utf8");
    assert.ok(created.includes("MCP Handshake Test"));

    console.log(`[PASS] MCP stdio JSON-RPC (5 tools, clean stdout, stderr="${stderrBuf.trim()}")`);
  } finally {
    child.kill("SIGTERM");
  }
}

async function main() {
  const fixture = await startFixtureServer();
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "clicktour-test-"));
  try {
    await testSchema();
    await testCaptureRenderAndPlayback(fixture.url, tmpDir);
    await testMcpStdio(fixture.url, tmpDir);
    console.log("\nALL CLICKTOUR-MCP TESTS PASSED");
  } finally {
    await fixture.close();
    await rm(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
