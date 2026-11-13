# Piano di Sviluppo — Sync Cataloghi E-Cig360

## 1. Contesto attuale

- **API ECIG360** (`https://api.ecig360.net/collegamenti-esterni/`):
  - `POST /negozi` → registra un negozio (ritorna `id_negozio`).
  - `GET /snella/{store_id}` → scarica catalogo prodotti (2707 articoli).
  - `GET /giacenze/{store_id}` → scarica giacenze (stock).
- **Postman collection**: `Ettore-E-Cig360.postman_collection.json`
- **Risposta JSON** (`response.json`, 2707 articoli): ogni articolo ha
  `reference, name, price, giacenza, eans[], marca, categoria, fornitore, img_url`.
- **Schema Prisma**: `Product` (sku, name, price, stock, imageUrl) e
  `Store` (name, slug, city…) — **nessun campo ECIG360 ancora**.
- **Menu admin** (`Layout.astro`): `ADMIN → /admin/products`; `SUPERADMIN → Dashboard, Amministratori, Clienti, Store, Prodotti`.
- **Env**: nessuna variabile ECIG360 (`API_KEY`, `ECIG360_BASE_URL`) è impostata.

---

## 2. Obiettivo

Creare una funzionalità di **sincronizzazione cataloghi** con l'API ECIG360,
accessibile tramite una **voce di menu admin** (visibile solo ad ADMIN e SUPERADMIN).

---

## 3. Fase 0 — Pre-requisiti (env + config)

| # | File | Azione |
|---|------|--------|
| 0.1 | `.env` (locale) + `.env.example` (repo) | Aggiungere `ECIG360_API_KEY=…` e `ECIG360_BASE_URL=https://api.ecig360.net`. |
| 0.2 | `.env.example` | Aggiungere anche `STORE_ID=…` (id del negozio registrato). |

---

## 4. Fase 1 — Schema Prisma (modelli)

### 4.1 Store → aggiungere campi ECIG360

```prisma
// In model Store, aggiungere:
ecigId           Int?      // id_negozio restituito da POST /negozi
ecigStoreName    String?   // nome mostrata dall'ECIG360 (sincronizzato)
```

### 4.2 Product → aggiungere campi ECIG360

```prisma
// In model Product, aggiungere:
ecigReference   String?    // codice riferimento ECIG360 (es. "NNT2222039")
ecigMarca       String?    // marca (es. "ASPIRE")
ecigCategoria   String?    // categoria esatta ECIG360 (es. "MINISHOT 10+10")
ecigFornitore   String?    // fornitore (es. "VAPEITALIA")
```

> `ecigReference` va marcato come `@unique` per evitare duplicati async.

### 4.3 Nuovo modello: SyncLog (opzionale ma consigliato)

```prisma
model SyncLog {
  id         Int      @id @default(autoincrement())
  storeId    Int?
  syncAt     DateTime @default(now())          // quando è stata l'ultima sync
  status     String   @default("success")      // "success" | "error" | "partial"
  itemCount  Int?                           // prodotti scaricati
  error    String?

  store    Store?       @relation(fields: [storeId], references: [id])
}
```

  **Migrazione:** `npx prisma migrate dev --name sync-ecig360`

---

## 5. Fase 2 — API helper (servizio)

File: `src/server/api/ecig360.ts`

| Funzione | API ECIG360 | Note |
|----------|-------------|------|
| `registerStore(idNegozio: number)` | `POST /collegamenti-esterni/negozi` con `id_negozio`, `storeId`, auth | Restituisce `{ success: true, idNegozio }`. |
| `fetchProducts(idNegozio: number)` | `GET /collegamenti-esterni/snella/{idNegozio}` | Ritorna `{ count, articoli[] }`. |
| `fetchStock(idNegozio: number)` | `GET /collegamenti-esterni/giacenze/{idNegozio}` | Ritorna `{ count, articoli[] }` con `giacenza`. |

Ogni funzione fa:
1. **Fetch** la risposta dall'ECIG360 (con `fetch()` e `Authorization` header).
2. **Upsert** sul DB locale (Prisma):
   - Se `ecigReference` esiste → aggiorna name, price, stock, imageUrl.
   - Se non esiste → crea un nuovo `Product` con `ecigReference`.

---

## 6. Fase 3 — Route Astro (API endpoint)

File: `src/pages/api/sync/[storeId].astro`

