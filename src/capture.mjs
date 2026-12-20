import { launchHeadlessBrowser } from "./browser.mjs";

function resolveStepUrl(stepUrl, baseUrl) {
  if (!stepUrl) return null;
  if (/^https?:\/\//i.test(stepUrl) || stepUrl.startsWith("file://")) {
    return stepUrl;
  }
  if (baseUrl) {
    return new URL(stepUrl, baseUrl).toString();
  }
  return stepUrl;
}

function clampPct(n) {
  return Math.round(Math.max(0, Math.min(100, n)) * 100) / 100;
}

export async function inspectPage(url, options = {}) {
  const viewport = options.viewport || { width: 1280, height: 720 };
  const limit = Math.min(Math.max(options.limit || 25, 1), 60);
  const browser = await launchHeadlessBrowser();
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForTimeout(250);

    const info = await page.evaluate((maxItems) => {
      function suggestSelector(el) {
        if (el.getAttribute("data-testid")) {
          return `[data-testid="${el.getAttribute("data-testid")}"]`;
        }
        if (el.id && /^[a-zA-Z][\w-]*$/.test(el.id)) {
          return `#${el.id}`;
        }
        if (el.getAttribute("name")) {
          return `${el.tagName.toLowerCase()}[name="${el.getAttribute("name")}"]`;
        }
        const aria = el.getAttribute("aria-label");
        if (aria && aria.length < 40) {
          return `${el.tagName.toLowerCase()}[aria-label="${aria.replace(/"/g, '\\"')}"]`;
        }
        const cls = Array.from(el.classList || [])
          .filter((c) => /^[a-zA-Z][\w-]{1,30}$/.test(c))
          .slice(0, 2);
        if (cls.length) {
          return `${el.tagName.toLowerCase()}.${cls.join(".")}`;
        }
        return el.tagName.toLowerCase();
      }

      const nodes = Array.from(
        document.querySelectorAll(
          'button, a[href], input, select, textarea, [role="button"], [role="tab"], [data-testid], h1, h2'
        )
      );
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const items = [];
      const seenSelectors = new Set();

      for (const el of nodes) {
        const rect = el.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8) continue;
        if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) continue;
        const style = window.getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) {
          continue;
        }
        const selector = suggestSelector(el);
        const text = (el.innerText || el.getAttribute("placeholder") || el.getAttribute("aria-label") || "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 70);
        const dedupeKey = `${selector}::${text}`;
        if (seenSelectors.has(dedupeKey)) continue;
        seenSelectors.add(dedupeKey);
        items.push({
          tag: el.tagName.toLowerCase(),
          selector,
          text,
          box: {
            xPct: Math.round((rect.left / vw) * 10000) / 100,
            yPct: Math.round((rect.top / vh) * 10000) / 100,
            wPct: Math.round((rect.width / vw) * 10000) / 100,
            hPct: Math.round((rect.height / vh) * 10000) / 100,
          },
        });
        if (items.length >= maxItems) break;
      }
      return {
        title: document.title,
        url: location.href,
        viewport: { width: vw, height: vh },
        elements: items,
      };
    }, limit);

    return info;
  } finally {
    await browser.close();
  }
}

export async function captureTour(spec, options = {}) {
  const startMs = Date.now();
  const browser = await launchHeadlessBrowser();
  const capturedSteps = [];
  let matchedHighlights = 0;
  let missingHighlights = 0;

  try {
    const context = await browser.newContext({
      viewport: spec.viewport,
      deviceScaleFactor: options.deviceScaleFactor || 1,
    });
    const page = await context.newPage();

    if (spec.baseUrl) {
      await page.goto(spec.baseUrl, { waitUntil: "domcontentloaded", timeout: 25000 });
      await page.waitForTimeout(200);
    }

    for (const step of spec.steps) {
      const targetUrl = resolveStepUrl(step.url, spec.baseUrl);
      if (targetUrl) {
        await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 25000 });
        await page.waitForTimeout(180);
      }

      if (step.action) {
        const { type, selector, value, ms } = step.action;
        if (type === "wait") {
          await page.waitForTimeout(ms ?? 400);
        } else if (type === "scroll") {
          if (selector) {
            await page.locator(selector).first().scrollIntoViewIfNeeded({ timeout: 10000 });
          } else {
            await page.evaluate((delta) => window.scrollBy(0, delta), Number(value || 400));
          }
          await page.waitForTimeout(180);
        } else if (type === "click") {
          if (!selector) throw new Error(`Step "${step.id}" click action requires selector`);
          await page.locator(selector).first().click({ timeout: 10000 });
          await page.waitForLoadState("domcontentloaded").catch(() => {});
          await page.waitForTimeout(180);
        } else if (type === "hover") {
          if (!selector) throw new Error(`Step "${step.id}" hover action requires selector`);
          await page.locator(selector).first().hover({ timeout: 10000 });
          await page.waitForTimeout(150);
        } else if (type === "fill") {
          if (!selector) throw new Error(`Step "${step.id}" fill action requires selector`);
          await page.locator(selector).first().fill(value ?? "", { timeout: 10000 });
          await page.waitForTimeout(120);
        }
      }

      let hotspot = null;
      let highlightFound = false;

      if (step.highlight) {
        const loc = page.locator(step.highlight).first();
        try {
          await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
          const box = await loc.boundingBox({ timeout: 5000 });
          if (box && box.width > 0 && box.height > 0) {
            const vw = spec.viewport.width;
            const vh = spec.viewport.height;
            const xPct = clampPct((box.x / vw) * 100);
            const yPct = clampPct((box.y / vh) * 100);
            const wPct = clampPct((box.width / vw) * 100);
            const hPct = clampPct((box.height / vh) * 100);
            hotspot = {
              xPct,
              yPct,
              wPct,
              hPct,
              cxPct: clampPct(xPct + wPct / 2),
              cyPct: clampPct(yPct + hPct / 2),
            };
            highlightFound = true;
            matchedHighlights += 1;
          } else {
            missingHighlights += 1;
          }
        } catch {
          missingHighlights += 1;
        }
      }

      await page.waitForTimeout(100);
      const screenshotOpts =
        spec.imageFormat === "png"
          ? { type: "png" }
          : { type: "jpeg", quality: spec.imageQuality };
      const buf = await page.screenshot(screenshotOpts);
      const mime = spec.imageFormat === "png" ? "image/png" : "image/jpeg";
      const imageDataUri = `data:${mime};base64,${buf.toString("base64")}`;

      capturedSteps.push({
        id: step.id,
        title: step.title,
        description: step.description,
        i18n: step.i18n || null,
        placement: step.placement || "auto",
        branches: step.branches || null,
        pageUrl: page.url(),
        highlightSelector: step.highlight || null,
        highlightFound,
        hotspot,
        imageDataUri,
      });
    }

    return {
      spec,
      capturedSteps,
      stats: {
        stepCount: capturedSteps.length,
        matchedHighlights,
        missingHighlights,
        durationMs: Date.now() - startMs,
      },
    };
  } finally {
    await browser.close();
  }
}
