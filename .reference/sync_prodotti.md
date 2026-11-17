# Piano di Implementazione — Sincronizzazione Prodotti Multi-Store

## 1. Contesto attuale

### 1.1 Stato del progetto (verificato 2026-11-16)

| Componente | Stato attuale | Problemi rilevati |
|---|---|---|
| `prisma/schema.prisma` — model `Brand` | ✅ esente (id/name/slug + products[]) | — |
| `prisma/schema.prisma` — model `Product` | ✅ ha FK `categoryId`, `brandId` | NON ha FK a un modello `Supplier`; lascia anche campi stringa non-FK (`ecigCategoria`, `ecigFornitore`, `ecigMarca`) |
| `prisma/schema.prisma` — model `Store` | ✅ ha `ecigId Int? @unique` | — |
| `prisma/schema.prisma` — model `SyncLog` | ✅ (id/storeId/action/status/itemCount/error/createdAt) | — |
| `src/pages/api/sync/products/[storeId].astro` | ✅ esiste, chiama `/collegamenti-esterni/snella/${storeId}` | **BUG**: funzione `getOrCreateBrandId()` non definita → crash a runtime; gestisce SOLO un store (quello corrente, `SYNC_STORE_ID`) |
| `src/pages/api/sync/stock/[storeId].astro` | ✅ esiste, monostore | — |
| `src/pages/admin/products.astro` | ✅ pulsante "Sincronizza cataloghi" (linea 282) → `syncProducts()` | Chiamata single-store (`SYNC_STORE_ID`); nessun feedback visivo (solo `alert`) |
| `.env.example` + `.env` locale | — | Necessarie variabili `ECIG360_API_KEY`, `ECIG360_BASE_URL` |

### 1.2 Formato API ECIG360 (da `response.json`, 2707 articoli)

```jsonc
{
  "data": {
    "id_negozio": 42,
    "count": 2707,
    "articoli": [
      {
        "reference": "NNT2222039",
        "name": " NAUTILUS NANO TANK BLACK",
        "price": 25,
        "giacenza": 0,
        "eans": ["6958947142991"],
        "marca": "ASPIRE",
        "categoria": "HARDWARE",
        "fornitore": "VAPEITALIA",
        "img_url": null,
        "unity": "PZ"
      }
    ]
  }
}
```

Ogni articolo contiene: `reference` (unica), `name`, `price`, `giacenza`, `marca`, `categoria`, `fornitore`.

---

## 2. Obiettivo

Il pulsante "Sincronizza cataloghi" nella pagina `/admin/products` deve:

1. **Iterare su TUTTI gli store** con `ecigId != null`, recuperando il valore di `ecigId` per ciascuno.
2. Per ogni store, chiamare `https://api.ecig360.net/collegamenti-esterni/snella/[ecigId]`.
3. Per ogni articolo restituito:
   - **Upsert** del prodotto sul DB (esistente → aggiorna, nuovo → crea).
   - **Upsert** della categoria, marca (brand) e fornitore (supplier) tramite ID di foreign key in tabelle separate.
4. Registrare un log per ogni store sincronizzato (`SyncLog`).

---

## 3. Plan — fasi e file coinvolti

### Fase 0 — Pre-requisiti (env + config)

| # | File | Azione |
|---|------|--------|
| 0.1 | `.env` (locale) + `.env.example` (repo) | Aggiungere `ECIG360_API_KEY=…` e `ECIG360_BASE_URL=https://api.ecig360.net`. |

### Fase 1 — Schema Prisma (aggiungere modello `Supplier`)

Aggiungere il nuovo modello `Supplier` allo schema Prisma:

```prisma
model Supplier {
  id       Int      @id @default(autoincrement())
  name     String   @unique
  slug     String   @unique
  products Product[]
}

model Product {
  // ... (esistenti)
  supplierId Int?   // NUOVA colonna FK al modello Supplier

  supplier   Supplier? @relation(fields: [supplierId], references: [id])
}

// Aggiungere nel model Product le righe:
//   @@index([supplierId], map: "Product_supplierId_fkey")
```

Rimodellare il model `Product` per **rimuovere** i campi stringa non-FK (mantenuti solo se servono come filtro legacy):

| Vecchio | Nuovo |
|---|---|
| `ecigMarca String?` → | `brandId Int? @index` + relation a `Brand` (già presente) |
| `ecigCategoria String?` → | `categoryId Int? @index` + relation a `Category` (già presente) |
| `ecigFornitore String?` → | `supplierId Int? @index` + relation a `Supplier` (nuovo) |

> **Nota**: si lasciano i vecchi campi stringa come "disabilitati" (con prefisso `legacy_`) solo per compatibilità con i dati esistenti; la logica nuova userà solo le FK.

**Migrazione:** `npx prisma migrate dev --name sync-supplier-model`

### Fase 2 — API helper (servizio)

File: `src/server/api/ecig360.ts`

| Funzione | API ECIG360 | Note |
|----------|-------------|------|
| `fetchProducts(ecigId: number)` | `GET /collegamenti-externi/snella/${ecigId}` | Restituisce `{ data: { articoli[] } }` |
| `fetchStock(ecigId: number)` | `GET /collegamenti-esterni/giacenze/${ecigId}` | Solo aggiornamento stock (non crea prodotti) |

