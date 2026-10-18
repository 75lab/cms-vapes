import "dotenv/config";
import { defineConfig } from "astro/config";
import node from "@astrojs/node";

export default defineConfig({
  output: "server",
  adapter: node({
    mode: "server",
    // HTTPS: certificato self-signed per localhost (dev).
    https: {
      cert: "./.https/cert.pem",
      key: "./.https/key.pem",
    },
  }),
  // L'app parla con il backend integrato (Express) per API REST + render.
  // HMR: host: false fa ascoltare il dev server su tutte le interfacce (IPv4 + IPv6,
  // dual-stack) così che localhost si risolva come vuole, evitando il 502 / WebSocket fallito.
  vite: { server: { port: 4321, strictPort: false, host: false } },
});
