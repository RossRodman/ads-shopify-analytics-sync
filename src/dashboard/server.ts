import { readFile } from "node:fs/promises";
import { createServer, type ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { findAnomalies } from "../anomalies/detect.js";
import { config } from "../config.js";
import { closeDb } from "../db.js";
import { getCampaigns, getDaily, getSummary } from "./queries.js";

const publicDir = new URL("../../public/", import.meta.url);

const pages: Record<string, [string, string]> = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
};

const api: Record<string, (days: number) => Promise<unknown>> = {
  "/api/summary": getSummary,
  "/api/daily": getDaily,
  "/api/campaigns": getCampaigns,
  "/api/anomalies": findAnomalies,
};

function send(res: ServerResponse, status: number, type: string, body: string | Buffer) {
  res.writeHead(status, { "Content-Type": type });
  res.end(body);
}

export function createDashboardServer() {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const days = Math.min(Math.max(Number(url.searchParams.get("days")) || 28, 1), 365);

    try {
      const handler = api[url.pathname];
      if (handler) {
        return send(res, 200, "application/json", JSON.stringify(await handler(days)));
      }

      const page = pages[url.pathname];
      if (page) return send(res, 200, page[1], await readFile(new URL(page[0], publicDir)));

      send(res, 404, "text/plain", "Not found");
    } catch (err) {
      console.error(err);
      send(res, 500, "application/json", JSON.stringify({ error: "Internal error" }));
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createDashboardServer().listen(config.PORT, () => {
    console.log(`Dashboard running at http://localhost:${config.PORT}`);
  });

  process.on("SIGINT", () => {
    server.close();
    closeDb().finally(() => process.exit(0));
  });
}