| Methodo | Route | Azione |
|---------|-------|--------|
| `POST`  | `/api/sync/register/{storeId}` | Registra il negozio presso ECIG360. Restituisce `{ success, idNegozio }`. |
| `POST`  | `/api/sync/products/{storeId}` | Chiamata `fetchProducts()` + upsert. Restituisce `{ success, count }`. |
| `POST`  | `/api/sync/stock/{storeId}`    | Chiamata `fetchStock()` + upsert su `Product.stock`. Restituisce `{ success, count }`. |
| `GET`   | `/api/sync/status/{storeId}`    | Restituisce info sincronizzazione corrente (ultimo log, prodotti totali). |

Tutte le route devono:
- **Autenticare** l'utente (`auth` prop dal Layout).
- **Verificare il ruolo**: solo `ADMIN` o `SUPERADMIN`.
- Restituire JSON `{ success, error?, data }` con status 200/403.

---

## 7. Fase 4 — Pagina admin (`/admin/sync.astro`)

File: `src/pages/admin/sync.astro`

**Accesso**: solo ADMIN / SUPERADMIN (controllare `isAdmin(auth.role)`).

### Layout pagina
- Header: titolo "Sincronizzazione cataloghi" + sottotitolo.
- Tabella principale: lista degli store (con `ecigId` e stato).
- Per ogni store, pulsanti:
  - **Sincronizza cataloghi** → POST `/api/sync/products/{storeId}`.
  - **Sincronizza giacenze** → POST `/api/sync/stock/{storeId}`.
  - **Stato sync** (mostra ultimo log: data, count, status).

### Elementi UI
- **Feedback toast** (success/error) dopo ogni post.
- Progress indicator (spinner) durante l'elaborazione.

---

## 8. Fase 5 — Integrazione nel menu (Layout.astro)

### 8.1 Aggiungere voce di menu

Nel file `src/layouts/Layout.astro`, sezione `<nav>`, aggiungere:

```html
{isAdmin(auth.role) && (
  <a href="/admin/sync">Sync</a>
)}
```

Dove `isAdmin` è la funzione già importata da `../../server/auth.ts`.

### 8.2 Posizione nel menu
- **ADMIN**: dopo "Gestione prodotti" → `Sync`.
- **SUPERADMIN**: dentro il gruppo `<></>` (prima di "Prodotti"): `Sync`.

### 8.3 Condizione
```html
{isAdmin(auth.role) && <a href="/admin/sync">Sincronizza cataloghi</a>}
```

**Visibilità:** Admin → `isAdmin(auth.role)` restituisce true; USER → no.

---

## 9. Lista file da creare/modificare (riepilogo)

| # | File | Azione |
|---|------|--------|
| 1 | `.env.example` + `.env` (locale) | Variabili `ECIG360_API_KEY`, `ECIG360_BASE_URL` |
| 2 | `prisma/schema.prisma` | Aggiungere campi su `Store`, `Product`; aggiungere `SyncLog` |
| 3 | `src/server/api/ecig360.ts` (nuovo) | Helper `registerStore`, `fetchProducts`, `fetchStock` |
| 4 | `src/pages/api/sync/[storeId].astro` (nuovo) | Route Astro API (POST register/products/stock, GET status) |
| 5 | `src/pages/admin/sync.astro` (nuovo) | Pagina admin con tabella store + pulsanti sync |
| 6 | `src/layouts/Layout.astro` (esistente) | Aggiungere `<a href="/admin/sync">Sync</a>` al nav, protetto da `isAdmin` |

---

## 10. Ordine di implementazione (consigliato)

```
[0] Env + configurazione   ← necessario prima di tutto il resto
[1] Schema Prisma           ← migrazione database (Store, Product, SyncLog)
[2] src/server/api/ecig360.ts  ← helper service (senza rotte)
[3] src/pages/api/sync/[storeId].astro  ← API routes (POST, GET)
[4] src/pages/admin/sync.astro        ← UI admin (tabella + pulsanti)
[5] src/layouts/Layout.astro          <!--  voce di menu → Sync -->
```

---

## 11. Note tecniche

- **Upsert**: usare `prisma.product.upsert()` con `{ where: { ecigReference } }`.
- **Batch**: la endpoint `fetchProducts` restituisce 2707 articoli; per non sovraccaricare il DB, fare insert in batch (es. 100 per volta).
- **Giacenze**: la endpoint `fetchStock` deve solo aggiornare il campo `Product.stock`, non creare nuovi prodotti (i prodotti sono già stati creati dalla sync del catalogo).
- **Error handling**: ogni chiamata API ECIG360 deve essere try/catch con salvataggio del log nel `SyncLog` (errore, count, timestamp).
- **Re-fetch**: la pagina admin deve mostrare un pulsante "forza sync" per ogni store.