Logica interna `fetchProducts`:
1. Chiama `fetch(url)` con header Authorization (Bearer token).
2. Parse JSON, valida `{ data.articoli }`.
3. **Per ogni articolo**:
   - Cerca/esistita categoria → `upsert` (via `slug`).
   - Cerca/crea brand/supplier → `upsert` (via `slug`).
   - Cerca prodotto per `ecigReference` → se esiste: aggiorna; altrimenti crea.
4. Restituisce `{ count, productsCreated, productsUpdated }`.

### Fase 3 — Route API (`/api/sync/products`)

File: `src/pages/api/sync/products/[storeId].astro` → **ridenominare a** `/api/sync-products/index.astro` (o nuovo file a livello `products`).

**Nuova logica** (sostituisce il flusso monostore):
1. Leggere `Stores.findMany({ where: { ecigId: { not: null } }, select: { id, name, ecigId } })`.
2. Se `stores.length === 0` → errore "Nessuno store con ecigId configurato".
3. **Ciclare** `stores`: per ogni store, chiamare l'API helper con `ecigId`.
4. Per ogni sessione: scrivere un `SyncLog` (action="products", status="success"|"error").
5. Restituire JSON con il conteggio totale aggregato: `{ success, count: total, details: [{ storeId, name, productsCount }] }`.

> **Importante**: il parametro `[storeId]` della rotta diventa opzionale (o la si rimuove completamente) — l'endpoint itera su tutti gli store, non riceve più un singolo ID.

### Fase 4 — UI admin (`/admin/products`)

Modifiche al file `src/pages/admin/products.astro`:

1. **Sostituire** la chiamata `fetch('/api/sync-products/${SYNC_STORE_ID}')` con `fetch('/api/sync-products')` (senza parametro storeId).
2. **Feedback visivo**: sostituire `alert()` con una notifica toast/badge che mostra il risultato per ogni store:
   ```jsonc
   { "success": true, "details": [{ "storeId": 1, "name": "Store A", "count": 50 }, ...] }
   ```

Se si preferisce una pagina dedicata per la sincronizzazione, creare `src/pages/admin/sync.astro` (come già pianificato nel PIANO-SYNC.md, Fase 4) con tabella degli store e pulsante "Sincronizza cataloghi" per ciascuno (ma anche un bottone globale "Sync tutti").

### Fase 5 — Integrazione nel menu (Layout.astro)

Aggiungere voce di menu `Sync` (se si crea `/admin/sync.astro`) o mantenere il pulsante nella pagina `/admin/products` (soluzione più leggera, dati gli step richiesti).

### Fase 6 — Gestione errori e logging

- **Network error**: catturare il fetch esterno, scrivere un `SyncLog` con `status: "error"` e l'eccezione.
- **API error** (401/403/5xx): scrivere `SyncLog` con `error: "ECIG360 …"` e passare allo store successivo.
- **Deduplicazione**: usare `upsert` con chiave composta (es. `ecigReference + ecigId`) per evitare prodotti duplicati quando uno stesso articolo compare in più store.

---

## 4. Ordine di implementazione (consigliato)

```
[0] .env + config    ← necessario prima di tutto il resto
[1] Schema Prisma     ← aggiungere Supplier + FK su Product (migrazione)
[2] src/server/api/ecig360.ts  ← helper service (fetchProducts, upsert helpers)
[3] src/pages/api/sync-products/     ← nuova rotta multi-store (POST)
[4] src/pages/admin/products.astro   ← aggiornare syncProducts() e feedback UI
```

---

## 5. File da creare/modificare (riepilogo)

| # | File | Azione |
|---|------|--------|
| 1 | `.env` + `.env.example` (locale) | Variabili `ECIG360_API_KEY`, `ECIG360_BASE_URL` |
| 2 | `prisma/schema.prisma` (esistente) | Aggiungere modello `Supplier`, FK `supplierId` su `Product` |
| 3 | `src/server/api/ecig360.ts` (nuovo) | Helper service `fetchProducts`, `upsertCategory`, `upsertBrand`, `upsertSupplier` |
| 4 | `src/pages/api/sync-products/` (nuovo) | Rotta Astro multi-store (POST, iterazione su tutti gli store con `ecigId`) |
| 5 | `src/pages/admin/products.astro` (esistente) | Sostituire chiamata single-store con multi-store + toast feedback |

---

## 6. Note tecniche

- **Batch**: la endpoint `fetchProducts` restituisce ~2700 articoli; inserire nel DB in batch (es. 50–100 prodotti per transazione Prisma) per evitare lock di tabella.
- **Deduplicazione**: se uno stesso `reference` (es. "NNT2222039") appare in più store, usare `{ where: { ecigReference }, update/data }` con `ecigId` nel contesto.
- **Giacenze**: la endpoint `fetchStock` deve solo aggiornare il campo `Product.stock` (o `StoreInventory`), non creare nuovi prodotti.
- **Error handling**: ogni chiamata API ECIG360 deve essere `try/catch` con salvataggio del log nel `SyncLog`.
- **Transazioni Prisma**: avviluppare ogni batch di upsert in `prisma.$transaction()` per garantire atomicità.
