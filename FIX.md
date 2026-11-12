# FIX.md — Piano di resa operativa per `cms-vape`

Lista delle operazioni necessarie per rendere l'app **robusta, sicura e manutenibile**.
Ordinata per priorità: sicurezza → integrità dei dati → robustezza del codice →
funzionalità mancanti → operatività/monitoring → test.

> **Legenda priorità:** 🔴 critico (da fare subito) · 🟢 alto · 🟡 medio · ⚪ basso
>
> Per ogni voce: **cosa**, **dove** (file), **come**, **priorità**, **stima** approssimativa.

---

## 0. Come usare questo file

- Segna una voce come fatta con `[x]` e aggiorna la stima quando conclusa.
- Le voci 🔴/🟢 sono consigliate come primo sprint.
- Alcune sono indipendenti: possono essere affrontate in parallelo.

---

## 1. 🔴 Sicurezza

### 1.1 Applicare lo scoping per store alle route API
- **Cosa:** le route list/get via `/api/*` **non** filtrano per store: un `ADMIN single`
  vedrebbe tutti i prodotti/ordini di ogni store (le pagine admin sì che filtrano).
- **Dove:** `src/server/api/handlers.ts` (`GET` → `listProducts`, `listOrders`),
  `src/server/api/products.ts`, `src/server/api/orders.ts`.
- **Come:** passare `auth` ai servizi e applicare `productWhere(auth)` / filtro
  `storeId` anche nelle API. Rifiutare (`403`) se `auth.storeId` è nullo per un ADMIN.
- **Priorità:** 🔴 — **stima: 2h**.

### 1.2 Flag `Secure` sui cookie (token / cart)
- **Cosa:** i cookie sono `HttpOnly; SameSite=Lax` ma **manca `Secure`**: su HTTPS
  reale restano inviabili in chiaro. In dev con self-signed è accettabile, in prod no.
- **Dove:** `src/pages/login.astro`, `src/pages/logout.astro`, `src/pages/carrello.astro`.
- **Come:** aggiungere `Secure` quando `request.url` è `https://` (o variabile d'ambiente
  `USE_SECURE_COOKIES=true`). Centralizzare in un helper `setCookie()` / `clearCookie()`.
- **Priorità:** 🔴 in prod — **stima: 1h**.

### 1.3 Rotazione / revoca token (logout reale)
- **Cosa:** la logout cancella la cookie ma il **JWT resta valido 7 giorni** (non revocabile).
- **Come (opzioni, dalla più semplice):**
  1. ridurre `expiresIn` a minuti/ore + refresh token;
  2. blacklist dei token revocati in DB (colonna `revokedAt` / tabella `sessions`) con
     controllo in `getTokenFromCookie()` (`src/server/auth.ts`);
  3. in produzione, token brevi (15–30 min) + refresh.
- **Priorità:** 🟢 — **stima: 2–4h** (a seconda della scelta).

### 1.4 Rate limiting sull'autenticazione
- **Cosa:** login/registrazione esposti senza limitazione → rischio brute force.
- **Dove:** `src/pages/login.astro`, `src/pages/register.astro`.
- **Come:** limitatore per IP/email (es. `rate-limiter-flexible` in-memory con TTL,
  es. 10 tentativi/15 min). Rispondere `429` con delay crescente.
- **Priorità:** 🟡 — **stima: 2h**.

### 1.5 Hash password: verificare il round-count
- **Cosa:** `bcrypt.hash(pw, 10)` è usato ovunque ma non c'è un costo centralizzato; se si
  cambia, i vecchi hash restano validi (ok), ma va garantito `>= 10` e coerente.
- **Dove:** `src/server/auth.ts`, `src/server/api/stores.ts`, seed.
- **Come:** costanti `BCRYPT_ROUNDS` in un file di config; test che verifichi un hash
  creato con round diversi.
- **Priorità:** ⚪ — **stima: 30m**.

---

## 2. 🟢 Intrità dei dati / correttezza logica

### 2.1 `createOrder` atomica (TOCTOU sullo stock)
- **Cosa:** lo stock viene letto, poi decrementato **senza transaction/lock**. Ordini
  concorrenti dello stesso prodotto possono scendere sotto zero (race condition).
- **Dove:** `src/server/api/orders.ts` (`createOrder`).
- **Come:** usare `prisma.$transaction()` con UPDATE condizionale
  `product.update({ where: { id, stock: { gte: qty } }, ... })` e verificare l'effetto
  (se 0 righe → stock insufficiente). Oppure lock con `SELECT ... FOR UPDATE` (supporto
  MariaDB via query grezza).
- **Priorità:** 🟢 — **stima: 2h**.

### 2.2 Validazione input solida
- **Cosa:** `Number(fd.get("price"))` → `NaN` se vuoto; `createProduct` non valida. Rischio
  errore DB silenzioso o valori negativi/assurdi.
