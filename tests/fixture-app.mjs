import http from "node:http";

/**
 * Built-in realistic SaaS web app fixture ("PulseBoard") used for
 * end-to-end automated verification and dogfooded showcase generation.
 */
export function createPulseBoardHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>PulseBoard — Team Metrics</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; background: #f8fafc; color: #0f172a; }
  .app { display: grid; grid-template-columns: 220px 1fr; min-height: 720px; }
  aside { background: #0f172a; color: #e2e8f0; padding: 20px 14px; display: flex; flex-direction: column; gap: 6px; }
  .brand { font-size: 1.15rem; font-weight: 800; color: #fff; padding: 6px 10px 18px; letter-spacing: -0.02em; display: flex; align-items: center; gap: 8px; }
  .brand-dot { width: 10px; height: 10px; border-radius: 3px; background: #6366f1; }
  .nav-btn { text-align: left; border: 0; background: transparent; color: #cbd5e1; padding: 10px 12px; border-radius: 8px; font-size: 0.9rem; font-weight: 500; cursor: pointer; }
  .nav-btn.active, .nav-btn:hover { background: #1e293b; color: #fff; }
  main { padding: 28px 34px; }
  .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
  h1 { margin: 0; font-size: 1.55rem; letter-spacing: -0.02em; }
  .sub { margin: 4px 0 0; color: #64748b; font-size: 0.9rem; }
  .btn-primary { background: #4f46e5; color: #fff; border: 0; border-radius: 9px; padding: 10px 16px; font-size: 0.9rem; font-weight: 600; cursor: pointer; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 22px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; box-shadow: 0 2px 6px rgba(15,23,42,0.03); }
  .metric-label { font-size: 0.8rem; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
  .metric-val { font-size: 1.9rem; font-weight: 800; margin-top: 6px; letter-spacing: -0.03em; }
  .metric-delta { font-size: 0.82rem; color: #059669; font-weight: 600; margin-top: 4px; }
  .table-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th, td { text-align: left; padding: 12px 16px; border-bottom: 1px solid #f1f5f9; }
  th { font-size: 0.78rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; background: #f8fafc; }
  .badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 0.76rem; font-weight: 600; background: #dcfce7; color: #166534; }
  .hidden { display: none !important; }
  .modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.45); display: flex; align-items: center; justify-content: center; }
  .modal { background: #fff; border-radius: 14px; padding: 24px; width: 420px; box-shadow: 0 24px 60px rgba(15,23,42,0.28); }
  .field { margin: 14px 0; }
  label { display: block; font-size: 0.84rem; font-weight: 600; margin-bottom: 6px; }
  input, select { width: 100%; padding: 9px 11px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.92rem; }
  .modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
  .btn-ghost { background: #f1f5f9; color: #0f172a; border: 0; border-radius: 9px; padding: 10px 14px; font-weight: 600; cursor: pointer; }
  .api-box { background: #0f172a; color: #e2e8f0; padding: 14px 16px; border-radius: 10px; font-family: ui-monospace, monospace; font-size: 0.85rem; margin-top: 12px; display: flex; justify-content: space-between; align-items: center; }
  .toast { position: fixed; bottom: 20px; right: 20px; background: #065f46; color: #fff; padding: 10px 16px; border-radius: 10px; font-size: 0.88rem; font-weight: 600; }
</style>
</head>
<body>
<div class="app">
  <aside>
    <div class="brand"><span class="brand-dot"></span>PulseBoard</div>
    <button class="nav-btn active" id="nav-overview" data-testid="nav-overview">Overview</button>
    <button class="nav-btn" id="nav-funnels" data-testid="nav-funnels">Funnels</button>
    <button class="nav-btn" id="nav-settings" data-testid="nav-settings">Developer Settings</button>
  </aside>
  <main>
    <section id="view-overview">
      <div class="topbar">
        <div>
          <h1>Product Overview</h1>
          <p class="sub">Real-time activation and retention snapshot across active workspaces.</p>
        </div>
        <button class="btn-primary" id="btn-new-project" data-testid="btn-new-project">+ New Project</button>
      </div>
      <div class="grid">
        <div class="card"><div class="metric-label">Active Tours</div><div class="metric-val" id="metric-tours">14</div><div class="metric-delta">+3 this week</div></div>
        <div class="card"><div class="metric-label">Completion Rate</div><div class="metric-val">68.4%</div><div class="metric-delta">+9.2% vs video</div></div>
        <div class="card"><div class="metric-label">Bundle Weight</div><div class="metric-val">214 KB</div><div class="metric-delta">Zero external CDN</div></div>
      </div>
      <div class="table-card">
        <table>
          <thead><tr><th>Workspace</th><th>Views</th><th>Completion</th><th>Status</th></tr></thead>
          <tbody id="project-rows">
            <tr><td>Onboarding V3</td><td>4,812</td><td>71%</td><td><span class="badge">Live</span></td></tr>
            <tr><td>Billing Upgrade Flow</td><td>2,190</td><td>64%</td><td><span class="badge">Live</span></td></tr>
            <tr><td>API Key Setup</td><td>1,406</td><td>74%</td><td><span class="badge">Live</span></td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="view-settings" class="hidden">
      <div class="topbar">
        <div>
          <h1>Developer Settings</h1>
          <p class="sub">Connect webhooks or export static interactive walkthroughs into your repo.</p>
        </div>
      </div>
      <div class="card" id="api-section">
        <h2 style="margin:0 0 6px;font-size:1.1rem;">CLI Publish Token</h2>
        <p class="sub">Use this scoped token in CI or local agent scripts.</p>
        <div class="api-box">
          <span>pb_live_demo_xxxxxxxxxxxxxxxx</span>
          <button class="btn-primary" id="btn-copy-token" style="padding:6px 12px;font-size:0.8rem;">Copy Token</button>
        </div>
      </div>
    </section>
  </main>
</div>

<div class="modal-backdrop hidden" id="project-modal">
  <div class="modal">
    <h2 style="margin:0;">Create New Project</h2>
    <p class="sub">Give your interactive tour a name to start capturing.</p>
    <div class="field">
      <label for="project-name-input">Project name</label>
      <input id="project-name-input" type="text" placeholder="e.g., Launch Showcase" />
    </div>
    <div class="field">
      <label for="project-theme-select">Export mode</label>
      <select id="project-theme-select">
        <option>Single-file HTML (Offline)</option>
        <option>Responsive Landing Embed</option>
      </select>
    </div>
    <div class="modal-actions">
      <button class="btn-ghost" id="btn-cancel-modal">Cancel</button>
      <button class="btn-primary" id="btn-save-project">Create Project</button>
    </div>
  </div>
</div>
<div class="toast hidden" id="toast">Project created successfully!</div>

<script>
  const modal = document.getElementById("project-modal");
  const viewOverview = document.getElementById("view-overview");
  const viewSettings = document.getElementById("view-settings");
  const navOverview = document.getElementById("nav-overview");
  const navSettings = document.getElementById("nav-settings");

  document.getElementById("btn-new-project").addEventListener("click", () => {
    modal.classList.remove("hidden");
  });
  document.getElementById("btn-cancel-modal").addEventListener("click", () => {
    modal.classList.add("hidden");
  });
  document.getElementById("btn-save-project").addEventListener("click", () => {
    const val = document.getElementById("project-name-input").value.trim() || "Untitled Tour";
    const tr = document.createElement("tr");
    tr.innerHTML = "<td>" + val + "</td><td>1</td><td>100%</td><td><span class=badge>Draft</span></td>";
    document.getElementById("project-rows").prepend(tr);
    document.getElementById("metric-tours").textContent = "15";
    modal.classList.add("hidden");
    const toast = document.getElementById("toast");
    toast.classList.remove("hidden");
  });
  navSettings.addEventListener("click", () => {
    viewOverview.classList.add("hidden");
    viewSettings.classList.remove("hidden");
    navOverview.classList.remove("active");
    navSettings.classList.add("active");
  });
  navOverview.addEventListener("click", () => {
    viewSettings.classList.add("hidden");
    viewOverview.classList.remove("hidden");
    navSettings.classList.remove("active");
    navOverview.classList.add("active");
  });
</script>
</body>
</html>`;
}

export async function startFixtureServer() {
  const html = createPulseBoardHtml();
  const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  return {
    url: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
