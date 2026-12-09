// One command for the whole site in development: Next.js portal (:3000) + statistics panel
// (stats/, served under /panel/ through the portal). Open http://localhost:3000/.
// The panel uses stats/data (its local SQLite database) exactly as running it by hand would.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const statsDir = path.resolve(here, "../../../stats");
// Port 8000 is often taken (an older standalone panel, the Django API), so dev uses 8002.
const panelPort = process.env.PANEL_PORT ?? "8002";
const python = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");

const panel = spawn(python, ["server.py", "--host", "127.0.0.1", "--port", panelPort], {
  cwd: statsDir,
  stdio: "inherit",
  // Next's dev proxy rewrites the Host header, so the panel must be told which origin to trust.
  env: {
    ...process.env,
    STATS_BASE_PATH: "/panel",
    STATS_TRUSTED_ORIGINS: "http://localhost:3000,http://127.0.0.1:3000",
  },
});
const nextBin = path.resolve(here, "../node_modules/next/dist/bin/next");
const web = spawn(process.execPath, [nextBin, "dev"], {
  cwd: path.resolve(here, ".."),
  stdio: "inherit",
  env: { ...process.env, PANEL_ORIGIN: `http://127.0.0.1:${panelPort}` },
});

const stop = () => { panel.kill(); web.kill(); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
panel.on("exit", (code) => { if (code) { console.error(`panel exited with ${code}`); web.kill(); process.exitCode = code; } });
web.on("exit", () => panel.kill());
