// sub-apps.cjs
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
      return { ...cfg, port: cfg.port || (4000 + i + 1) };
    });
}

function startSubApp(cfg) {
  const appDir = path.join(__dirname, cfg.dir);
  const command = cfg.command || process.execPath;
  const rawArgs = cfg.args || [cfg.entry];
  const args = rawArgs.map(a => String(a).replace('{PORT}', cfg.port));

  const child = spawn(command, args, {
    cwd: appDir,
    env: { PATH: process.env.PATH, ...cfg.env, PORT: cfg.port },
    stdio: 'inherit'
  });

  child.on('error', (err) => console.error(`[${cfg.name}] failed to start:`, err.message));
  child.on('exit', code => {
    console.error(`[${cfg.name}] exited (${code}), restarting in 2s`);
    setTimeout(() => startSubApp(cfg), 2000);
  });

  children.set(cfg.name, child);
}

function mountSubApps(app, server, requireAuth) {
  const configs = loadAppConfigs();
  const proxies = [];

  configs.forEach(cfg => {
    startSubApp(cfg);
    const mount = cfg.mountPath;

    app.get(mount, (req, res) => res.redirect(mount + '/me'));
    app.get(mount + '/', (req, res) => res.redirect(mount + '/me'));

    const proxy = createProxyMiddleware({
      target: `http://localhost:${cfg.port}`,
      changeOrigin: true,
      ws: true,
      pathRewrite: { [`^${mount}`]: '' },
      onProxyReq: (proxyReq, req) => {
        if (req.session?.user) {
          proxyReq.setHeader('X-User-Id', req.session.user.id ?? '');
          proxyReq.setHeader('X-User-Role', req.session.user.role ?? '');
        }
      },
      onProxyRes: (proxyRes, req, res) => {
        // Fix Location
        let loc = proxyRes.headers.location;
        if (loc) {
          if (loc.startsWith('/') && !loc.startsWith(mount)) {
            proxyRes.headers.location = mount + loc;
          } else if (loc.includes(`:${cfg.port}`) || loc.includes('localhost') || loc.includes('127.0.0.1')) {
            try {
              const u = new URL(loc);
              proxyRes.headers.location = mount + u.pathname + u.search + u.hash;
            } catch {}
          }
        }

        // Fix cookies
        if (proxyRes.headers['set-cookie']) {
          const cookies = Array.isArray(proxyRes.headers['set-cookie'])
            ? proxyRes.headers['set-cookie']
            : [proxyRes.headers['set-cookie']];
          proxyRes.headers['set-cookie'] = cookies.map(c =>
            c.replace(/;\s*Path=\/[^;]*/i, `; Path=${mount}/`)
             .replace(/;\s*Domain=[^;]*/i, '')
          );
        }
      },
      onError: (err, req, res) => {
        console.error(`[proxy ${cfg.name}]`, err.message);
        if (!res.headersSent) res.status(502).send('Bad Gateway');
      }
    });

    app.use(mount, requireAuth, proxy);
    proxies.push({ cfg, proxy });
  });

  server.on('upgrade', (req, socket, head) => {
    const match = proxies.find(p => req.url.startsWith(p.cfg.mountPath));
    if (match) match.proxy.upgrade(req, socket, head);
  });

  process.on('SIGTERM', () => children.forEach(c => c.kill()));
  process.on('SIGINT',  () => children.forEach(c => c.kill()));
}

module.exports = { mountSubApps };
