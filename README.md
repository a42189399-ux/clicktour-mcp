# clicktour-mcp

[![a42189399-ux/clicktour-mcp MCP server](https://glama.ai/mcp/servers/a42189399-ux/clicktour-mcp/badges/score.svg)](https://glama.ai/mcp/servers/a42189399-ux/clicktour-mcp)

**[Live Interactive Demo](https://a42189399-ux.github.io/clicktour-mcp/)** · **[Standalone HTML Demo](https://a42189399-ux.github.io/clicktour-mcp/demo-free.html)** · **[Pro Pack ($19 one-time)](https://whop.com/clicktour/clicktour-pro-12-director-themes-teaser-kit/)**

Turn any local or live web app URL and a short YAML flow into a **single, zero-dependency, watermark-free clickable HTML product demo** — directly from your terminal or AI coding agent (Claude Code, Cursor, Codex, OpenClaw).

Stop recording demos manually with Chrome extensions or paying $42–$50/seat/month for SaaS product-tour tools.

## Why ClickTour

- **100% local & zero server cost**: Uses your installed Chrome/Chromium via `playwright-core`. No cloud upload, no API keys, no watermarks.
- **Single-file offline HTML5**: Screenshots, pulsing hotspots, edge-aware callout cards, progress bar, keyboard nav (`←` / `→` / `Space` / `r`), autoplay, and responsive `<iframe>` resize all ship inside one portable `demo.html`.
- **AI-agent native**: Includes a stdio **MCP Server** (`5` tools) + ready-to-use Agent Skill (`skills/clicktour/SKILL.md`).
- **Two MIT themes included**: `clean-light` and `minimal-dark`.

## Quick Start (CLI)

Install or run directly from GitHub (`npm` release pending):

```bash
# Run straight from GitHub with zero global install
git clone https://github.com/a42189399-ux/clicktour-mcp.git
cd clicktour-mcp && npm install

# 1. Inspect a running web app to grab stable CSS selectors
node bin/clicktour-mcp.mjs inspect http://127.0.0.1:3000

# 2. Scaffold a starter flow spec
node bin/clicktour-mcp.mjs init tour.yaml

# 3. Validate without launching a browser
node bin/clicktour-mcp.mjs validate tour.yaml

# 4. Capture & compile into a single offline HTML file
node bin/clicktour-mcp.mjs build tour.yaml --out demo.html --theme clean-light

# 5. Generate a responsive iframe embed snippet
node bin/clicktour-mcp.mjs embed ./demo.html --title "Product Walkthrough"
```

## MCP Server Configuration

### One-Click MCP Bundle (`.mcpb`)

Download the pre-packaged, self-contained `clicktour-mcp-0.1.0.mcpb` bundle (all Node dependencies included, SHA-256 verified) directly from **[GitHub Releases](https://github.com/a42189399-ux/clicktour-mcp/releases/latest)** and install it in MCP clients that support `.mcpb` bundles.

### Manual stdio Configuration

Add to Claude Code, Cursor (`~/.cursor/mcp.json`), or any stdio MCP client:

```json
{
  "mcpServers": {
    "clicktour": {
      "command": "node",
      "args": ["/path/to/clicktour-mcp/bin/clicktour-mcp.mjs", "--mcp"]
    }
  }
}
```

### Exposed MCP Tools

| Tool | Description |
|---|---|
| `inspect_page` | Headlessly list visible interactive elements with suggested CSS selectors and viewport percentages |
| `validate_tour` | Validate a `tour.yaml`/`tour.json` file or inline object |
| `build_tour` | Run Playwright capture and emit standalone clickable `demo.html` |
| `list_themes` | List free built-in themes and any external `--theme-pack` themes |
| `scaffold_embed` | Output responsive `<iframe>` snippet with auto-resize listener |

## Try it on Glama

Before installing, you can explore the **[clicktour-mcp listing on Glama](https://glama.ai/mcp/servers/a42189399-ux/clicktour-mcp)** to:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## ClickTour Pro Pack ($19 one-time)

**[Get ClickTour Pro Pack — $19 one-time (instant zip download on Whop)](https://whop.com/clicktour/clicktour-pro-12-director-themes-teaser-kit/)**

Need director-grade presentation for landing pages, Product Hunt launches, or agency client deliverables? The optional **ClickTour Pro Pack** plugs in via `--theme-pack ./clicktour-pro` (no subscription):

- **12 director themes**: `spotlight-cinema`, `bezier-cursor`, `macos-sequoia-window`, `safari-glass-light`, `linear-obsidian`, `iphone-pro-frame`, `browser-arc-minimal`, `terminal-hacker`, `saas-editorial-warm`, `high-contrast-a11y`, `split-sidebar-guide`, `branching-chooser`
- **CSS spotlight cutout & subtle zoom-on-focus**
- **Cubic Bezier animated cursor glide & click ripple**
- **Role-based conditional branching & bilingual (`en`/`zh`) example tour**
- **Automated `.webm` teaser video + PNG hero thumbnail exporter** (zero `ffmpeg` required)
- **Commercial & client agency output license**

## Requirements

- Node.js >= 20
- Local Google Chrome / Chromium (auto-detected on macOS, Linux, Windows; override with `CLICKTOUR_CHROME_PATH`)

## License

MIT for `clicktour-mcp` core. See `LICENSE`.
