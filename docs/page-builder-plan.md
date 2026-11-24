# Piano di sviluppo: Page Builder CMS (Pagine + Articoli)

## 0. Contesto del progetto

- **Stack**: Astro 5.x (SSR, output server), Tailwind CSS v4, Prisma 7/MariaDB.
- **Admin**: file `.astro` in `src/pages/admin/`, API layer in `src/server/api/handlers.ts`.
- **Pubblico**: `index.astro` (catalogo prodotti), `product/[id].astro` (dettaglio prodotto).
- **CMS**: modello `Content` con `type: PAGE | ARTICLE`, `title`, `slug`, `published`.
- **Componenti esistenti**: solo 2 (`AdminNav.astro`, `BrandCard.astro`). Nessun rendering di contenuti generici sul sito pubblico.

> **Vincolo CLAUDE.md**: "tocca solo quello che ti ho chiesto". Scrivere il piano in un file MD prima di implementare.

---

## 1. Schema Database — da `body: String?` a `content: Json?`

### 1.1 Schema attuale (da modificare)

```prisma
model Content {
  id        Int         @id @default(autoincrement())
  authorId  Int
  type      ContentType @default(ARTICLE)
  title     String
  slug      String      @unique
  body      String?           ← DA RIMUOVERE/CONVERTIRE
  published Boolean   @default(false)
  createdAt DateTime        @default(now())
  updatedAt DateTime        @updatedAt
}
```

### 1.2 Schema target (da implementare)

```prisma
model Content {
  id        Int         @id @default(autoincrement())
  authorId  Int
  type      ContentType @default(ARTICLE)
  title     String
  slug      String      @unique
  content   Json?           ← array di blocchi { type, props }
  published Boolean   @default(false)
  createdAt DateTime        @default(now())
  updatedAt DateTime        @updatedAt
}
```

### 1.3 Formato dei blocchi (JSON)

Ogni blocco: `{ "type": "<TipoBlocco>", "props": { ... } }`

