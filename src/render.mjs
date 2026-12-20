function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function safeDisplayHost(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol === "http:" || u.protocol === "https:") {
      return `${u.host}${u.pathname === "/" ? "" : u.pathname}`;
    }
    return "app.local/demo";
  } catch {
    return "app.local/demo";
  }
}

export function renderTourHtml(captureResult, theme) {
  const { spec, capturedSteps } = captureResult;
  const t = theme.tokens;
  const f = theme.features || {};
  const vw = spec.viewport.width;
  const vh = spec.viewport.height;
  const title = escapeHtml(spec.title);
  const subtitle = spec.subtitle ? escapeHtml(spec.subtitle) : "";
  const locales = spec.locales && spec.locales.length > 0 ? spec.locales : [];
  const defaultLocale = spec.defaultLocale || locales[0] || "en";

  const payload = {
    title: spec.title,
    subtitle: spec.subtitle || "",
    viewport: spec.viewport,
    locales,
    defaultLocale,
    cta: spec.cta || null,
    themeId: theme.id,
    chrome: theme.chrome || "none",
    features: f,
    steps: capturedSteps.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      i18n: s.i18n,
      placement: s.placement || "auto",
      branches: s.branches,
      host: safeDisplayHost(s.pageUrl),
      highlightFound: s.highlightFound,
      hotspot: s.hotspot,
      imageDataUri: s.imageDataUri,
    })),
  };

  const extraCss = theme.customCss || "";
  const chromeClass = `chrome-${theme.chrome || "none"}`;
  const layoutClass = f.sidebar ? "layout-sidebar" : "layout-stacked";
  const hudClass = f.frostedHud ? "hud-frosted" : "";
  const contrastClass = f.highContrast ? "a11y-high" : "";

  return `<!DOCTYPE html>
<html lang="${escapeHtml(defaultLocale)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>
  :root {
    --page-bg: ${t.pageBg};
    --frame-bg: ${t.frameBg};
    --frame-border: ${t.frameBorder};
    --frame-radius: ${t.frameRadius};
    --frame-shadow: ${t.frameShadow};
    --text-primary: ${t.textPrimary};
    --text-muted: ${t.textMuted};
    --accent: ${t.accent};
    --accent-hover: ${t.accentHover};
    --accent-soft: ${t.accentSoft};
    --card-bg: ${t.cardBg};
    --card-border: ${t.cardBorder};
    --card-text: ${t.cardText};
    --card-muted: ${t.cardMuted};
    --chrome-bg: ${t.chromeBarBg};
    --chrome-text: ${t.chromeBarText};
    --backdrop-dim: ${t.backdropDim || "rgba(15, 23, 42, 0.52)"};
    --btn-bg: ${t.btnBg};
    --btn-text: ${t.btnText};
    --font-family: ${t.fontFamily};
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--page-bg);
    color: var(--text-primary);
    font-family: var(--font-family);
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
  }
  .ct-root {
    max-width: 1180px;
    margin: 0 auto;
    padding: 20px 16px 28px;
  }
  .ct-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
  }
  .ct-title {
    margin: 0;
    font-size: clamp(1.1rem, 2vw, 1.45rem);
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .ct-subtitle {
    margin: 2px 0 0;
    font-size: 0.9rem;
    color: var(--text-muted);
  }
  .ct-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .ct-locale-pills {
    display: inline-flex;
    background: var(--btn-bg);
    border-radius: 999px;
    padding: 3px;
    gap: 2px;
    border: var(--card-border);
  }
  .ct-locale-btn {
    border: 0;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.78rem;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 999px;
    cursor: pointer;
    text-transform: uppercase;
  }
  .ct-locale-btn.active {
    background: var(--accent);
    color: #fff;
  }
  .ct-shell {
    display: grid;
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .ct-shell.layout-sidebar {
    grid-template-columns: minmax(220px, 270px) 1fr;
    align-items: start;
  }
  @media (max-width: 860px) {
    .ct-shell.layout-sidebar { grid-template-columns: 1fr; }
  }
  .ct-sidebar {
    background: var(--card-bg);
    border: var(--card-border);
    border-radius: var(--frame-radius);
    padding: 12px;
    box-shadow: var(--frame-shadow);
  }
  .ct-sidebar-item {
    width: 100%;
    text-align: left;
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 10px;
    margin-bottom: 6px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--card-text);
    cursor: pointer;
    font-family: inherit;
    transition: background 0.16s ease, border-color 0.16s ease;
  }
  .ct-sidebar-item:last-child { margin-bottom: 0; }
  .ct-sidebar-item:hover { background: var(--btn-bg); }
  .ct-sidebar-item.active {
    background: var(--accent-soft);
    border-color: var(--accent);
  }
  .ct-step-num {
    flex: 0 0 22px;
    height: 22px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.75rem;
    font-weight: 700;
    background: var(--btn-bg);
    color: var(--text-primary);
  }
  .ct-sidebar-item.active .ct-step-num {
    background: var(--accent);
    color: #fff;
  }
  .ct-sidebar-text strong { display: block; font-size: 0.85rem; }
  .ct-sidebar-text span { display: block; font-size: 0.75rem; color: var(--card-muted); margin-top: 2px; }

  .ct-frame {
    background: var(--frame-bg);
    border: var(--frame-border);
    border-radius: var(--frame-radius);
    box-shadow: var(--frame-shadow);
    overflow: hidden;
  }
  .ct-frame.chrome-iphone {
    max-width: 440px;
    margin: 0 auto;
    border-width: 10px;
    border-color: #18181b;
    border-radius: 42px;
  }
  .ct-iphone-notch {
    height: 24px;
    background: #18181b;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ct-iphone-pill {
    width: 92px;
    height: 16px;
    border-radius: 999px;
    background: #09090b;
  }
  .ct-chrome-bar {
    height: 36px;
    padding: 0 12px;
    background: var(--chrome-bg);
    color: var(--chrome-text);
    display: flex;
    align-items: center;
    gap: 10px;
    border-bottom: var(--card-border);
    font-size: 0.76rem;
  }
  .ct-dots { display: flex; gap: 6px; }
  .ct-dot { width: 10px; height: 10px; border-radius: 50%; }
  .ct-dot.r { background: #ff5f57; }
  .ct-dot.y { background: #febc2e; }
  .ct-dot.g { background: #28c840; }
  .ct-url-bar {
    flex: 1;
    max-width: 480px;
    margin: 0 auto;
    padding: 3px 10px;
    border-radius: 6px;
    background: rgba(128, 128, 128, 0.12);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ct-progress-track {
    width: 100%;
    height: 3px;
    background: rgba(128, 128, 128, 0.16);
    overflow: hidden;
  }
  .ct-progress-fill {
    height: 100%;
    width: 0%;
    background: var(--accent);
    transition: width 0.28s ease;
  }

  .ct-stage {
    position: relative;
    width: 100%;
    aspect-ratio: ${vw} / ${vh};
    overflow: hidden;
    background: #0f172a;
    user-select: none;
  }
  .ct-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
    transform-origin: 50% 50%;
  }
  .ct-spotlight {
    position: absolute;
    inset: 0;
    background: var(--backdrop-dim);
    pointer-events: none;
    transition: clip-path 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease;
    opacity: 0;
    z-index: 2;
  }
  .ct-hotspot {
    position: absolute;
    border: 2px solid var(--accent);
    border-radius: 8px;
    background: var(--accent-soft);
    cursor: pointer;
    z-index: 4;
    padding: 0;
    transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    box-shadow: 0 0 0 0 var(--accent-soft);
    animation: ct-pulse 2s infinite;
  }
  .ct-hotspot:hover { background: rgba(79, 70, 229, 0.24); }
  .ct-hotspot:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
  .ct-hotspot-dot {
    position: absolute;
    right: -10px;
    top: -10px;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--accent);
    color: #fff;
    font-size: 0.7rem;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
  }
  @keyframes ct-pulse {
    0% { box-shadow: 0 0 0 0 var(--accent-soft); }
    70% { box-shadow: 0 0 0 12px rgba(79, 70, 229, 0); }
    100% { box-shadow: 0 0 0 0 rgba(79, 70, 229, 0); }
  }

  .ct-cursor {
    position: absolute;
    width: 26px;
    height: 26px;
    z-index: 6;
    pointer-events: none;
    transform: translate(-4px, -3px);
    opacity: 0;
    filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.38));
  }
  .ct-ripple {
    position: absolute;
    width: 14px;
    height: 14px;
    margin-left: -7px;
    margin-top: -7px;
    border-radius: 999px;
    border: 2px solid var(--accent);
    pointer-events: none;
    z-index: 5;
    opacity: 0;
  }
  .ct-ripple.play {
    animation: ct-ripple-anim 0.55s ease-out forwards;
  }
  @keyframes ct-ripple-anim {
    0% { opacity: 0.95; transform: scale(0.5); }
    100% { opacity: 0; transform: scale(3.4); }
  }

  .ct-callout {
    position: absolute;
    z-index: 7;
    width: min(310px, 82%);
    padding: 13px 15px;
    border-radius: 12px;
    background: var(--card-bg);
    border: var(--card-border);
    color: var(--card-text);
    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.24);
    transition: left 0.28s ease, top 0.28s ease, opacity 0.2s ease;
  }
  .hud-frosted .ct-callout {
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }
  .ct-callout-eyebrow {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent);
    margin-bottom: 4px;
  }
  .ct-callout-title {
    margin: 0 0 4px;
    font-size: 0.95rem;
    font-weight: 700;
  }
  .ct-callout-desc {
    margin: 0;
    font-size: 0.83rem;
    color: var(--card-muted);
  }
  .ct-branches {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 10px;
  }
  .ct-branch-btn {
    width: 100%;
    text-align: left;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--accent);
    background: var(--accent-soft);
    color: var(--card-text);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.15s ease;
  }
  .ct-branch-btn:hover { background: var(--accent); color: #fff; }
  .ct-callout-footer {
    margin-top: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .ct-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 14px;
    background: var(--card-bg);
    border-top: var(--card-border);
  }
  .ct-btn-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .ct-btn {
    border: var(--card-border);
    background: var(--btn-bg);
    color: var(--btn-text);
    border-radius: 8px;
    padding: 6px 12px;
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .ct-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .ct-btn-primary {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
  }
  .ct-btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
  .ct-counter {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--text-muted);
    padding: 0 6px;
  }
  .a11y-high .ct-hotspot { border-width: 4px; border-style: solid; }
  .a11y-high .ct-callout { border-width: 3px; }
  @media (max-width: 600px) {
    .ct-callout {
      position: static;
      width: 100%;
      border-radius: 0;
      border-left: 0;
      border-right: 0;
      box-shadow: none;
    }
  }
${extraCss}
</style>
</head>
<body class="${chromeClass} ${hudClass} ${contrastClass}">
  <main class="ct-root" id="ct-root">
    <header class="ct-header">
      <div>
        <h1 class="ct-title">${title}</h1>
        ${subtitle ? `<p class="ct-subtitle">${subtitle}</p>` : ""}
      </div>
      <div class="ct-header-actions">
        ${locales.length > 1 ? `<div class="ct-locale-pills" id="ct-locales" role="group" aria-label="Language"></div>` : ""}
        ${spec.cta ? `<a class="ct-btn ct-btn-primary" href="${escapeHtml(spec.cta.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(spec.cta.label)}</a>` : ""}
      </div>
    </header>

    <section class="ct-shell ${layoutClass}">
      ${f.sidebar ? `<aside class="ct-sidebar" id="ct-sidebar" aria-label="Tour steps"></aside>` : ""}
      <div class="ct-frame ${chromeClass}">
        ${theme.chrome === "iphone" ? `<div class="ct-iphone-notch"><div class="ct-iphone-pill"></div></div>` : ""}
        ${theme.chrome === "macos" || theme.chrome === "safari" || theme.chrome === "arc" || theme.chrome === "terminal"
          ? `<div class="ct-chrome-bar"><div class="ct-dots"><span class="ct-dot r"></span><span class="ct-dot y"></span><span class="ct-dot g"></span></div><div class="ct-url-bar" id="ct-url-bar">app.local</div></div>`
          : ""}
        <div class="ct-progress-track"><div class="ct-progress-fill" id="ct-progress"></div></div>

        <div class="ct-stage" id="ct-stage">
          <img class="ct-img" id="ct-img" alt="Tour step screenshot" draggable="false" />
          <div class="ct-spotlight" id="ct-spotlight"></div>
          <button type="button" class="ct-hotspot" id="ct-hotspot" aria-label="Next step">
            <span class="ct-hotspot-dot" id="ct-hotspot-dot">1</span>
          </button>
          <div class="ct-ripple" id="ct-ripple"></div>
          <svg class="ct-cursor" id="ct-cursor" viewBox="0 0 28 28" aria-hidden="true">
            <path d="M4 3L24 14L14.5 16.5L11 25L4 3Z" fill="#0f172a" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
          </svg>
          <div class="ct-callout" id="ct-callout" role="region" aria-live="polite">
            <div class="ct-callout-eyebrow" id="ct-eyebrow">STEP 1</div>
            <h2 class="ct-callout-title" id="ct-step-title"></h2>
            <p class="ct-callout-desc" id="ct-step-desc"></p>
            <div class="ct-branches" id="ct-branches"></div>
            <div class="ct-callout-footer">
              <button type="button" class="ct-btn" id="ct-card-prev">Back</button>
              <button type="button" class="ct-btn ct-btn-primary" id="ct-card-next">Next</button>
            </div>
          </div>
        </div>

        <footer class="ct-controls">
          <div class="ct-btn-group">
            <button type="button" class="ct-btn" id="ct-prev">Prev</button>
            <button type="button" class="ct-btn ct-btn-primary" id="ct-next">Next</button>
            <span class="ct-counter" id="ct-counter">1 / 1</span>
          </div>
          <div class="ct-btn-group">
            <button type="button" class="ct-btn" id="ct-autoplay">Auto Play</button>
            <button type="button" class="ct-btn" id="ct-restart">Restart</button>
            <button type="button" class="ct-btn" id="ct-fullscreen">Fullscreen</button>
          </div>
        </footer>
      </div>
    </section>
  </main>

