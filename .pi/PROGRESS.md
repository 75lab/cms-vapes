# PROGRESS — cms-vape

Memoria di sviluppo del progetto. Aggiornata con l'implementazione completa del RBAC e del CRUD superuser (gestione clienti + amministratori).

## 1. Progetto

- **cms-vape**: e-commerce CMS per centrali del vapore. **Astro 7** (`@astrojs/node`) + **Prisma 7.10.1** + MariaDB 11.8 servita da **DDEV**.
- Server dev: `npm run dev` (port 80). Stop: `npx astro dev stop`. Logs: `astro dev logs`.
- `.env`: `DATABASE_URL="mysql://db:db@localhost:3306/db"`, `JWT_SECRET="dev-secret-cms-vape-change-me"`.
- Import `"dotenv/config"` in `astro.config.mjs` (il dev server non carica `.env` in automatico).

### Credenziali di test
| Email | Password | Ruolo | storeId |
|---|---|---|---|
| `superadmin@cms-vape.local` | `superadmin123` | SUPERADMIN | NULL |
| `admin@cms-vape.local` | `admin123` | ADMIN | 1 (Negazione Centrale) |
| `user@cms-vape.local` | `user123` | USER | NULL |

## 2. Architettura

- **Dispatcher catch-all** `src/pages/api/[...rest].ts` → `src/server/api/handlers.ts`. Astro riconosce solo handler con nome di metodo HTTP (GET/POST/PUT/DELETE); qui si dispatcha per path + verso i servizi Prisma.
- Servizi per store/clienti/prodotti/amministratori: `src/server/api/stores.ts` (+ `products.ts`, `orders.ts`).
- Auth: `src/server/auth.ts` (`signToken`, `verifyToken`, `getTokenFromCookie`, `isAdmin`, `isSuperAdmin`), type `AuthPayload { sub, email, role, storeId? }`.
- Layout + modal di login: `src/layouts/Layout.astro` (globale `window.openModal/closeModal`, form dual-mode form/JSON).

## 3. RBAC (implementato)

Ruoli: `USER` | `ADMIN` | `SUPERADMIN`.
- **SUPERADMIN**: vede tutto — tutti gli store, tutti i clienti, tutti i prodotti di ogni punto di vendita; gestisce store/clienti/prodotti/amministratori.
- **ADMIN single**: vede solo clienti e prodotti del **proprio store** (`storeId`).

Funzioni di scoping in `stores.ts`:
- `scopeFor(auth)` → `{ all: true }` (super) oppure `{ all: false, storeId }` (single).
- `productWhere(auth)`, `customerWhere(auth)`, `userWhere(auth)` → `{}` per super, `{ storeId }` per single.

### Fix causa radice RBAC (critico)
La `login.astro` aveva la logica di login **inlinea** (non chiamava `login()` di `auth.ts`) che firmava il token **senza `storeId`** → il single admin vedeva 0 prodotti. Corretto: il token ora include `storeId: user.storeId` (linea ~56 di `login.astro`).

Bug secondario riscontrato: server dev eseguiva codice compilado vecchio dopo i restart. Causa: un processo Astro obsoleto (pid 98290, `astro.mjs dev --port 80 --host --json`) restava in memoria. Fix: `kill -9 <pid>` esplicito + `pkill -9 node` prima del restart. Reset completo `node_modules` + `prisma generate` non bastava: il processo vecchio continuava a servire codice stale.

## 4. CRUD implementate

Tutte accessibili da `/admin` (dashboard). Nav: Dashboard / Amministratori / Clienti / Store.

| CRUD | Page | Route API | Ruolo consentito |
|---|---|---|---|
| Store | `src/pages/admin/stores.astro` | `POST/PUT/DELETE /api/stores*` | SUPERADMIN |
| Clienti (USER) | `src/pages/admin/customers.astro` | `POST/PUT/DELETE /api/customers*` | SUPERADMIN (single admin vede solo proprio store) |
| Prodotti | `src/pages/admin.astro` | `POST/PUT/DELETE /api/products*` | ADMIN + SUPERADMIN (scoped) |
| **Amministratori** | `src/pages/admin/users.astro` (NUOVO) | `POST/PUT/DELETE /api/users*` | **SUPERADMIN** |

