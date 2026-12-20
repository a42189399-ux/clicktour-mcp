import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { captureTour, inspectPage } from "./capture.mjs";
import { renderTourHtml } from "./render.mjs";
import { parseTourFile, validateTourSpec } from "./schema.mjs";
import { listAllThemes, loadTheme } from "./themes/free.mjs";

function okJson(data) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

function errText(message) {
  return {
    isError: true,
    content: [{ type: "text", text: message }],
  };
}

export function buildEmbedSnippet({ demoUrl, title = "Interactive product tour", height = 680 }) {
  const safeUrl = String(demoUrl || "./demo.html").replace(/"/g, "&quot;");
  const safeTitle = String(title).replace(/"/g, "&quot;");
  const safeHeight = Number.isFinite(Number(height)) ? Number(height) : 680;
  return `<iframe
  src="${safeUrl}"
  title="${safeTitle}"
  style="width:100%;max-width:1180px;height:${safeHeight}px;border:0;border-radius:14px;overflow:hidden;display:block;margin:0 auto;"
  loading="lazy"
  allow="fullscreen"
></iframe>
<script>
  window.addEventListener("message", function (e) {
    if (e.data && e.data.type === "clicktour:resize" && e.data.height > 120) {
      var frames = document.querySelectorAll('iframe[src="${safeUrl}"]');
      frames.forEach(function (f) { f.style.height = e.data.height + "px"; });
    }
  });
</script>`;
}

export async function startMcpServer() {
  const server = new McpServer({
    name: "clicktour-mcp",
    version: "0.1.0",
  });

  server.tool(
    "inspect_page",
    "Inspect a live or local web app URL headlessly with Playwright and return visible interactive elements with suggested CSS selectors and viewport percentages.",
    {
      url: z.string().url().describe("Target http(s) or file URL to inspect."),
      limit: z.number().int().min(1).max(60).optional().describe("Maximum elements to return (default 25)."),
      width: z.number().int().min(320).max(2560).optional().describe("Viewport width (default 1280)."),
      height: z.number().int().min(320).max(2560).optional().describe("Viewport height (default 720)."),
    },
    async ({ url, limit, width, height }) => {
      try {
        const result = await inspectPage(url, {
          limit: limit || 25,
          viewport: { width: width || 1280, height: height || 720 },
        });
        return okJson(result);
      } catch (err) {
        return errText(`inspect_page failed: ${err.message}`);
      }
    }
  );

  server.tool(
    "validate_tour",
    "Validate a ClickTour YAML/JSON spec file path or inline tour object without launching a browser.",
    {
      specPath: z.string().optional().describe("Path to tour.yaml or tour.json file."),
      spec: z.record(z.any()).optional().describe("Inline tour spec object (alternative to specPath)."),
    },
    async ({ specPath, spec }) => {
      try {
        let validated;
        if (specPath) {
          ({ spec: validated } = await parseTourFile(specPath));
        } else if (spec) {
          validated = validateTourSpec(spec);
        } else {
          return errText("Provide either specPath or inline spec.");
        }
        return okJson({
          valid: true,
          title: validated.title,
          theme: validated.theme,
          stepCount: validated.steps.length,
          stepIds: validated.steps.map((s) => s.id),
          locales: validated.locales || [],
        });
      } catch (err) {
        return errText(err.message);
      }
    }
  );

  server.tool(
    "build_tour",
    "Capture every step of a ClickTour YAML/JSON spec via headless Playwright and export a single self-contained, watermark-free clickable HTML file.",
    {
      specPath: z.string().min(1).describe("Path to tour.yaml or tour.json file."),
      outputPath: z.string().optional().describe("Output HTML path (default: ./demo.html)."),
      theme: z.string().optional().describe("Theme id (overrides spec.theme)."),
      themePackDir: z.string().optional().describe("Optional external Pro/custom theme pack directory."),
    },
    async ({ specPath, outputPath, theme, themePackDir }) => {
      try {
        const { spec } = await parseTourFile(specPath);
        const chosenTheme = await loadTheme(theme || spec.theme, themePackDir);
        const capture = await captureTour(spec);
        const html = renderTourHtml(capture, chosenTheme);
        const out = path.resolve(outputPath || "./demo.html");
        await mkdir(path.dirname(out), { recursive: true });
        await writeFile(out, html, "utf8");
        return okJson({
          ok: true,
          outputPath: out,
          bytes: Buffer.byteLength(html, "utf8"),
          theme: chosenTheme.id,
          stats: capture.stats,
        });
      } catch (err) {
        return errText(`build_tour failed: ${err.message}`);
      }
    }
  );

  server.tool(
    "list_themes",
    "List built-in MIT free themes and any themes exposed by an optional themePackDir.",
    {
      themePackDir: z.string().optional().describe("Optional path to an external ClickTour theme pack directory."),
    },
    async ({ themePackDir }) => {
      try {
        const catalog = await listAllThemes(themePackDir);
        const summarize = (t) => ({ id: t.id, name: t.name, tier: t.tier, chrome: t.chrome, description: t.description });
        return okJson({
          free: catalog.free.map(summarize),
          pack: catalog.pack.map(summarize),
        });
      } catch (err) {
        return errText(`list_themes failed: ${err.message}`);
      }
    }
  );

  server.tool(
    "scaffold_embed",
    "Generate a responsive iframe embed snippet (with auto-resize postMessage listener) for any hosted ClickTour demo.html.",
    {
      demoUrl: z.string().min(1).describe("Relative or public URL of demo.html."),
      title: z.string().optional().describe("Accessible iframe title."),
      height: z.number().int().min(200).max(2000).optional().describe("Fallback iframe height in px (default 680)."),
    },
    async ({ demoUrl, title, height }) => {
      return okJson({ html: buildEmbedSnippet({ demoUrl, title, height }) });
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[clicktour-mcp] stdio server ready");
}
