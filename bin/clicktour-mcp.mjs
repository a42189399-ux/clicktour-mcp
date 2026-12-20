#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { captureTour, inspectPage } from "../src/capture.mjs";
import { buildEmbedSnippet, startMcpServer } from "../src/mcp-server.mjs";
import { renderTourHtml } from "../src/render.mjs";
import { parseTourFile } from "../src/schema.mjs";
import { listAllThemes, loadTheme } from "../src/themes/free.mjs";

const SAMPLE_YAML = `title: "My Product — Interactive Walkthrough"
subtitle: "Click pulsing hotspots or use arrow keys to explore."
baseUrl: "http://127.0.0.1:3000"
viewport:
  width: 1280
  height: 720
theme: "clean-light"
imageFormat: "jpeg"
imageQuality: 86
steps:
  - id: welcome
    title: "Start from the dashboard"
    description: "Click Create Project to open your first workspace."
    highlight: "button.create-project"
    placement: "auto"
  - id: configure
    title: "Name and save"
    description: "Fill in a project name and publish live in seconds."
    action:
      type: "click"
      selector: "button.create-project"
    highlight: "input[name='projectName']"
    placement: "bottom"
`;

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else {
      positionals.push(a);
    }
  }
  return { positionals, flags };
}

function printHelp() {
  process.stdout.write(`clicktour-mcp — Self-contained interactive product demos from Playwright + MCP

Usage:
  clicktour-mcp --mcp                                Start stdio MCP server
  clicktour-mcp init [tour.yaml]                     Write a starter tour.yaml
  clicktour-mcp validate <tour.yaml|tour.json>       Validate spec without launching browser
  clicktour-mcp inspect <url> [--limit 25]           Extract visible interactive selectors as JSON
  clicktour-mcp build <file> [--out demo.html]       Capture & export standalone HTML demo
                             [--theme clean-light]
                             [--theme-pack <dir>]
  clicktour-mcp themes [--theme-pack <dir>]          List available themes
  clicktour-mcp embed <demoUrl> [--title "..."]      Print responsive iframe embed snippet
`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    printHelp();
    return;
  }

  const { positionals, flags } = parseArgs(argv);
  const cmd = positionals[0];

  if (flags.mcp || cmd === "mcp") {
    await startMcpServer();
    return;
  }

  if (cmd === "init") {
    const out = path.resolve(positionals[1] || "tour.yaml");
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, SAMPLE_YAML, "utf8");
    process.stdout.write(`Created starter spec: ${out}\n`);
    return;
  }

  if (cmd === "validate") {
    const file = positionals[1];
    if (!file) throw new Error("Missing tour spec file path.");
    const { spec } = await parseTourFile(file);
    process.stdout.write(
      JSON.stringify(
        {
          valid: true,
          title: spec.title,
          theme: spec.theme,
          stepCount: spec.steps.length,
          locales: spec.locales || [],
        },
        null,
        2
      ) + "\n"
    );
    return;
  }

  if (cmd === "inspect") {
    const url = positionals[1];
    if (!url) throw new Error("Missing target URL.");
    const res = await inspectPage(url, {
      limit: flags.limit ? Number(flags.limit) : 25,
      viewport: {
        width: flags.width ? Number(flags.width) : 1280,
        height: flags.height ? Number(flags.height) : 720,
      },
    });
    process.stdout.write(JSON.stringify(res, null, 2) + "\n");
    return;
  }

  if (cmd === "themes") {
    const catalog = await listAllThemes(flags["theme-pack"]);
    const out = {
      free: catalog.free.map((t) => ({ id: t.id, name: t.name, description: t.description })),
      pack: catalog.pack.map((t) => ({ id: t.id, name: t.name, description: t.description })),
    };
    process.stdout.write(JSON.stringify(out, null, 2) + "\n");
    return;
  }

  if (cmd === "embed") {
    const demoUrl = positionals[1] || "./demo.html";
    process.stdout.write(buildEmbedSnippet({ demoUrl, title: flags.title, height: flags.height }) + "\n");
    return;
  }

  if (cmd === "build") {
    const file = positionals[1];
    if (!file) throw new Error("Missing tour spec file path.");
    const { spec } = await parseTourFile(file);
    const theme = await loadTheme(flags.theme || spec.theme, flags["theme-pack"]);
    const capture = await captureTour(spec);
    const html = renderTourHtml(capture, theme);
    const out = path.resolve(flags.out || "demo.html");
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, html, "utf8");
    process.stdout.write(
      JSON.stringify(
        {
          ok: true,
          outputPath: out,
          bytes: Buffer.byteLength(html, "utf8"),
          theme: theme.id,
          stats: capture.stats,
        },
        null,
        2
      ) + "\n"
    );
    return;
  }

  throw new Error(`Unknown command "${cmd}". Run clicktour-mcp --help for usage.`);
}

main().catch((err) => {
  console.error(`[clicktour-mcp] error: ${err.message}`);
  process.exit(1);
});
