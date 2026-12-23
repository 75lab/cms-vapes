import { defineMiddleware } from "astro:middleware";

// Il proxy di SiteGround cachea qualsiasi risposta senza directive Cache-Control:
// modifiche al CMS (prodotti, pagine, articoli) restano invisibili finché la cache
// non si svuota a mano. Su tutte le rotte dinamiche mandiamo quindi no-store;
// gli asset statici (con estensione, /_astro/, /assets/, /uploads/) restano cachabili.
const ASSET_EXT = /\.(js|mjs|css|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|eot|mp4|webm|pdf)$/;

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const path = new URL(context.request.url).pathname;
  const isAsset =
    ASSET_EXT.test(path) ||
    path.startsWith("/_astro/") ||
    path.startsWith("/assets/") ||
    path.startsWith("/uploads/");
  if (!isAsset) response.headers.set("Cache-Control", "no-store");
  return response;
});