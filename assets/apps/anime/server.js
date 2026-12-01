const http = require("http");
const httpProxy = require("http-proxy");

const TARGET = "https://www.miruro.com";
const PORT = process.env.PORT || 4002;

const proxy = httpProxy.createProxyServer({
  target: TARGET,
  changeOrigin: true,
  secure: true
});

const server = http.createServer((req, res) => {
  proxy.web(req, res);
});

server.on("upgrade", (req, socket, head) => {
  proxy.ws(req, socket, head);
});

proxy.on("error", (err, req, res) => {
  if (res.writeHead) {
    res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("Bad Gateway");
  }
});

server.listen(PORT, () => {
  console.log(`[anime] listening on ${PORT} -> ${TARGET}`);
});
