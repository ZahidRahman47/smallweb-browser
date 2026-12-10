# Architecture — smallweb-browser

How the system is built to meet [REQUIREMENTS.md](REQUIREMENTS.md). Requirement and decision ids (FR-x, NFR-x, D-x) refer to that document.

## 1. System overview

```mermaid
flowchart LR
  subgraph Tab["Browser tab"]
    UI["Next.js app<br/>(the browser chrome)"]
    F["Sandboxed iframe<br/>(the page being read)"]
    UI -- "srcdoc" --> F
    F -- "postMessage<br/>navigate / scroll" --> UI
  end
  UI -- "REST / JSON" --> API["NestJS API"]
  API --> DB[("MongoDB")]
```

| Part | Responsibility |
|---|---|
| **Web** (`apps/web`) | The browser: address bar, back/forward, page frame, search, history, publish, person picker. Owns session history. |
| **API** (`apps/api`) | The web: sites, revisions, people, visits, search. Validates and sanitises everything that comes in. |
| **Shared** (`packages/shared`) | Types and address rules used by both sides, so they cannot disagree. |
| **MongoDB** | Persistence, uniqueness, full-text index. |

## 2. Repository layout

```
smallweb-browser/
├── apps/
│   ├── api/                         NestJS
│   │   └── src/
│   │       ├── main.ts              bootstrap: prefix, pipes, filters, CORS, helmet
│   │       ├── app.module.ts
│   │       ├── config/              env schema + typed config
│   │       ├── database/            MongoDB connection
│   │       ├── health/              GET /health
│   │       ├── common/              exception filter, address pipe and validator, mongo errors
│   │       ├── modules/
│   │       │   ├── people/          controller · service · repository · schema · mapper
│   │       │   ├── sites/           controller · service · repository · schemas · dto · mapper
│   │       │   │   └── html/        sanitizer · text extractor
│   │       │   ├── visits/          controller · service · repository · schema · dto · cursor
│   │       │   └── search/          controller · service · dto · snippet
│   │       └── seed/                seed command + fixed data (sites as .html files)
│   └── web/                         Next.js (App Router)
│       └── src/
│           ├── app/                 layout, page, error page
│           ├── components/          API status indicator
│           ├── features/
│           │   ├── browser/         the shell, address bar, page view, page state
│           │   ├── navigation/      session stack, useNavigation, restore store, buttons
│           │   ├── frame/           srcdoc builder, bridge script, message guard
│           │   ├── search/  history/  publish/  people/
│           └── lib/api/             typed API client
├── packages/
│   └── shared/                      types, address normalise/validate
├── docs/
└── package.json                     npm workspaces + root scripts

Each app has its own `.env.example` (`apps/api`, `apps/web`).
```

## 3. Backend design

### 3.1 Layers

Every module follows the same shape (NFR-4.2):

```
HTTP ──► Controller ──► Service ──► Repository ──► Mongoose model
          routes,        business     queries only,
          status codes,  rules        no rules
          DTO in/out
```

- **Controller**: no logic; maps HTTP to a service call.
- **Service**: the rules (ownership on publish, revision numbering, sanitising).
- **Repository**: the only class that touches the database. Swappable and mockable in tests.
- **DTOs** validated by a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- A global **exception filter** returns one error shape: `{ statusCode, error, message }` (NFR-3.2).

### 3.2 Data model

```mermaid
erDiagram
  PERSON ||--o{ SITE : authors
  SITE ||--|{ REVISION : has
  PERSON ||--o{ VISIT : makes
  REVISION |o--o{ VISIT : "shown in"

  PERSON { ObjectId _id; string handle UK; string name }
  SITE { ObjectId _id; string address UK; ObjectId authorId; ObjectId currentRevisionId; string title; string text; date createdAt; date updatedAt }
  REVISION { ObjectId _id; ObjectId siteId; int number; string title; string html; string text; date createdAt }
  VISIT { ObjectId _id; ObjectId personId; string address; ObjectId revisionId; bool found; string transition; date at }
```

