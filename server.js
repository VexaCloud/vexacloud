import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const FORBIDDEN = new Set([
  "server.js",
  "sub-apps.cjs",
  ".env",
  "package.json",
  "package-lock.json",
  "node_modules",
  ".git",
  "apps-config",
]);

function isForbidden(reqPath) {
  const parts = reqPath.toLowerCase().split("/").filter(Boolean);
  return parts.some((p) => FORBIDDEN.has(p));
}

function sendHtml(res, status, file) {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    res.status(status).sendFile(filePath);
  } else {
    res.status(status).type("html").send(`<!DOCTYPE html><html><body><h1>${status}</h1></body></html>`);
  }
}

app.use((req, res, next) => {
  if (isForbidden(req.path)) {
    return sendHtml(res, 403, "403.html");
  }
  next();
});

app.use(
  express.static(__dirname, {
    index: "index.html",
    fallthrough: true,
  })
);

function requireAuth(req, res, next) {
  next();
}

const server = createServer(app);

import("./sub-apps.cjs")
  .then(({ mountSubApps }) => {
    mountSubApps(app, server, requireAuth);

    app.use((req, res) => {
      if (req.method !== "GET" && req.method !== "HEAD") {
        return res.status(404).end();
      }
      sendHtml(res, 404, "404.html");
    });

    server.listen(PORT, () => {
      console.log(`VexaCloud running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to load sub-apps:", err);
    server.listen(PORT, () => {
      console.log(`VexaCloud (static only) on http://localhost:${PORT}`);
    });
  });
