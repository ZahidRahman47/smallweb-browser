# smallweb-browser

A small web of hand-written HTML sites stored in MongoDB, and a browser for reading them.
It has an address bar, links (including broken ones), back and forward, pages restored as you left them,
a per-person history, full-text search and publishing. Published pages are untrusted and are kept contained.

- `apps/api`: NestJS + Mongoose API
- `apps/web`: Next.js browser UI
- `packages/shared`: address rules and API types used by both

## Requirements

- Node.js 22 or newer (`.nvmrc` says 22) and npm
- A MongoDB database: MongoDB Atlas (a free cluster works) or a local `mongod`

## Setup

```bash
npm install
cp apps/api/.env.example apps/api/.env
```

Then set `MONGODB_URI` in `apps/api/.env`, for example
`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smallweb` or `mongodb://localhost:27017/smallweb`.

## Seed the data

```bash
npm run seed
```

This publishes 10 sites, 7 people and about an hour of browsing history. It is deterministic and safe to run
again: a second run changes nothing.

## Run

```bash
npm run dev
```

- Browser: http://localhost:3000
- API: http://localhost:4000/api (health check: `/api/health`)

Choose who is browsing in the top right, then start at `harbour.zz` or search for a word like `fog`.

## Checks

```bash
npm test            # unit tests for all packages
npm run typecheck
npm run lint
npm run format:check
npm run build
```

## Design

- [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md): functional and non-functional requirements, and the decisions
  (D-1 to D-10) made where the brief left a choice open.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it is built, how the URL drives navigation, and how
  untrusted HTML is contained.
