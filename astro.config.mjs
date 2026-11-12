import "dotenv/config";
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import tailwind from '@tailwindcss/vite';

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
  // Tailwind v4 tramite plugin Vite (purge classes non usate, build in server mode).
  vite: {
    plugins: [tailwind()],
    server: { port: 4321, strictPort: false, host: false },
  },
});