### `src/server/api/stores.ts` — exports
`StoreScope`, `scopeFor`, `productWhere`, `customerWhere`, `StoreInput`, `listStores`, `createStore`, `updateStore`, `deleteStore`, `listCustomers`, `createCustomer`, `updateCustomer`, `deleteCustomer`, `userWhere`, `listUsers`, `createUser`, `updateAdmin`, `deleteAdmin`.

### `src/server/api/handlers.ts` — routes
- GET: `/api/orders`, `/api/stores`, `/api/customers`.
- POST: `/api/orders`, `/api/stores`, `/api/customers`, **`/api/users`** (createUser).
- PUT: `/api/stores/:id`, `/api/customers/:id`, **`/api/users/:id`** (updateAdmin).
- DELETE: `/api/stores/:id`, `/api/customers/:id`, **`/api/users/:id`** (deleteAdmin).

### `src/pages/admin/users.astro` (161 righe)
Guard: `if (!auth || !isSuperAdmin(auth.role)) return 403`. CRUD form (novos/modifica/elimina) con: email, password (generata casuale se non fornita — restituita in header `X-Generated-Password`), ruolo (ADMIN/SUPERADMIN, select), store (select). Tabella elenco con badge ruolo. Nav: Dashboard / Amministratori (active) / Clienti / Store.

## 5. Schema Prisma & DB

Modello `User`: scalar `storeId Int?` + relation `store Store? @relation(...)`. Ruoli enum: `USER` | `ADMIN` | `SUPERADMIN`.

DB attuale (DDEV, database `db`):
- **User** (id 1–9): admin (storeId 1), user, superadmin (storeId NULL), + clienti USER.
- **Store**: 1 "Negazione Centrale" (negazione-centrale), 2 "Store Torino" (store-torino), 4 "Store Torino 2" (store-torino-2).
- **Product**: reali id 25–27 (storeId 1, Negazione Centrale) + id 3,4 (residui test, senza FK OrderItem — non eliminabili via `ddev mysql` per syntax clause; NON influenzano la funzionalità).

Query DB utili: `ddev mysql db -e "SELECT ... FROM User ORDER BY id;"` (SELECT con `ddev mysql db` funziona; DELETE single `WHERE id = N` funziona, ma clause compound `OR`/`NOT IN`/`IN` fallano con ddev — usare DELETE per id singolo in un loop).

## 6. Come testare (RBAC end-to-end)

Script Node (`node:http`) che:
1. POST `/login` (JSON) → estrai cookie `token` dal header `set-cookie` (è un **array** in Node: `Array.isArray(sc) ? sc[0] : sc`).
2. GET `/admin/users`, `/admin/customers`, `/admin/stores`, `/admin` con il cookie.
3. POST `/api/users` per creare un amministratore.

Risultati verificati (tutti PASS):
- super admin → 200 su `/admin/users`, `/admin/customers`, `/admin/stores`, `/admin`.
- single admin → **403** su `/admin/users` e `/admin/stores`; 200 su `/admin/customers` e `/admin`.
- single admin vede solo prodotti del proprio store; super admin vede di tutti gli store.
- super admin crea/edita/elimina amministratori (201); single admin → 403 su `/api/users`.

## 7. Stato build

- `npx tsc --noEmit`: pulito (0 errori).
- `npm run build`: completato (exit 0), adapter `@astrojs/node`, output `dist/`.

## 8. Punti aperti / noti

- **DB**: id 3,4 di `Product` (CHANGED_3, Prodotto Test) non eliminabili con ddev (vincolo FK / syntax clause). Non influenzano la funzionalità.
- **Server dev**: dopo modifiche a `src/server/auth.ts` / `login.astro`, uccidere esplicitamente il processo Astro vecchio (`ps aux | grep astro.mjs` → `kill -9 <pid>`) prima di riavviare, altrimenti il server serve codice compilado stale (token senza `storeId`). Reset `node_modules` + `prisma generate` non sono sufficienti se un processo vecchio resta in memoria.

---
*Ultimo aggiornamento: implementazione RBAC completa + CRUD superuser per clienti e amministratori.*