<script>
(() => {
  const DATA = ${safeJsonForScript(payload)};
  const steps = DATA.steps;
  const total = steps.length;
  let current = 0;
  let locale = DATA.defaultLocale || "en";
  let autoTimer = null;
  let lastCursorPos = { x: 20, y: 20 };

  const elImg = document.getElementById("ct-img");
  const elStage = document.getElementById("ct-stage");
  const elSpotlight = document.getElementById("ct-spotlight");
  const elHotspot = document.getElementById("ct-hotspot");
  const elHotspotDot = document.getElementById("ct-hotspot-dot");
  const elCursor = document.getElementById("ct-cursor");
  const elRipple = document.getElementById("ct-ripple");
  const elCallout = document.getElementById("ct-callout");
  const elEyebrow = document.getElementById("ct-eyebrow");
  const elTitle = document.getElementById("ct-step-title");
  const elDesc = document.getElementById("ct-step-desc");
  const elBranches = document.getElementById("ct-branches");
  const elProgress = document.getElementById("ct-progress");
  const elCounter = document.getElementById("ct-counter");
  const elUrlBar = document.getElementById("ct-url-bar");
  const elSidebar = document.getElementById("ct-sidebar");
  const elLocales = document.getElementById("ct-locales");
  const btnPrev = document.getElementById("ct-prev");
  const btnNext = document.getElementById("ct-next");
  const btnCardPrev = document.getElementById("ct-card-prev");
  const btnCardNext = document.getElementById("ct-card-next");
  const btnAuto = document.getElementById("ct-autoplay");
  const btnRestart = document.getElementById("ct-restart");
  const btnFs = document.getElementById("ct-fullscreen");

  function getText(step) {
    if (step.i18n && step.i18n[locale]) {
      return step.i18n[locale];
    }
    return { title: step.title, description: step.description };
  }

  function stepIndexById(id) {
    return steps.findIndex((s) => s.id === id);
  }

  function postResize() {
    if (window.parent && window.parent !== window) {
      const h = document.getElementById("ct-root").scrollHeight;
      window.parent.postMessage({ type: "clicktour:resize", height: h }, "*");
    }
  }

  function renderLocales() {
    if (!elLocales || !DATA.locales.length) return;
    elLocales.innerHTML = "";
    DATA.locales.forEach((loc) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ct-locale-btn" + (loc === locale ? " active" : "");
      b.textContent = loc;
      b.addEventListener("click", () => {
        locale = loc;
        document.documentElement.lang = loc;
        renderLocales();
        renderSidebar();
        renderStep(current, false);
      });
      elLocales.appendChild(b);
    });
  }

  function renderSidebar() {
    if (!elSidebar) return;
    elSidebar.innerHTML = "";
    steps.forEach((s, idx) => {
      const txt = getText(s);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ct-sidebar-item" + (idx === current ? " active" : "");
      const num = document.createElement("span");
      num.className = "ct-step-num";
      num.textContent = String(idx + 1);
      const wrap = document.createElement("span");
      wrap.className = "ct-sidebar-text";
      const strong = document.createElement("strong");
      strong.textContent = txt.title;
      const span = document.createElement("span");
      span.textContent = txt.description.slice(0, 68);
      wrap.appendChild(strong);
      wrap.appendChild(span);
      b.appendChild(num);
      b.appendChild(wrap);
      b.addEventListener("click", () => goTo(idx));
      elSidebar.appendChild(b);
    });
  }

  function animateBezierCursor(targetX, targetY) {
    if (!DATA.features.bezierCursor || !elCursor) {
      elCursor.style.opacity = "0";
      return;
    }
    const sx = lastCursorPos.x;
    const sy = lastCursorPos.y;
    const cx1 = sx + (targetX - sx) * 0.25;
    const cy1 = sy - Math.min(14, Math.abs(targetX - sx) * 0.22);
    const cx2 = sx + (targetX - sx) * 0.78;
    const cy2 = targetY + Math.min(10, Math.abs(targetY - sy) * 0.18);
    elCursor.style.opacity = "1";
    const start = performance.now();
    const dur = 520;
    function frame(now) {
      const p = Math.min(1, (now - start) / dur);
      const u = 1 - p;
      const t = 1 - Math.pow(1 - p, 3);
      const x = u*u*u*sx + 3*u*u*t*cx1 + 3*u*t*t*cx2 + t*t*t*targetX;
      const y = u*u*u*sy + 3*u*u*t*cy1 + 3*u*t*t*cy2 + t*t*t*targetY;
      elCursor.style.left = x + "%";
      elCursor.style.top = y + "%";
      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        lastCursorPos = { x: targetX, y: targetY };
        if (DATA.features.clickRipple && elRipple) {
          elRipple.style.left = targetX + "%";
          elRipple.style.top = targetY + "%";
          elRipple.classList.remove("play");
          void elRipple.offsetWidth;
          elRipple.classList.add("play");
        }
      }
    }
    requestAnimationFrame(frame);
  }

  function positionCallout(hotspot, placement) {
    if (window.innerWidth <= 600) {
      elCallout.style.left = "";
      elCallout.style.top = "";
      return;
    }
    const stageRect = elStage.getBoundingClientRect();
    const cardW = Math.min(310, Math.max(220, stageRect.width * 0.34));
    elCallout.style.width = cardW + "px";
    const cardH = elCallout.offsetHeight || 150;
    const margin = 16;

    if (!hotspot) {
      elCallout.style.left = Math.max(margin, (stageRect.width - cardW) / 2) + "px";
      elCallout.style.top = Math.max(margin, stageRect.height - cardH - margin - 8) + "px";
      return;
    }

    const hx = (hotspot.xPct / 100) * stageRect.width;
    const hy = (hotspot.yPct / 100) * stageRect.height;
    const hw = (hotspot.wPct / 100) * stageRect.width;
    const hh = (hotspot.hPct / 100) * stageRect.height;

    let chosen = placement || "auto";
    if (chosen === "auto") {
      if (stageRect.height - (hy + hh) > cardH + margin + 10) chosen = "bottom";
      else if (hy > cardH + margin + 10) chosen = "top";
      else if (stageRect.width - (hx + hw) > cardW + margin + 10) chosen = "right";
      else chosen = "left";
    }

    let left = margin;
    let top = margin;
    if (chosen === "bottom") {
      left = hx + hw / 2 - cardW / 2;
      top = hy + hh + 14;
    } else if (chosen === "top") {
      left = hx + hw / 2 - cardW / 2;
      top = hy - cardH - 14;
    } else if (chosen === "right") {
      left = hx + hw + 14;
      top = hy + hh / 2 - cardH / 2;
    } else {
      left = hx - cardW - 14;
      top = hy + hh / 2 - cardH / 2;
    }

    left = Math.max(margin, Math.min(stageRect.width - cardW - margin, left));
    top = Math.max(margin, Math.min(stageRect.height - cardH - margin, top));
    elCallout.style.left = Math.round(left) + "px";
    elCallout.style.top = Math.round(top) + "px";
  }

  function renderStep(idx, animateCursor = true) {
    current = Math.max(0, Math.min(total - 1, idx));
    const step = steps[current];
    const txt = getText(step);

    elImg.src = step.imageDataUri;
    elImg.alt = txt.title;
    if (elUrlBar) elUrlBar.textContent = step.host;

    elEyebrow.textContent = "STEP " + (current + 1) + " / " + total;
    elTitle.textContent = txt.title;
    elDesc.textContent = txt.description;
    elCounter.textContent = (current + 1) + " / " + total;
    elProgress.style.width = ((current + 1) / total * 100).toFixed(2) + "%";

    const isFirst = current === 0;
    const isLast = current === total - 1;
    btnPrev.disabled = isFirst;
    btnCardPrev.disabled = isFirst;
    btnNext.textContent = isLast ? "Restart" : "Next";
    btnCardNext.textContent = isLast ? "Done" : "Next";

    elBranches.innerHTML = "";
    if (step.branches && step.branches.length > 0) {
      step.branches.forEach((br) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ct-branch-btn";
        b.textContent = "→ " + br.label;
        b.addEventListener("click", () => {
          const targetIdx = stepIndexById(br.targetStepId);
          if (targetIdx >= 0) goTo(targetIdx);
        });
        elBranches.appendChild(b);
      });
    }

    if (step.hotspot) {
      const h = step.hotspot;
      elHotspot.style.display = "block";
      elHotspot.style.left = h.xPct + "%";
      elHotspot.style.top = h.yPct + "%";
      elHotspot.style.width = Math.max(2.5, h.wPct) + "%";
      elHotspot.style.height = Math.max(3.5, h.hPct) + "%";
      elHotspotDot.textContent = String(current + 1);
      elHotspot.setAttribute("aria-label", txt.title + " - click to continue");

      if (DATA.features.spotlight) {
        const x1 = Math.max(0, h.xPct - 0.6);
        const y1 = Math.max(0, h.yPct - 0.8);
        const x2 = Math.min(100, h.xPct + h.wPct + 0.6);
        const y2 = Math.min(100, h.yPct + h.hPct + 0.8);
        elSpotlight.style.opacity = "1";
        elSpotlight.style.clipPath =
          "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, " +
          x1 + "% " + y1 + "%, " +
          x1 + "% " + y2 + "%, " +
          x2 + "% " + y2 + "%, " +
          x2 + "% " + y1 + "%, " +
          x1 + "% " + y1 + "%)";
      } else {
        elSpotlight.style.opacity = "0";
      }

      if (DATA.features.zoomOnFocus) {
        elImg.style.transformOrigin = h.cxPct + "% " + h.cyPct + "%";
        elImg.style.transform = "scale(1.035)";
      } else {
        elImg.style.transform = "scale(1)";
      }

      if (animateCursor) {
        animateBezierCursor(h.cxPct, h.cyPct);
      }
    } else {
      elHotspot.style.display = "none";
      elSpotlight.style.opacity = "0";
      elImg.style.transform = "scale(1)";
      elCursor.style.opacity = "0";
    }

    renderSidebar();
    positionCallout(step.hotspot, step.placement);
    if (history && history.replaceState) {
      history.replaceState(null, "", "#step=" + (current + 1));
    }
    postResize();
  }

  function goTo(idx) {
    renderStep(idx, true);
  }

  function nextStep() {
    if (current < total - 1) goTo(current + 1);
    else goTo(0);
  }

  function prevStep() {
    if (current > 0) goTo(current - 1);
  }

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
      btnAuto.textContent = "Auto Play";
    }
  }

  btnNext.addEventListener("click", () => { stopAuto(); nextStep(); });
  btnCardNext.addEventListener("click", () => { stopAuto(); nextStep(); });
  btnPrev.addEventListener("click", () => { stopAuto(); prevStep(); });
  btnCardPrev.addEventListener("click", () => { stopAuto(); prevStep(); });
  elHotspot.addEventListener("click", () => { stopAuto(); nextStep(); });
  btnRestart.addEventListener("click", () => { stopAuto(); goTo(0); });
  btnAuto.addEventListener("click", () => {
    if (autoTimer) {
      stopAuto();
    } else {
      btnAuto.textContent = "Pause";
      autoTimer = setInterval(() => {
        if (current >= total - 1) { stopAuto(); return; }
        nextStep();
      }, 2800);
    }
  });
  btnFs.addEventListener("click", () => {
    const target = document.getElementById("ct-root");
    if (!document.fullscreenElement && target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      stopAuto();
      nextStep();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stopAuto();
      prevStep();
    } else if (e.key === "r" || e.key === "R") {
      stopAuto();
      goTo(0);
    }
  });

  window.addEventListener("resize", () => positionCallout(steps[current].hotspot, steps[current].placement));

  const hashMatch = location.hash.match(/step=(\d+)/);
  if (hashMatch) {
    const parsed = parseInt(hashMatch[1], 10) - 1;
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed < total) {
      current = parsed;
    }
  }

  renderLocales();
  renderStep(current, true);
  // Expose lightweight hook for automated verification and teaser export
  window.__CLICKTOUR__ = { goTo, nextStep, prevStep, getState: () => ({ current, total, locale, themeId: DATA.themeId }) };
})();
</script>
</body>
</html>
`;
}
