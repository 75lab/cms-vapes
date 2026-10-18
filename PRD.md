# PRD — CMS E-commerce (Node + Astro + MySQL via DDEV)

**Stato:** bozza per sviluppo veloce (MVP)
**Autore:** TPM/Architect
**Ultimo aggiornamento:** sessione corrente

---

## 1. Contesto e obiettivi

Realizzare un piccolo progetto **e-commerce / gestione contenuti** con focus su gestione dato e persistenza MySQL, sviluppato e eseguito interamente tramite **DDEV**.

Obiettivi:

- MVP funzionante in locale in pochi minuti grazie a DDEV.
- CRUD completo sulle entità principali (prodotti / contenuti).
- Interfaccia interattiva costruita con **Astro**.
- Autenticazione base (login/registrazione) con sessioni server-side.
- Codice modulare, riproducibile, con schema SQL versionato e seed.

**Metrica di successo:** in un ambiente DDEV pulito, `ddev start` + `npm install` + migrazioni + seed → app servita con login funzionante e CRUD operativi.

---

## 2. Scope

### In scope (MVP)

- Modelli dati: **utenti, prodotti/categorie, ordini, contenuti (blog/listing)**.
- API REST per CRUD su tutte le entità.
- UI Astro interattiva (pagine dinamiche + form).
- Autenticazione base: registrazione, login, logout, sessioni server-side.
- DDEV con MySQL 8 + Node, schema SQL versionato, seed dati.

### Out of scope (fuori MVP)

- Pagamenti reali (Stripe/PayPal) → solo stato ordine simulato.
- Ruoli granulari avanzati (solo admin / user base).
- Upload immagini reali → URL/placeholder.
- Email transazionali, search full-text, cache (redis).
- PWA / offline.

---

## 3. Stack tecnico (config standard)

| Strato | Scelta | Versione / note |
|---|---|---|
| Backend | Node.js + Express (o Fastify) | Node 20 LTS |
| Frontend | **Astro** (SSR/ISG) | Astro latest, server Node.js |
| Database | **MySQL 8** | tramite container DDEV |
| ORM / SQL | SQL puro con file di migrazione **oppore Prisma** | da confermare |
| Autenticazione | sessioni server-side (cookie) | `express-session` + bcrypt |
| Ambiente | **DDEV** | stack web+db+node |
| Linguage app | Italiano (interfaccia), sintassi tecnica in EN | — |

> Nota: la scelta SQL-puro-vs-Prisma impatta migrazioni e velocità di sviluppo. Vedi §7.

---

## 4. Architettura

```
┌─────────────── DDEV container ───────────────┐
│                                                │
│  Frontend (Astro, SSR)  ──API REST──▶  Backend │
│        │                              (Node)  │
│        │                                    │   │
│        └──────────── MySQL 8 ────────────────┘  │
└────────────────────────────────────────────────┘
```

- **Backend Node**: espone REST, gestisce logica di business, autenticazione, accesso DB.
- **Astro (SSR)**: renderizza pagine dinamiche, invia form al backend.
- **MySQL 8**: persistenza dati, referenzialità, indici.

Separazione netta: Astro non parla mai al DB direttamente, solo via API.

---

## 5. Modello dati (entità)

| Entità | Campi chiave | Relazioni |
|---|---|---|
| `users` | id, email (unique), password_hash, role, created_at | has_many orders |
| `categories` | id, name, slug | has_many products |
| `products` | id, category_id, name, description, price, stock, image_url | belongs_to category; has_many order_items |
| `orders` | id, user_id, status, total, created_at | belongs_to user; has_many order_items |
| `order_items` | id, order_id, product_id, quantity, price | belongs_to orders/products |
| `content` (blog/listing) | id, title, slug, body, published, author_id | belongs_to users |

Schema SQL completo e seed in `database/` (file `.sql` o definizione Prisma).

---

## 6. Endpoint API (REST)

