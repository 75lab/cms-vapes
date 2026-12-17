// Rendering server-side di barcode PNG (Code 128) per la scansione da cellulare/lettore.
// Usa canvas + jsbarcode: il PNG prodotto è un'immagine reale, scanabile con qualsiasi
// lettore (a differenza dell'SVG renderizzato in browser, che alcuni scanner non leggono).

import { createCanvas } from "canvas";
import JsBarcode from "jsbarcode";

export interface BarcodeOptions {
  format?: string;      // default CODE128
  width?: number;       // larghezza barra in px (default 2.4)
  height?: number;      // altezza codice in px (default 90)
  margin?: number;      // margine bianco in px (default 16, importante per la scansione)
  scale?: number;       // fattore di scala finale (default 2 per nitidezza)
  displayValue?: boolean;
}

/** Rende un barcode come PNG (Buffer). */
export async function renderBarcodePng(value: string, opts: BarcodeOptions = {}): Promise<Buffer> {
  const canvas = createCanvas(10, 10); //JsBarcode ridimensiona da solo in base a width/height/margin
  await JsBarcode(canvas, value, {
    format: (opts.format ?? "CODE128") as string,
    width: opts.width ?? 2.4,
    height: opts.height ?? 90,
    margin: opts.margin ?? 16,
    displayValue: opts.displayValue ?? false,
    background: "#ffffff",
    lineColor: "#000000",
  });

  const scale = Math.max(1, opts.scale ?? 2);
  const out = createCanvas(canvas.width * scale, canvas.height * scale);
  const ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = false; // niente blur sulle barre: nitido = scanabile
  ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, out.width, out.height);
  return out.toBuffer("image/png");
}
