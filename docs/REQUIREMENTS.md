# Requirements — smallweb-browser

## 1. Goal

A small, self-contained web: a few hundred one-page websites written by different people and stored in a database, plus the browser used to read them. The browser runs as a web application in a normal browser tab. It must behave the way people expect a browser to behave: addresses, links, back, forward, history and search must all be **correct**, not just present.

Two halves have to agree:

- **The web**: the content (sites, addresses, links) and the record of who visited what.
- **The browser**: the product people use to read, navigate, search and publish.

## 2. Actors

| Actor | Description |
|---|---|
| **Reader** | Browses the web. Picked from a list of people (no login). Owns their own history. |
| **Publisher** | Adds a site. Also picked from the same list of people. |

One person can be both. There are no accounts, passwords or roles.

## 3. Glossary

| Term | Meaning |
|---|---|
| **Site** | A single page of HTML published at its own address. Has a title, a body and an author. |
| **Address** | The name a site lives at, e.g. `tidepool.zz`. The only thing typed into the address bar, and the only thing a link can point at. |
| **Link** | A pointer from inside a page to an address. The address may or may not exist. |
| **Visit** | A recorded fact: *this person* arrived at *this address* at *this time*, *this way* (typed, link, history, search, back/forward). |
| **Session history** | The back/forward stack of the current browser tab. |
| **History** | The per-person, persisted list of visits. |
| **Nowhere** | The result of asking for an address that has no site. |

## 4. Functional requirements

### FR-1 Address bar
- **FR-1.1** A reader can type an address and go to it.
- **FR-1.2** Input is normalised before lookup (whitespace trimmed, lower-cased, an optional scheme prefix removed).
- **FR-1.3** The address bar always shows the address of the page currently displayed, including after back, forward, link and history navigation.
- **FR-1.4** Invalid input (not a well-formed address) is rejected with a clear message and nothing is navigated or recorded.

### FR-2 Viewing a site
- **FR-2.1** Going to an existing address displays that site's page with its title.
- **FR-2.2** Going to an address with no site displays a **Nowhere** page that names the address asked for.
- **FR-2.3** A loading state is shown between asking for a page and showing it.

### FR-3 Links
- **FR-3.1** Clicking a link inside a displayed page navigates the browser to the linked address.
- **FR-3.2** Links to addresses that do not exist lead to the Nowhere page (FR-2.2); they are followed, not blocked.
- **FR-3.3** Following a link is indistinguishable, for back/forward and history, from any other navigation.

### FR-4 Back and forward
- **FR-4.1** Back returns to the previous entry in the session history; forward returns to the next one.
- **FR-4.2** Back and forward are disabled when there is nothing to go to.
- **FR-4.3** Navigating anywhere new after going back **discards** all forward entries.
- **FR-4.4** The native browser back/forward buttons behave the same as the in-app ones.
- **FR-4.5** Back/forward work across every kind of entry: sites, Nowhere pages and search results.

### FR-5 Restore on return
- **FR-5.1** A page returned to with back or forward is shown **as it was left**: same content and same scroll position.
- **FR-5.2** If the site has been republished since, the reader still sees the version they left (see D-4).
- **FR-5.3** A search results page returned to shows the same query, the same results and the same scroll position.

### FR-6 History
- **FR-6.1** Every page shown is recorded as a visit for the current person, with the address, time, and how they got there.
- **FR-6.2** A person can view their own history, newest first, as a scrollable list (paginated for long histories).
- **FR-6.3** Clicking a history entry navigates to that address (a new navigation, recorded as such).
- **FR-6.4** History belongs to a person: switching person shows that person's history only.

### FR-7 Search
- **FR-7.1** A reader can search across every site by the text written in the page, not only the title.
- **FR-7.2** Results are ranked by relevance and show the title, address and a short snippet.
- **FR-7.3** Clicking a result navigates to the site (recorded as a visit from search).
- **FR-7.4** Going back from a result returns to the results page (FR-5.3).
- **FR-7.5** A search with no matches shows an empty state, not an error.

### FR-8 Publish
- **FR-8.1** A publisher can add a site by giving an address, a title and a page of HTML.
- **FR-8.2** The author is chosen from the list of people.
- **FR-8.3** The address is validated and normalised with the same rules as the address bar.
- **FR-8.4** Publishing to an address owned by another author is rejected; publishing to one's own address adds a new revision (see D-4).
- **FR-8.5** After publishing, the publisher can go straight to the new site, and it is immediately searchable.

### FR-9 People
- **FR-9.1** The current person is chosen from a list; the choice persists across page reloads.
- **FR-9.2** Switching person changes whose history new visits go to; back and forward are left as they are (see D-6).

### FR-10 Seed data
- **FR-10.1** A single command populates the database.
- **FR-10.2** About 10 sites with real prose, linked enough to wander several steps without turning back, including links to addresses that do not exist.
- **FR-10.3** A handful of people, with at least two authors owning more than one site.
- **FR-10.4** About an hour of browsing history across those people: repeat visits, at least one long trail, and at least one person who has visited nearly every site.
- **FR-10.5** **Idempotent**: running the seed twice does not duplicate anything.
- **FR-10.6** **Deterministic**: the same command always produces the same sites at the same addresses, so a recorded walkthrough can be repeated exactly.

## 5. Non-functional requirements