| Collection | Notes | Indexes |
|---|---|---|
| `people` | Picked from a list; `handle` is a stable slug (`ada`). | `handle` unique |
| `sites` | One per address. Holds a copy of the **current** title and plain text for search. | `address` unique; text index on `title` (weight 3) + `text` |
| `revisions` | Every publish adds one (D-4). `html` is already sanitised. Never updated. | `(siteId, number)` unique |
| `visits` | Append-only (NFR-3.3, D-3). `found: false` for Nowhere (D-5). `transition` ∈ `typed · link · history · search · back_forward · reload`. | `(personId, at desc, _id desc)` |

History is a query over `visits` (D-3); there is no history collection.

### 3.3 API

Prefix `/api`.

| Method | Route | Purpose | Responses |
|---|---|---|---|
| `GET` | `/people` | List people for the picker | 200 |
| `GET` | `/sites/:address` | Current revision of a site | 200 · 404 (Nowhere) · 400 (bad address) |
| `GET` | `/sites/:address/revisions/:revisionId` | An exact revision, for restore on return (FR-5.2) | 200 · 404 |
| `POST` | `/sites` | Publish `{ address, title, html, authorId }` | 201 · 400 · 409 (owned by someone else) |
| `GET` | `/search?q=&limit=` | Ranked full-text search with snippets | 200 |
| `POST` | `/visits` | Record `{ personId, address, revisionId?, transition }` | 201 |
| `GET` | `/people/:id/visits?cursor=&limit=` | Paginated history, newest first | 200 |

Viewing and recording are separate calls on purpose: `GET` stays safe and repeatable (prefetching or retrying never invents a visit), and a visit is recorded only when a page is actually **shown**.

### 3.4 Publishing pipeline

```
DTO validated ─► address normalised (shared rules)
             ─► ownership check (409 if another author owns it)
             ─► html sanitised (allow-list)
             ─► plain text extracted (for search)
             ─► revision n+1 inserted ─► site updated to point at it
```

### 3.5 Search (D-8)

MongoDB `$text` over the `sites` text index, sorted by `textScore`. The snippet is cut from the plain `text` around the first matching term. Text is extracted once at publish time, never per query.

## 4. Frontend design

### 4.1 Rendering

The browser is rendered on the client only (`ClientBrowser`, `ssr: false`). Its state lives in the tab: the back/forward stack and the restore store in `sessionStorage`, the chosen person in `localStorage`. The server can see none of it, so anything it rendered would disagree with the first client render. Site HTML is **never** inserted into the app's own DOM: it only ever goes into a sandboxed iframe (§5).

### 4.2 Session entries and the URL

Every navigation creates a **session entry**:

```ts
type Entry =
  | { key: string; kind: 'site';   address: string }
  | { key: string; kind: 'search'; query: string };
```

The URL is the single source of truth (NFR-2.2) and carries the entry key:

```
/?a=tidepool.zz&e=k7f2q        a site
/?q=tides&e=p91xa              search results
```

- A **new navigation** pushes a new URL with a fresh key (`history.pushState`).
- **Back/forward**, in-app or native, are both just `history.back()` / `history.forward()`; the app reacts to the resulting URL change. Two code paths cannot disagree because there is only one (D-2, FR-4.4).

### 4.3 Knowing whether back/forward are possible

The History API cannot say whether a forward entry exists, so the app keeps a mirror of the tab's stack in `sessionStorage` (per tab, survives reload):

```
push(entry):    stack = stack[0..index] + [entry]; index++     ← forward is discarded (FR-4.3)
popstate(key):  index = stack.indexOf(key)                      ← works for back, forward, or a multi-step jump
canGoBack    =  index > 0
canGoForward =  index < stack.length - 1
```

This is a pure function, fully unit-tested (NFR-2.3).

### 4.4 Restore on return (FR-5)

A **restore store** in `sessionStorage`, keyed by entry key:

| Entry kind | What is saved | When |
|---|---|---|
| `site` | `revisionId` shown, `scrollY` | revision on show; scroll reported by the frame (throttled) |
| `search` | results returned, `scrollY` | on show; on scroll |

