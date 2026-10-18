# cms-vape

CMS e-commerce per **vaporizzatori/cig**: catalogo prodotti, carrello, ordini e area di amministrazione.

È un'app **single** costruita con [Astro](https://astro.build/) in **server mode** (adapter Node): frontend SSR + API REST + autenticazione vivono nello stesso processo, senza bridge HTTP esterni.

---

## Stack tecnologico

| Strato | Scelta |
|---|---|
| Framework | **Astro 7** (`@astrojs/node`, `mode: "server"`) |
| ORM / DB | **Prisma 7** con adapter MariaDB/MySQL (`@prisma/adapter-mariadb`) |
| Autenticazione | **JWT** (`jsonwebtoken`) + hash password con **bcryptjs**, cookie `HttpOnly` |
| Database | **MariaDB 11.8** fornito da [DDEV](https://ddev.com/) su `localhost:3306` |

---

## Architettura

```
src/
├── layouts/Layout.astro        # Layout globale + header (link auth)
├── pages/
│   ├── index.astro             # Catalogo prodotti (paginato)
│   ├── product/[id].astro      # Dettaglio prodotto
│   ├── carrello.astro          # Carrello (cookie stateless)
│   ├── login.astro             # Accedi (POST form → cookie token)
│   ├── register.astro          # Registrati
│   ├── logout.astro            # Invalida sessione
│   ├── profilo.astro           # Storia ordini (richiede token)
│   ├── admin.astro             # CRUD prodotti (richiede ADMIN)
│   └── api/[...rest].ts        # Catch-all API REST (dispatch per path+metodo)
└── server/
    ├── db.ts                   # Client Prisma (da DATABASE_URL)
    ├── auth.ts                 # signToken / verifyToken / getTokenFromCookie
    └── api/
        ├── products.ts         # Servizi CRUD prodotti
        ├── orders.ts           # Servizio creazione/lista ordini
        └── handlers.ts         # Dispatcher GET/POST/PUT/DELETE per path

prisma/
├── schema.prisma              # Modelli: User, Category, Product, Order, OrderItem, Content
├── seed.ts                    # Dati iniziali (admin + user di test)
└── migrations/                # Migrazione iniziale
```

### Separazione degli strati
1. **Route** (`pages/api/[...rest].ts`) — parsing request + validazione auth via cookie.
2. **Servizi** (`server/api/*.ts`) — logica di business CRUD.
3. **Modello** (Prisma) — accesso al database.

---

## Prerequisiti

- [DDEV](https://ddev.com/docs/) (per il database MariaDB locale)
- Node.js 24+

---

## Installazione e setup

```bash
# 1. Dipendenze
npm install

# 2. Avvia l'ambiente DDEV (database MariaDB su localhost:3306)
ddev start

# 3. Configura le variabili d'ambiente
cp .env.example .env

# 4. Crea lo schema nel database ed esegui il seed
npm run migrate      # prisma generate + prisma migrate dev
npm run seed         # crea admin + user di test
```

> `.env` viene caricato automaticamente da `astro.config.mjs` (`import "dotenv/config"`),
> quindi non serve riavviare nulla dopo averlo modificato.

---

## Dati di accesso (area riservata)

Creati dal `seed`. Accedi da `/login`; l'area di gestione è `/admin`.

| Ruolo | Email | Password |
|---|---|---|
| **ADMIN** | `admin@cms-vape.local` | `admin123` |
| **USER** | `user@cms-vape.local` | `user123` |

Per gestire prodotti (creare/modificare/eliminare) è necessario il ruolo **ADMIN**.

---

## Script disponibili

```bash
npm run dev          # server di sviluppo (port 80)
npm run build        # build di produzione in dist/
npm run preview      # avvia la build in un server Node (port 80)

npm run db:generate  # prisma generate (genera il client)
npm run db:migrate   # prisma migrate dev (applica le migrazioni)
npm run db:push      # prisma db push (spinge lo schema senza migrazione)
npm run migrate      # db:generate + db:migrate
npm run seed         # inserisce i dati iniziali
```

---

## Endpoint API

Tutti sotto `/api/`, gestiti da `pages/api/[...rest].ts` (dispatch per path + metodo HTTP).

| Metodo | Path | Autenticazione | Descrizione |
|---|---|---|---|
| GET | `/api/products?page=&limit=&categoryId=` | — | Lista prodotti paginata |
| GET | `/api/products/:id` | — | Dettaglio prodotto |
| POST | `/api/products` | ADMIN | Crea prodotto |
| PUT | `/api/products/:id` | ADMIN | Modifica prodotto |
| DELETE | `/api/products/:id` | ADMIN | Elimina prodotto |
| GET | `/api/orders` | Utente autenticato | Ordini dell'utente loggato |
| POST | `/api/orders` | Utente autenticato | Crea ordine |

**Autenticazione:** il token JWT è contenuto nella cookie `token` (`HttpOnly`, `SameSite=Lax`),
emesso in `/login` e `/register`.

---

## Schema database

Modelli (`prisma/schema.prisma`):

- **User** — `id`, `email` (unico), `passwordHash`, `role` (`USER`|`ADMIN`), `createdAt`
- **Category** — `id`, `name`, `slug` (unico)
- **Product** — `id`, `categoryId?`, `name`, `description?`, `price` (Decimal 10,2), `stock`, `imageUrl?`
- **Order** — `id`, `userId`, `status` (`PENDING`|`PAID`|`SHIPPED`|`CANCELLED`), `total` (Decimal 10,2), `createdAt`
- **OrderItem** — `id`, `orderId`, `productId`, `quantity`, `price` (Decimal 10,2)
- **Content** — `id`, `authorId`, `title`, `slug` (unico), `body?`, `published`, `createdAt`

---

## Note di implementazione

- I prezzi sono gestiti come `Decimal` (evita errori float); la visualizzazione usa sempre due decimali.
- Il carrello è **stateless**: lo stato è contenuto nella cookie `cart` (JSON), senza sessione server.
- L'autenticazione si basa su JWT non revocabelli per 7 giorni (variare `JWT_SECRET` in produzione).