- **Dove:** `src/server/api/products.ts` (`createProduct`, `updateProduct`),
  `src/pages/admin/products.astro`, `src/server/api/orders.ts`, `src/server/api/stores.ts`.
- **Come:** validatore centrale (es. `zod`) per prezzo (`> 0`, 2 decimali), stock (`>= 0`
  int), email, slug. Rispondere `400` con messaggio strutturato.
- **Priorità:** 🟢 — **stima: 3–4h**.

### 2.3 Coerenza totale ordine vs articoli
- **Cosa:** `Order.total` calcolato a mano; se un admin modifica prezzo/stock di un prodotto
  venduto, storico ordini e totali possono divergere.
- **Come:** congelare prezzo e nome prodotto **nell'OrderItem** al momento dell'ordine (già
  fatto per `price`); aggiungere anche `productName` e `categoryId` per tracciabilità.
  Ricalcolare `total` solo dagli `OrderItem` (`aggregate`), non conservare valore "live".
- **Priorità:** 🟡 — **stima: 2h**.

### 2.4 Cleanup FK / ordini orfani
- **Cosa:** eliminare un prodotto/categoria legato a ordini o articoli causa errore FK silenzioso
  (`catch {}`) ma non c'è protezione: si può lasciare lo stato incoerente.
- **Dove:** `src/pages/admin/products.astro`, `src/server/api/stores.ts`.
- **Come:** prima di eliminare, verificare presenza di `OrderItem`/`Order` e bloccare
  (`409`) con motivo; oppure soft-delete (`deletedAt`).
- **Priorità:** 🟡 — **stima: 2h**.

---

## 3. 🟡 Robustezza del codice / gestione errori

### 3.1 Eliminare `catch {}` silenziosi
- **Cosa:** molti `catch {}` (eliminazioni) nascondono errori reali → difficile debuggare.
- **Dove:** `src/pages/admin/*.astro`, `src/server/api/stores.ts`.
- **Come:** logare con un logger (`src/server/logging.ts`) e restituire un messaggio
  strutturato (`409`/`500`). Niente più catch vuoti.
- **Priorità:** 🟡 — **stima: 2h**.

### 3.2 Centralizzare verifica/decodifica JWT
- **Cosa:** la logica `jwt.verify(...)` è duplicata in `login`, `admin/products`,
  `profilo`, `logout`.
- **Dove:** `src/server/auth.ts` (aggiungere `requireAuth(req)` / `requireRole(...)`).
- **Come:** helper riutilizzabile usato da tutte le route/pagine; unifica ruoli e scope.
- **Priorità:** 🟡 — **stima: 1h**.

### 3.3 Risposte di errore uniformi
- **Cosa:** mix di `Response("testo")`, `{ error }`, codici 400/401/403/404/409/500 non
  coerenti.
- **Come:** helper `fail(status, message)` e `ok(data)`; un formato JSON costante
  `{ error: string }` per gli errori. Middleware centrale in `handlers.ts`.
- **Priorità:** 🟡 — **stima: 2h**.

### 3.4 Logging delle request/errori
- **Cosa:** nessuna traccia di cosa succede in produzione.
- **Come:** logger strutturato (livello, path, metodo, user id, tempo, stack errori) con
  rotazione file. Centralizzare in `src/server/logging.ts`.
- **Priorità:** 🟡 — **stima: 2h**.

### 3.5 Gestione errori globale (uncaught / non trattato)
- **Cosa:** un errore non catturato in una route crasha la risposta senza dettagli.
- **Come:** wrapper `try/catch` nelle route + handler Astro per errori non gestiti
  (`src/pages/error.astro` / `onError`). Restituire `500` generico + log del stack.
- **Priorità:** 🟡 — **stima: 1–2h**.

### 3.6 Validazione ambiente all'avvio
- **Cosa:** `db.ts` lancia errore se `DATABASE_URL` manca, ma non valida formato/porte.
- **Come:** validare `DATABASE_URL` (schema, host, user, pass, db) all'avvio; fallire in
  modo chiaro con messaggio.
- **Priorità:** ⚪ — **stima: 30m**.

---

## 4. 🟡 Funzionalità mancanti / modelli dormienti

Lo schema Prisma ha modelli **senza CRUD/UI/API** implementati. Decidere per ognuno:
implementare, usare o rimuovere dallo schema.

| Modello | Uso attuale | Azione consigliata |
|---|---|---|
| `Content` | nessuno | Implementare `/api/content` + pagina blog/listing (previsto nel PRD §6) |
| `ProductImage` (galleria) | nessuno | CRUD galleria prodotto + visualizzazione detail |
| `ProductToProduct` (correlati) | nessuno | UI "prodotti correlati" in admin + restituzione in `getProduct` |
| `StoreHours` (orari) | nessuno | CRUD orari per store + esposizione in detail/store |
| `StoreClosingDate` (chiusure) | nessuno | CRUD date chiusura + controllo disponibilità ordine |
| `Settings` (record id=1) | nessuno | Endpoint per impostazioni globali (durata ordine, email notifiche) |