When an entry is shown again by back/forward, the saved revision is fetched (not the current one) and the scroll position is passed into the frame, which scrolls before first paint. Search results come from the store, not a new query, so they are exactly the ones that were left.

### 4.5 Page states (D-10)

Not stored, but derived:

| State | Derived from |
|---|---|
| Typed | address-bar draft ≠ current entry address |
| Loading | fetch for current entry in flight |
| Shown | fetch returned 200 → visit recorded |
| In history | current person has an earlier visit to this address |
| Nowhere | fetch returned 404 (or address invalid) → visit recorded with `found: false` |

### 4.6 Visit recording

`POST /visits` fires once per **shown** entry, with the transition known at navigation time: `typed`, `link`, `history`, `search`, or `back_forward` / `reload` when reached by a URL change rather than a push.

## 5. Containing untrusted HTML (NFR-1, D-7)

Two independent layers. Either alone still contains the page.

### Layer 1: sanitise on publish (`apps/api/.../sites/html/html-sanitizer.ts`)

An allow-list sanitiser runs before anything is stored:

- **Kept:** structural and text tags (headings, paragraphs, lists, tables, `a`, `em`, `strong`, `blockquote`, `pre`, `code`…), `style` attributes and `<style>` blocks.
- **Removed:** `<script>`, every `on*` handler, `javascript:` URLs, `<form>`, `<iframe>`, `<object>`, `<embed>`, `<meta>` (incl. refresh), `<base>`, `<link>`, external `src`.

### Layer 2: sandbox at render time (`apps/web/.../frame/`)

```html
<iframe sandbox="allow-scripts" srcdoc="…" referrerpolicy="no-referrer">
```

- **`sandbox` without `allow-same-origin`**: the page runs in an opaque origin. It cannot read or change the app's DOM, cookies or storage.
- **No `allow-top-navigation`, `allow-popups`, `allow-forms`, `allow-modals`**: it cannot navigate the app, open windows, submit, or show dialogs.
- **A CSP inside the `srcdoc`**:
  ```
  default-src 'none'; style-src 'unsafe-inline'; img-src data:;
  script-src 'nonce-<random per render>'; form-action 'none'; base-uri 'none'
  ```
  Only the app's own bridge script (carrying the nonce) can run. Anything that got past layer 1 cannot execute, and nothing can be loaded from a network.
- **`allow-scripts` is there only for the bridge script**, which intercepts link clicks and reports scroll position.

### The bridge, and trusting its messages (NFR-1.4)

```
iframe ──► { type: 'navigate', href }      on link click (default prevented)
iframe ──► { type: 'scroll', y }           throttled
```

The parent accepts a message only if `event.source === iframe.contentWindow` **and** it matches a strict schema. `href` is then normalised with the shared address rules; anything that is not a valid address goes to Nowhere. The page never navigates itself.

### What authors lose

No JavaScript, no forms, no external images, fonts or stylesheets, no embeds, no redirects. They keep HTML structure, inline and embedded CSS, and links to any address.

## 6. Seed (FR-10)

- `npm run seed` runs a standalone Nest application context, reusing the same services as the API (sites are published through the real pipeline, so seeded HTML is sanitised like anything else).
- **Idempotent:** people are upserted by `handle`, sites by `address`, revisions by `(siteId, number)`, visits by a fixed `seedKey`. Running twice changes nothing.
- **Deterministic:** all content is fixed in the repo (`seed/data/*.html`), and visit times are offsets from a fixed base timestamp, never `Date.now()`.

## 7. Cross-cutting

| Concern | Approach |
|---|---|
| Config | `@nestjs/config` with a validated schema; `.env.example` documents every variable (NFR-5.1). |
| Security headers | `helmet` on the API; CORS limited to the web origin. |
| Errors | One global filter, one error shape; the web client maps errors to friendly messages (NFR-5.3). |
| Address rules | One module in `packages/shared`, used by the address bar, link handling, the API and the seed. |
| Testing | Unit tests (Jest) for address rules, sanitiser, text extraction, search snippets, history cursor, the sites, visits and search services, session stack, restore store, frame document and messages, and the publish form. |
| Code style | ESLint + Prettier shared at the root (NFR-4.4). |
