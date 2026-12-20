import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const CANDIDATE_PATHS = [
  () => process.env.CLICKTOUR_CHROME_PATH,
  () => "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  () => "/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta",
  () => "/Applications/Chromium.app/Contents/MacOS/Chromium",
  () => "/usr/bin/google-chrome",
  () => "/usr/bin/chromium",
  () => "/usr/bin/chromium-browser",
  () => "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  () => "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

export function resolveBrowserExecutable() {
  for (const getPath of CANDIDATE_PATHS) {
    const p = getPath();
    if (p && existsSync(p)) {
      return p;
    }
  }
  return undefined;
}

export async function launchHeadlessBrowser(extraArgs = []) {
  const executablePath = resolveBrowserExecutable();
  const launchOpts = {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu-sandbox",
      ...extraArgs,
    ],
  };
  if (executablePath) {
    launchOpts.executablePath = executablePath;
  }
  return chromium.launch(launchOpts);
}