| Tipo | Props (Campi) | Descrizione |
|------|---------------|-------------|
| `Hero` | `title: String`, `subtitle?: String`, `ctaText?: String`, `ctaUrl?: String` | Titolo grande con sottotitolo e CTA (usato nell'header nav). |
| `Text` | `heading?: String`, `body: String` | Paragrafo o titolo + corpo (usato come contenuto). |
| `Image` | `src: String`, `alt?: String`, `size: "full" \| "half"` | Immagine (usata da `product/[id].astro`). |
| `Grid` | `items: Array<{ title: String, description?: String }>`, `gridType: "card" \| "list"` | Riga di item (usato da `index.astro`: `.grid .card`). |
| `Divider` | — (nessuna prop) | Separatore visivo (usato da `register/thanks.astro`). |
| `Cta` | `text: String`, `url: String`, `variant: "primary" \| "secondary"` | Bottone link (usato da `login.astro` / `register.astro`). |
| `Columns` | `cols: 2 \| 3`, `items: Array<{ title?: String, body?: String }>`. | Layout a N colonne (usato da `profilo.astro`). |

---

## 2. Blocchi di Rendering (lato pubblico)

**Obiettivo**: un componente Astro che legge il JSON `content` e restituisce HTML.

### 2.1 File da creare: `src/components/ContentRenderer.astro`

```
// ContentRenderer.astro (Astro server-component)
import Hero from "./Content/Hero.astro";
import TextBlock from "./Content/TextBlock.astro";
import ImageBlock from "./Content/ImageBlock.astro";
import GridBlock from "./Content/GridBlock.astro";
import DividerBlock from "./Content/DividerBlock.astro";
import CtaBlock from "./Content/CtaBlock.astro";
import ColumnsBlock from "./Content/ColumnsBlock.astro";

function render(content: Json | null) {
  if (!content) return <p class="text-slate-400 text-sm">Contenuto vuoto.</p>;
  const blocks = (content as any[]);
  return <div class="space-y-6">{blocks.map(b => renderBlock(b))}</div>;
}

// Mappa type → componente Astro con props.
```

### 2.2 File da creare (7 blocchi): `src/components/Content/*.astro`

| File | Da cosa deriva |
|------|----------------|
| `Hero.astro` | Header nav (logo + tagline) da `Layout.astro` → stile simile. |
| `TextBlock.astro` | Paragrafo da `product/[id].astro` → `<article class="card">`. |
| `ImageBlock.astro` | Immagine da `product/[id].astro` → `<img>` con prop size. |
| `GridBlock.astro` | Riga da `index.astro` → `.grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)) }`. |
| `DividerBlock.astro` | Separatore da `register/thanks.astro` → `<hr>` con classe Tailwind. |
| `CtaBlock.astro` | Bottone da `login.astro`/`register.astro` → `.btn { bg-blue-600 }`. |
| `ColumnsBlock.astro` | Grid form da `profilo.astro` → grid a N colonne. |

### 2.3 File da modificare: `src/pages/[...slug].astro` (nuova pagina pubblica)

Creare una **pagina catch-all** che:
- Legge `Content` per `slug`.
- Emette il contenuto con `ContentRenderer.astro`.
- Supporta sia pagine (`type=PAGE`) che articoli (`type=ARTICLE`).

---

## 3. Editor Content (lato admin)

**Obiettivo**: un componente React che sostituisce il `<textarea>` esistente in `articles.astro`/`pages.astro`.

### 3.1 File da creare: `src/components/ContentEditor.tsx` (React)

Requisiti dell'editor:
- **Palette laterale** con blocchi disponibili (drag-and-drop → click-to-add o drag).
- **Lista blocchi** nel documento: ogni blocco è un card espandibile con le sue props editabili.
- **Drag-and-drop** per riordinare blocchi (usando `@dnd-kit` o nativo HTML5 drag).
- **Inserimento/rimozione** blocchi da dentro il blocco (frecce ↑↓ + pulsante elimina).
- **Salvataggio**: quando l'utente preme "Aggiorna" nel form di `articles.astro`, il JSON strutturato del ContentEditor è inviato al server (via `fetch('/api/content', { method: "PUT" })`) e il campo `content` del Content viene popolato.

### 3.2 Dipendenze da aggiungere (solo se necessario)

| Libreria | Scopo | Sostituto? |
|----------|-------|------------|
| `@dnd-kit` (core + sortable) | Drag-and-drop blocchi | No — nessun drag-and-drop nativo in Astro senza React. |
| `lodash-es` (opzionale) | Funzioni utilità JSON | No — JS nativo + `remeda`. |

> **Alternativa**: editor Astro-based (senza React) con bottoni "Aggiungi blocco" + frecce ↑↓. Risparmiarebbe il React bundling, ma l'UI sarebbe meno fluida.

### 3.3 File da modificare: `src/pages/admin/articles.astro` + `pages.astro`

- Sostituire il `<textarea>` con un contenitore React `<ContentEditor />`.
- Aggiungere `action: "/api/content"` con l'oggetto JSON salvato.

---

## 4. Gestione degli URL — nuova pagina catch-all

**Problema**: non c'è un modo per visualizzare un articolo o una pagina sul sito pubblico.

**Soluzione**: creare `src/pages/article/[slug].astro` (con `[...slug]` → solo slug per semplicità).

```astro
// src/pages/article/[slug].astro (Astro server-component)
import Layout from "@layouts/Layout.astro";
import ContentRenderer from "@components/ContentRenderer.astro";

const slug = Astro.params.slug;
const entry = await prisma.content.findFirst({ where: { slug, published: true } });

if (!entry) return new Response("Not Found", { status: 404 });
---

<Layout title={entry.title} auth={null}>
  <article class="card">
    <h1>{entry.title}</h1>
    <ContentRenderer content={entry.content} />
  </article>
</Layout>
```

---

## 5. Riepilogo file da creare/modified

| # | File (percorso) | Azione | Note |
|---|------------------|--------|------|
| 1 | `prisma/schema.prisma` (riga Content) | **Modifica** → sostituire `body: String?` con `content: Json?` | Migration SQL. |
| 2 | `prisma/migrations/XXXXX_add_content_json` (migration.sql) | **Nuovo** → `ALTER TABLE Content ADD COLUMN content JSON; ALTER TABLE Content DROP COLUMN body` | Schema update. |
| 3 | `src/components/Content/Hero.astro` | **Nuovo** | Hero section. |
| 4 | `src/components/Content/TextBlock.astro` | **Nuovo** | Testo + heading. |
| 5 | `src/components/Content/ImageBlock.astro` | **Nuovo** | Immagine full/half. |
| 6 | `src/components/Content/GridBlock.astro` | **Nuovo** | Grid di card. |
| 7 | `src/components/Content/DividerBlock.astro` | **Nuovo** | Separatore. |
| 8 | `src/components/Content/CtaBlock.astro` | **Nuovo** | Bottone link. |
| 9 | `src/components/Content/ColumnsBlock.astro` | **Nuovo** | Layout a N colonne. |
| 10 | `src/components/ContentRenderer.astro` | **Nuovo** | Mapper: `{ type, props } → Astro component`. |
| 11 | `src/pages/article/[slug].astro` (o `[...slug]`) | **Nuovo** | Pagina pubblica: legge Content + render. |
| 12 | `src/components/ContentEditor.tsx` (React) | **Nuovo** | Editor con palette + drag-drop. |
| 13 | `src/pages/admin/articles.astro` | **Modifica** → integrare `<ContentEditor />`. |
| 14 | `src/pages/admin/pages.astro` | **Modifica** → integrare `<ContentEditor />`. |
| 15 | `src/server/api/content.ts` | **Modifica** → aggiungere funzione `updateContent(id, { title, slug, content })`. |

---

## 6. Ordine di implementazione (dipendenze)

```
Step A — DB: schema + migration
   ↓
Step B — Rendering (pubblico): ContentRenderer + 7 blocchi + pagina catch-all
   ↓
Step C — Editor (admin): ContentEditor.tsx + patch articles/pages.astro
   ↓
Step D — Patch API content.ts (update con campo `content`)
```

Ogni step è indipendente e compilabile. Al termine dello Step B il sito può già visualizzare pagine statiche (senza editor).

---

## 7. Risorse riutilizzabili (già esistenti, da non riscrivere)

| Da | Dove | In che blocco |
|----|------|---------------|
| `.grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)) }` | `src/layouts/Layout.astro` CSS → blocco `GridBlock` |
| `<article class="card">` con immagine + form | `src/pages/product/[id].astro` → blocco `TextBlock` / `ImageBlock` |
| Header nav (bg-dark + logo "cms-vape" + `.card`) | `src/layouts/Layout.astro` → blocco `Hero` (stile) |
| `.btn { background: #2563eb; color: #fff }` + `.secondary` | `src/layouts/Layout.astro` CSS → blocco `Cta` (bottone) |
| Footer (JS-injected, globale) | `src/layouts/Layout.astro` → **non toccare**, è rendering globale del sito. |
| Login/Register modals (`.modal-backdrop` con `backdrop-filter: blur(4px)`) | `src/layouts/Layout.astro` → **non toccare**, modali globali. |
| `System UI` font, Tailwind 4 + custom `.card`, `.grid { grid-template-columns: ... }` | `src/layouts/Layout.astro` → **tutti i blocchi ereditano queste classi**. |
| `Remeda` (libreria di funzioni JS) → già presente in `node_modules/remeda` | Editor utilities (deep-clone, map/flatten). |

---

## 8. Criteri di accettazione (test)

| # | Test | Come verifico |
|---|------|--------------|
| 1 | La migration applica `content: JSON` senza perdere dati esistenti (body → content con un array `{ type: "text", body: ... }` migrato). | `prisma migrate deploy --preview-feature` su staging DB. |
| 2 | Creare un articolo con 3 blocchi (hero, text, image) e salvare → il JSON è corretto. | POST `/api/content` con `{ content: [{type:"hero",...}] }`. |
| 3 | Aprire un articolo sul sito pubblico (`/article/slug`) → il contenuto è renderizzato correttamente. | Aprire `/test-article` sul sito e ispezionare HTML con DevTools. |
| 4 | Riordinare blocchi nell'editor (drag-drop) → l'ordine JSON salvato è corretto. | Drag 3 blocchi, premo "Aggiorna", reload pagina pubblica → ordine diverso. |
| 5 | Eliminare un blocco nell'editor → il `content` JSON non contiene più quel tipo. | Eliminazione, reload, assenza nel DOM pubblico. |
| 6 | Contenuto vuoto (`content: null`) → pagina pubblica mostra un placeholder testuale. | Nessuna sezione nel JSON → "Nessun contenuto." |

---

## 9. Rischi/Note

- **Backward compatibility**: record `Content` esistenti (già creati con il campo `body`) devono migrare automaticamente o essere gestiti dal server (fallback: se `content` è null, restituire un `{ type: "text", body }` generato dal valore `body`).
- **MariaDB JSON**: MariaDB supporta tipi JSON con `JSON_EXTRACT` ma non è lo standard SQL. Prisma mappato come `Json?` con `@map("content")`.
- **Drag-and-drop**: l'oggetto `@dnd-kit` richiede React 18+. Se il React del progetto (versione), potrebbe incompatibilità.

---

*Documento generato il 20/11/2026 da Claude Code (sessione page-builder). Revisionare prima dello sviluppo.*
