import "dotenv/config";
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  output: "server",
  // standalone: il server si avvia da solo quando si esegue dist/server/entry.mjs
  // (così fa il runner di ACLClouds con `node ./dist/server/entry.mjs`).
  // A runtime la porta viene da process.env.PORT (fornita dalla piattaforma),
  // il binding è su tutte le interfacce se HOST non è impostata.
  adapter: node({ mode: "standalone" }),
  // Tailwind v4 tramite plugin Vite (purge classes non usate, build in server mode).
  vite: {
    plugins: [tailwind()],
    server: { port: 4321, strictPort: false, host: false },
  },
});