| Metodo | Path | Descrizione | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Crea utente | public |
| POST | `/api/auth/login` | Ottiene sessione | public |
| DELETE | `/api/auth/logout` | Invalida sessione | required |
| GET | `/api/products` | Lista prodotti (paginato, filtri) | public |
| POST | `/api/products` | Crea prodotto | admin |
| GET | `/api/products/:id` | Dettaglio prodotto | public |
| PUT | `/api/products/:id` | Aggiorna prodotto | admin |
| DELETE | `/api/products/:id` | Elimina prodotto | admin |
| GET | `/api/categories` | Liste categorie | public |
| POST/PUT/DELETE | `/api/categories/:id` | CRUD categorie | admin |
| GET | `/api/orders` | Ordini mio utente | required |
| POST | `/api/orders` | Crea ordine | required |
| GET | `/api/content` | Contenuti pubblicati | public |
| GET/POST/PUT/DELETE | `/api/content/:id` | CRUD contenuti | admin |

---

## 7. Decisione tecnica aperta (da confermare)

**SQL puro vs Prisma?**

- **SQL puro + file migrazione**: meno dipendenze, controllo totale, ma gestione migrazioni manuale.
- **Prisma**: ORM con type-safety, migrazioni generate, seed facile → più veloce in sviluppo.

**Raccomandazione MVP:** Prisma (velocità di sviluppo, type-safety tra Astro e DB).

---

## 8. Roadmap e fasi (priorità MoSCoW)

| # | Fase | Deliverable | Priorità |
|---|---|---|---|
| 1 | Setup DDEV + repo | `ddev start` funziona, stack web+node+mysql, `.ddev/config.yaml` | MUST |
| 2 | Schema SQL + seed | Creazione tabelle, indici, seed dati di test | MUST |
| 3 | Backend API CRUD | Endpoint prodotti/categorie/ordini/content | MUST |
| 4 | Autenticazione | Register/login/logout, sessioni, middleware auth | MUST |
| 5 | Frontend Astro | Pagine dinamiche: home, lista prodotti, dettaglio, carrello form, admin CRUD | SHOULD |
| 6 | Ordinazione | Flusso crea-ordine + calcolo totale | SHOULD |
| 7 | Admin dashboard | Gestione contenuti e prodotti da UI | COULD |
| 8 | Refinement | Paginazione, validazioni, gestione errori, UX | COULD |

---

## 9. Setup DDEV (riproducibile)

File `.ddev/config.yaml` con:

- servizi: `web` (Node), `db` (mysql 8).
- versioni Node fissate.
- script di avvio: migrazioni + seed automatiche al `ddev start` (opzionale, tramite `hooks`).

Comandi di riferimento:

```bash
ddev config --project-type=node --docroot=public
ddev start
npm install && npm run migrate && npm run seed
ddev launch
```

---

## 10. Criteri di accettazione (test)

Criterio di **pass** per ogni fase (test simulati o reali):

1. **Fase 1-2:** `ddev mysql` risponde; tabella `users` esiste con seed ≥ 1 record.
2. **Fase 3:** ogni endpoint REST risponde con codice corretto (200/201/400/404) via curl/test.
3. **Fase 4:** registrazione duplicata per email → errore; login con credenziali valide → sessione attiva.
4. **Fase 5:** pagina prodotto renderizza dati dal DB; form salva tramite API.
5. **Fase 6:** ordine calcola totale = Σ(quantity × price).
6. **End-to-end:** da `ddev start` a app servita con login + CRUD operativi.

---

## 11. Rischi e dipendenze

- Scelta SQL-vs-Prisma non confermata → rallenta fase 2-3.
- Astro SSR + sessioni Node: coesistenza config DDEV (porte, env).
- Gestione errori e validazioni input → evitare SQL injection (query parametrizzate / Prisma).

---

## 12. Prossimi passi

1. Confermare **SQL puro vs Prisma** (§7).
2. Approvare scope MVP.
3. Avviare fase 1 (DDEV + repo).
