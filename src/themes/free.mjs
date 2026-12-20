import path from "node:path";
import { pathToFileURL } from "node:url";

export const FREE_THEMES = {
  "clean-light": {
    id: "clean-light",
    name: "Clean Light",
    tier: "free",
    description: "Crisp neutral light canvas with subtle border, accessible contrast, and pulsing indigo hotspot.",
    chrome: "none",
    features: {
      spotlight: false,
      bezierCursor: false,
      sidebar: false,
      branchChooser: false,
      frostedHud: false,
      highContrast: false,
      zoomOnFocus: false,
      clickRipple: false,
    },
    tokens: {
      pageBg: "#f6f7f9",
      frameBg: "#ffffff",
      frameBorder: "1px solid #e2e6ec",
      frameRadius: "14px",
      frameShadow: "0 18px 48px rgba(15, 23, 42, 0.08)",
      textPrimary: "#0f172a",
      textMuted: "#475569",
      accent: "#4f46e5",
      accentHover: "#4338ca",
      accentSoft: "rgba(79, 70, 229, 0.14)",
      cardBg: "#ffffff",
      cardBorder: "1px solid #dbe1ea",
      cardText: "#0f172a",
      cardMuted: "#475569",
      chromeBarBg: "#f1f5f9",
      chromeBarText: "#475569",
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif',
      backdropDim: "rgba(15, 23, 42, 0.0)",
      btnBg: "#f1f5f9",
      btnText: "#0f172a",
    },
  },
  "minimal-dark": {
    id: "minimal-dark",
    name: "Minimal Dark",
    tier: "free",
    description: "Focused dark-room frame with crisp hairline edge and electric cyan interactive pulse.",
    chrome: "none",
    features: {
      spotlight: false,
      bezierCursor: false,
      sidebar: false,
      branchChooser: false,
      frostedHud: false,
      highContrast: false,
      zoomOnFocus: false,
      clickRipple: false,
    },
    tokens: {
      pageBg: "#0b0f17",
      frameBg: "#111827",
      frameBorder: "1px solid #263043",
      frameRadius: "14px",
      frameShadow: "0 22px 60px rgba(0, 0, 0, 0.55)",
      textPrimary: "#f8fafc",
      textMuted: "#94a3b8",
      accent: "#38bdf8",
      accentHover: "#0ea5e9",
      accentSoft: "rgba(56, 189, 248, 0.18)",
      cardBg: "#111827",
      cardBorder: "1px solid #334155",
      cardText: "#f8fafc",
      cardMuted: "#cbd5e1",
      chromeBarBg: "#0f172a",
      chromeBarText: "#94a3b8",
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif',
      backdropDim: "rgba(0, 0, 0, 0.0)",
      btnBg: "#1e293b",
      btnText: "#f8fafc",
    },
  },
};

export async function loadThemePack(themePackDir) {
  const dir = themePackDir || process.env.CLICKTOUR_THEME_PACK;
  if (!dir) return {};
  const entry = path.resolve(dir, "index.mjs");
  const mod = await import(pathToFileURL(entry).href);
  if (typeof mod.getThemes === "function") {
    return mod.getThemes();
  }
  if (mod.themes && typeof mod.themes === "object") {
    return mod.themes;
  }
  throw new Error(`Invalid theme pack at ${entry}: expected exported "themes" object or "getThemes()" function`);
}

export async function listAllThemes(themePackDir) {
  const packThemes = await loadThemePack(themePackDir);
  return {
    free: Object.values(FREE_THEMES),
    pack: Object.values(packThemes),
  };
}

export async function loadTheme(themeName, themePackDir) {
  const id = themeName || "clean-light";
  if (FREE_THEMES[id]) {
    return FREE_THEMES[id];
  }
  const packThemes = await loadThemePack(themePackDir);
  if (packThemes[id]) {
    return packThemes[id];
  }
  const available = [...Object.keys(FREE_THEMES), ...Object.keys(packThemes)].join(", ");
  throw new Error(
    `Unknown theme "${id}". Available themes: ${available}. (For Pro themes, pass --theme-pack <dir> or set CLICKTOUR_THEME_PACK.)`
  );
}
