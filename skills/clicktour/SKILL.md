---
name: clicktour
description: Build zero-dependency, self-contained interactive clickable HTML product demos from any local or live web app URL using Playwright and clicktour-mcp. Use when creating landing page product tours, onboarding walkthroughs, Product Hunt embeds, or clickable documentation previews.
---

# ClickTour — Agent Workflow for Clickable Product Demos

Use `clicktour-mcp` (CLI or MCP tools) to generate a single offline HTML file with accurate DOM hotspots, edge-aware callout cards, keyboard navigation, and zero external runtime dependencies.

## Workflow

1. **Inspect the live UI first**
   - MCP tool: `inspect_page({ url })`
   - CLI: `npx clicktour-mcp inspect <url>`
   - Pick stable selectors (`[data-testid]`, `#id`, semantic `button`/`a` selectors) and keep each step focused on one clear user action.

2. **Author a concise `tour.yaml`** (4–7 steps work best)
   - Use `npx clicktour-mcp init tour.yaml` as a starting template.
   - Include `title`, `baseUrl`, `viewport` (`1280x720` default), `theme` (`clean-light` or `minimal-dark`, or a custom `--theme-pack`), and `steps[]` with `id`, `title`, `description`, optional `action`, and `highlight`.
   - Validate before capturing: `validate_tour` MCP tool or `npx clicktour-mcp validate tour.yaml`.

3. **Build the standalone HTML demo**
   - MCP tool: `build_tour({ specPath, outputPath, theme, themePackDir })`
   - CLI: `npx clicktour-mcp build tour.yaml --out demo.html --theme clean-light`
   - Check stats returned: confirm `missingHighlights === 0` so every pulsing hotspot aligns accurately with its target element.

4. **Verify & embed**
   - Open `demo.html` offline (no server or internet required) and test clicking the hotspot, `ArrowRight`, `ArrowLeft`, and `r` (restart).
   - Generate an iframe snippet with `scaffold_embed` MCP tool for landing pages, docs, or GitHub Pages.