### NFR-1 Security: containing untrusted HTML (non-negotiable)
- **NFR-1.1** Published HTML must never execute in, read from, or alter the browser's own interface (no access to its DOM, storage, cookies or navigation).
- **NFR-1.2** Published HTML must not be able to navigate the top-level window, open popups, submit forms, or load resources from the network.
- **NFR-1.3** Containment is enforced by explicit, named code that can be pointed at, with more than one layer (defence in depth), not by assuming authors will behave.
- **NFR-1.4** Messages coming out of a displayed page are treated as untrusted input and validated before use.
- **NFR-1.5** The cost to authors (what they can no longer write) is documented.

### NFR-2 Correctness of navigation (non-negotiable)
- **NFR-2.1** Back, forward, restore on return and history hold under every navigation path: typed, link, history, search, native back/forward, reload.
- **NFR-2.2** Navigation state lives in a single source of truth so that the UI, the address bar and the session history cannot disagree.
- **NFR-2.3** Navigation logic is covered by unit tests.

### NFR-3 Data integrity
- **NFR-3.1** Addresses are unique (enforced by a database index, not only by application code).
- **NFR-3.2** All API input is validated at the boundary; invalid input returns a `400` with a consistent error shape.
- **NFR-3.3** Visits are append-only: history is never rewritten.

### NFR-4 Maintainability
- **NFR-4.1** TypeScript end to end, with types shared between frontend and backend.
- **NFR-4.2** Backend follows a layered architecture: module, controller (HTTP), service (business rules), repository (persistence), DTOs (validated contracts).
- **NFR-4.3** Frontend separates UI components, state/navigation logic (hooks) and a typed API client.
- **NFR-4.4** Consistent linting and formatting across the repo.

### NFR-5 Operability
- **NFR-5.1** Configuration (database URI, ports, API URL) comes from environment variables, with an `.env.example`.
- **NFR-5.2** The whole system runs locally with a few documented commands: install, seed, run.
- **NFR-5.3** Errors are logged on the server; the client shows friendly messages, never raw stack traces.

### NFR-6 Performance (proportionate to the scale)
- **NFR-6.1** Lookups by address and search queries are served by indexes.
- **NFR-6.2** History is paginated so a long history doesn't load all at once.

### NFR-7 Usability and accessibility
- **NFR-7.1** Keyboard support: Enter in the address bar navigates; controls are focusable buttons with labels.
- **NFR-7.2** The interface clearly shows the current person, the current address and the loading state.

## 6. Out of scope

These are deliberately not built:

- Authentication, accounts, roles, permissions
- Bookmarks, tabs, extensions, downloads
- Images or other hosted assets; any real network access from pages
- Scripts written by site authors (a consequence of NFR-1)
- Multi-page sites or paths within an address
- Native shells (Electron, desktop packaging)
- Deleting sites or clearing history

## 7. Design decisions

Decisions the requirements leave open, and the choice made for each.

| # | Question | Decision | Why |
|---|---|---|---|
| D-1 | What does an address look like? | A lower-case name ending in `.zz`, e.g. `tidepool.zz`. Letters, digits and hyphens. No paths. | Simple, unambiguous, impossible to confuse with a real URL. |
| D-2 | Where does the session history (back/forward) live? | In the real browser history (History API), with each entry carrying its own id and state. | Native and in-app back/forward then cannot disagree (FR-4.4, NFR-2.2). |
| D-3 | Is history stored or derived? | **Derived** from append-only visits. There is no separate history table. | One source of truth; history can never drift from what actually happened. |
| D-4 | Does publishing replace a page or add to it? | Adds a **revision**. A visit and a session entry remember which revision was shown. | Makes "the page that was left" literally true, even after a republish. |
| D-5 | Is a visit to a Nowhere address recorded? | Yes, marked as not found. | It happened; real browsers record it too. |
| D-6 | What happens to back/forward when switching person? | Nothing: back and forward are kept. Only visits made after the switch go to the new person. | Back and forward belong to the tab, as in a real browser; history belongs to the person. Resetting the tab's history is not something a web page can do, so promising it would be false. |
| D-7 | How is published HTML contained? | Sanitised on publish (scripts, event handlers, forms, meta-refresh and external resources removed), then rendered in a sandboxed iframe with a strict Content-Security-Policy. Link clicks are reported to the browser by a small trusted script, never followed by the page itself. | Two independent layers (NFR-1.3); either one alone still contains the page. |
| D-8 | Where is search computed? | In MongoDB, using a text index over the title and the page's plain text (extracted from the HTML on publish). | Ranked full-text search with no extra infrastructure; the text is extracted once, not on every query. |
| D-9 | Are search results part of back/forward? | Yes, a search is a session entry of its own. | Required for "return to results" (FR-7.4). |
| D-10 | Do page states (typed, loading, shown, nowhere…) get stored? | No, they are **derived** from navigation state and the fetch result. | Stored state can disagree with reality; derived state cannot. |

## 8. Traceability

| Requirement | Delivered in branch |
|---|---|
| Project setup, NFR-4, NFR-5 | `chore/project-setup` |
| FR-8 (API), FR-9 (API), NFR-3 | `feature/sites-api` |
| FR-10 | `feature/seed` |
| FR-1, FR-2, FR-3, NFR-1 | `feature/browser-core` |
| FR-4, FR-5, NFR-2 | `feature/navigation` |
| FR-6 | `feature/history` |
| FR-7 | `feature/search` |
| FR-8 (UI) | `feature/publish-ui` |
| Run commands | `docs/readme` |
