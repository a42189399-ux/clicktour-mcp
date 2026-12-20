import { spawn, execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const EXPECTED_TOOLS = [
  "inspect_page",
  "validate_tour",
  "build_tour",
  "list_themes",
  "scaffold_embed",
];

const INCLUDE_ITEMS = [
  "manifest.json",
  "package.json",
  "package-lock.json",
  "LICENSE",
  "README.md",
  "bin",
  "src",
  "skills",
];

function runStdioSmokeTest(entryPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [entryPath, "--mcp"], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdoutBuf = "";
    let stderrBuf = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill("SIGTERM");
        reject(new Error(`MCP smoke test timed out. stderr=${stderrBuf}`));
      }
    }, 15000);

    const finish = (err, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.kill("SIGTERM");
      if (err) reject(err);
      else resolve(result);
    };

    child.stderr.on("data", (chunk) => {
      stderrBuf += chunk.toString("utf8");
    });

    child.on("error", (err) => finish(err));
    child.on("exit", (code) => {
      if (!settled) {
        finish(new Error(`MCP server exited early (code=${code}). stderr=${stderrBuf}`));
      }
    });

    child.stdout.on("data", (chunk) => {
      stdoutBuf += chunk.toString("utf8");
      const lines = stdoutBuf.split("\n");
      stdoutBuf = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        let msg;
        try {
          msg = JSON.parse(trimmed);
        } catch (err) {
          finish(new Error(`Invalid JSON on MCP stdout: ${trimmed}`));
          return;
        }
        if (msg.id === 1) {
          if (msg.error) {
            finish(new Error(`initialize failed: ${JSON.stringify(msg.error)}`));
            return;
          }
          child.stdin.write(
            JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n"
          );
          child.stdin.write(
            JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) + "\n"
          );
        } else if (msg.id === 2) {
          if (msg.error) {
            finish(new Error(`tools/list failed: ${JSON.stringify(msg.error)}`));
            return;
          }
          const names = (msg.result?.tools || []).map((t) => t.name).sort();
          const expected = [...EXPECTED_TOOLS].sort();
          if (JSON.stringify(names) !== JSON.stringify(expected)) {
            finish(
              new Error(`Unexpected tools list: got=${JSON.stringify(names)}, expected=${JSON.stringify(expected)}`)
            );
            return;
          }
          finish(null, names);
        }
      }
    });

    child.stdin.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "build-mcpb-smoke", version: "1.0.0" },
        },
      }) + "\n"
    );
  });
}

async function main() {
  const pkg = JSON.parse(await readFile(path.join(rootDir, "package.json"), "utf8"));
  const version = pkg.version;
  const distDir = path.join(rootDir, "dist");
  const outPath = path.join(distDir, `clicktour-mcp-${version}.mcpb`);

  const stageDir = await mkdtemp(path.join(os.tmpdir(), "clicktour-mcpb-stage-"));
  const unpackDir = await mkdtemp(path.join(os.tmpdir(), "clicktour-mcpb-smoke-"));

  try {
    for (const item of INCLUDE_ITEMS) {
      await cp(path.join(rootDir, item), path.join(stageDir, item), { recursive: true });
    }

    await execFileAsync("npm", ["ci", "--omit=dev", "--ignore-scripts"], {
      cwd: stageDir,
      maxBuffer: 10 * 1024 * 1024,
    });

    await rm(path.join(stageDir, "package-lock.json"), { force: true });

    // Confirm manifest.json is at staging root
    await stat(path.join(stageDir, "manifest.json"));

    await mkdir(distDir, { recursive: true });
    await rm(outPath, { force: true });

    await execFileAsync("zip", ["-r", "-q", outPath, "."], {
      cwd: stageDir,
      maxBuffer: 10 * 1024 * 1024,
    });

    const data = await readFile(outPath);
    const sha256 = createHash("sha256").update(data).digest("hex");

    // Smoke test unpacked archive
    await execFileAsync("unzip", ["-q", outPath, "-d", unpackDir], {
      maxBuffer: 10 * 1024 * 1024,
    });
    const tools = await runStdioSmokeTest(path.join(unpackDir, "bin", "clicktour-mcp.mjs"));

    process.stdout.write(
      JSON.stringify(
        {
          ok: true,
          outputPath: outPath,
          bytes: data.length,
          sha256,
          toolCount: tools.length,
          tools,
        },
        null,
        2
      ) + "\n"
    );
  } finally {
    await rm(stageDir, { recursive: true, force: true });
    await rm(unpackDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`[build-mcpb] error: ${err.message}`);
  process.exit(1);
});