- **Priorità:** 🟡 — **stima: 4–8h totali** (se tutti implementati).
- **Nota:** se non servono, **rimuoverli dallo schema** ed eseguire `prisma migrate` per
  evitare confusione.

---

## 5. ⚪ Operatività / deploy / monitoring

### 5.1 Endpoint di salute (`/healthz`)
- **Cosa:** verificare disponibilità app + DB per load balancer/monitoring.
- **Come:** `GET /healthz` → `200` se DB rispondente, `503` altrimenti (senza esporre dettagli).
- **Priorità:** ⚪ — **stima: 30m**.

### 5.2 Script `db:reset` / `db:clean`
- **Cosa:** non esiste per ricreare lo schema in locale.
- **Come:** `npm run db:reset` = `prisma migrate reset` + seed; documentare in README.
- **Priorità:** ⚪ — **stima: 30m**.

### 5.3 Backup database
- **Cosa:** MariaDB in DDEV senza backup automatizzato.
- **Come:** script `db:backup` con `mysqldump` programmatico (cron DDEV o hook).
- **Priorità:** ⚪ — **stima: 1h**.

### 5.4 Config produzione (.env prod)
- **Cosa:** `JWT_SECRET` hardcoded in `.env.example`; manca config per prod.
- **Come:** generare secret casuale in prod, abilitare cookie `Secure`/`SameSite=Strict`,
  `httpOnly`, `Max-Age`; caricamento config da variabili d'ambiente, non da file.
- **Priorità:** 🟢 — **stima: 1h**.

### 5.5 HTTPS / proxy
- **Cosa:** il progetto usa self-signed + proxy (`https-proxy.mjs`) in dev.
- **Come:** in prod usare un cert valido (Let's Encrypt / DDEV `ddev nginx-s`) e forzare
  redirect HTTP→HTTPS.
- **Priorità:** 🟡 — **stima: 1–2h**.

---

## 6. 🟡 Test

### 6.1 Test di integrazione API (ordini/stock/auth)
- **Cosa:** nessuna copertura → regressioni su stock/totali/auth non rilevate.
- **Come:** test su `createOrder` (atomicità, stock insufficiente, articoli), `login`
  (USER non approvato), CRUD prodotti con scoping. Framework: `vitest` + `@prisma/client`
  su DB di test (MariaDB effimera o SQLite per unit).
- **Priorità:** 🟢 — **stima: 6–10h**.

### 6.2 Test unitari validazioni
- **Cosa:** prezzi/stock/email non validati.
- **Come:** test sui validatori `zod` (casi limite: NaN, negativi, vuoti).
- **Priorità:** 🟡 — **stima: 2h**.

### 6.3 Test end-to-end login/ordine (opzionale)
- **Come:** Playwright su app in build (`npm run preview`) per flusso registro→login→
  ordine→profilo.
- **Priorità:** ⚪ — **stima: 3–4h**.

---

## 7. 🟡 Documentazione

### 7.1 Aggiornare `README.md`
- **Cosa:** il README descrive uno schema obsoleto (mancano store, clienti, ruoli, API).
- **Come:** rivedere stack, architettura, endpoint, ruoli/stepping, comandi, credenziali seed.
- **Priorità:** 🟡 — **stima: 1–2h**.

### 7.2 Aggiornare `PRD.md` (status)
- **Come:** segnare fasi completate, aggiornare scope e roadmap.
- **Priorità:** ⚪ — **stima: 1h**.

### 7.3 Note di architettura / decisioni
- **Come:** documentare scelte (Prisma `mysql` + adapter mariadb, JWT stateless, scoping
  store) in un file `docs/DECISIONS.md` per futuri sviluppatori.
- **Priorità:** ⚪ — **stima: 1h**.

---

## Priorità di esecuzione consigliata (sprint)

1. **Sprint 1 (sicurezza critico-alto):** 1.1 scoping API, 1.2 cookie Secure, 2.1 order atomico, 2.2 validazioni.
2. **Sprint 2 (robustezza):** 1.3 revoca token, 3.1–3.5 errori/logging/helper, 2.4 cleanup FK.
3. **Sprint 3 (funzionalità):** 4.0 modelli dormienti (implementare o rimuovere).
4. **Sprint 4 (operatività + test):** 5.x, 6.1–6.3, 7.x.

---

_Nota:_ le stime sono approssimative e dipendono dal grado di test automatico scelto.
Prima di implementare 4.0, decidere explicitamente *implementare vs rimuovere* ogni modello
dormiente per evitare schema inflato non usato.
