// Server HTTPS che fa proxy inverso verso l'app Astro (http://localhost:4321).
// Usa un certificado self-signed per localhost.
import { createServer } from "node:https";
import { request } from "node:http";
import { readFileSync } from "node:fs";

const PORT = 8443;
const cert = readFileSync(new URL("./localhost+1.pem", import.meta.url));
const key = readFileSync(new URL("./localhost+1-key.pem", import.meta.url));

const server = createServer({ cert, key }, (req, res) => {
  const opts = {
    hostname: "localhost",
    port: 4321,
    path: req.url,
    method: req.method,
    headers: req.headers,
  };
  const proxy = request(opts, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.on("data", (d) => res.write(d));
    proxyRes.on("end", () => res.end());
  });
  proxy.on("error", (err) => {
    console.error("Proxy error:", err.message);
    res.writeHead(502);
    res.end("Bad Gateway");
  });
  req.on("data", (d) => proxy.write(d));
  req.on("end", () => proxy.end());
});

server.listen(PORT, () => {
  console.log(`Server HTTPS attivo su https://localhost:${PORT}`);
  console.log("Certificato self-signed per localhost.");
});
