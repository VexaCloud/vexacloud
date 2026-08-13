// sub-apps.js
// Drop this file next to your server.js.
// It spawns each registered app as an isolated child process (own package.json,
// own node_modules, own .env) and reverse-proxies /apps/<name>/* to it,
// gated behind whatever auth middleware you pass in.
//
// By default each app is started as `node <entry>`. To start an app a
// different way (e.g. `wrangler dev`), set "command"/"args" instead of
// "entry" in that app's apps-config/*.json — see apps-config/worker-app.json.

const { createProxyMiddleware } = require('http-proxy-middleware');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const APPS_CONFIG_DIR = path.join(__dirname, 'apps-config');
const children = new Map();

function loadAppConfigs() {
  return fs.readdirSync(APPS_CONFIG_DIR)
    .filter(f => f.endsWith('.json'))
    .map((f, i) => {
      const cfg = JSON.parse(fs.readFileSync(path.join(APPS_CONFIG_DIR, f), 'utf8'));
      return { ...cfg, port: cfg.port || (4000 + i + 1) }; // auto-assign if not pinned
    });
}

function startSubApp(cfg) {
  const appDir = path.join(__dirname, cfg.dir);

  // Default: plain node app -> `node <entry>`.
  // Override with "command"/"args" in the JSON for anything else
  // (wrangler, python, a custom start script, etc). Any "{PORT}" token
  // in args is substituted with cfg.port, so the config stays the single
  // source of truth for which port an app runs on.
  const command = cfg.command || 'node';
  const rawArgs = cfg.args || [cfg.entry];
  const args = rawArgs.map(a => String(a).replace('{PORT}', cfg.port));

  // Option B: minimal, explicit env. The sub-app's own .env (loaded by its
  // own server.js via dotenv) supplies everything else. PORT always comes
  // from here, never from the sub-app's .env, so it can never collide.
  const child = spawn(command, args, {
    cwd: appDir,
    env: { PATH: process.env.PATH, ...cfg.env, PORT: cfg.port },
    stdio: 'inherit'
  });

  child.on('exit', code => {
    console.error(`[${cfg.name}] exited (${code}), restarting in 2s`);
    setTimeout(() => startSubApp(cfg), 2000);
  });

  children.set(cfg.name, child);
}

/**
 * Call this from your existing server.js after you've set up your session/auth
 * middleware, e.g.:
 *
 *   const { mountSubApps } = require('./sub-apps');
 *   const server = app.listen(3000);
 *   mountSubApps(app, server, requireAuth);
 *
 * @param {import('express').Express} app - your existing express app
 * @param {import('http').Server} server - the server returned by app.listen()
 * @param {Function} requireAuth - your existing auth middleware (req, res, next)
 */
function mountSubApps(app, server, requireAuth) {
  const configs = loadAppConfigs();
  const proxies = [];

  configs.forEach(cfg => {
    startSubApp(cfg);

    const proxy = createProxyMiddleware({
      target: `http://localhost:${cfg.port}`,
      changeOrigin: true,
      ws: true,
      pathRewrite: { [`^${cfg.mountPath}`]: '' },
      onProxyReq: (proxyReq, req) => {
        // forward identity so the sub-app doesn't need its own auth system
        if (req.session?.user) {
          proxyReq.setHeader('X-User-Id', req.session.user.id ?? '');
          proxyReq.setHeader('X-User-Role', req.session.user.role ?? '');
        }
      }
    });

    app.use(cfg.mountPath, requireAuth, proxy);
    proxies.push({ cfg, proxy });
  });

  // websocket upgrade support (needed for anything like a chat app)
  server.on('upgrade', (req, socket, head) => {
    const match = proxies.find(p => req.url.startsWith(p.cfg.mountPath));
    if (match) match.proxy.upgrade(req, socket, head);
  });

  process.on('SIGTERM', () => {
    children.forEach(c => c.kill());
  });
  process.on('SIGINT', () => {
    children.forEach(c => c.kill());
  });
}

module.exports = { mountSubApps };
