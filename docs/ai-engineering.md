# AI engineering

## How AI was used

Claude Code wrote the code, tests and documentation from a brief that fixed the business rules, stack,
reliability design and scope. The human owner set those constraints and priorities and is accountable for
the result.

Claude Code reported working sequentially without delegation during implementation. The commit history
shows the progression from discovery to delivery. Codex independently reviewed the implementation afterward.

Order of work: discovery and architecture, workspace, API and database, tests, UI, browser verification,
clean-clone verification.

## Decisions made during implementation

| Decision | Reason |
|---|---|
| `node:sqlite` rather than a native SQLite package | No compiler or prebuilt binary needed on a clean clone |
| Added `GET` and `PUT /api/simulation` | The demo needs an explicit, repeatable failure switch |
| Added a `timeout` simulation mode | Makes the bounded timeout demonstrable |
| Append-only history enforced by SQL triggers | Immutability should not rest on the absence of an endpoint |
| No manual re-send | Outside the agreed scope; recorded as a limitation |

## Findings and corrections

- The unreachable-endpoint test first used port 9, which `fetch` may refuse without connecting. It now
  uses a port that was just released and asserts `ECONNREFUSED`.
- A status change moves a card to another column and unmounts it, which would drop callbacks passed to
  that call. Outcome messages are therefore handled in the shared update hook.
- The edit form sends only changed fields, so it does not overwrite a colleague's edit to another field.

## Implementation verification reported by Claude Code

**Automated** (`npm test`, 22 passing): creation, validation, assignment, filtering, persistence across a
reopen, delivery success, HTTP failure, timeout, unreachable endpoint, no event for an unchanged status,
event committed before delivery, rollback when the event cannot be stored, and append-only history.

**By hand in a browser:** form validation, creation, assignment, status change, editing, priority filter,
successful and failed notification messages, Integrations and Activity views, and the phone-width board.

**On a clean clone:** `npm ci`, tests, production build, start, and data surviving a restart.

**Not verified:** screen readers, browsers other than the built-in Chromium one, operating systems other
than Windows, Node versions other than 26, and behaviour under load.

## Independent engineering review — 2026-12-16

- **Scope.** Reviewed commit `d8b6b12` against the requirements recorded in [Discovery](discovery.md#confirmed-requirements).
  The original assessment text was unavailable, so formal assessment sign-off remains pending.
- **P1 fixed.** `DatabaseSync.isTransaction` is absent on Node 22.13–22.15. On Node 22.13.0, a forced
  failure in the original transaction helper left its inserted row visible on the connection and made the
  next write transaction fail. The helper now attempts rollback when the getter is unavailable. The runtime
  range in the manifest, lockfile and setup documentation reflects the supported test toolchain versions.
  [Node.js SQLite API](https://nodejs.org/api/sqlite.html#databaseistransaction)
- **Automated checks.** All 22 existing tests passed after the fix on Node 22.13.0 and 26.13.1. The production
  build and both workspace type checks passed on Node 26.13.1. Assertions cover persisted state,
  validation details, audit entries, delivery outcomes, rollback on failed event insertion, and SQL audit
  immutability. The browser checks used a separate local test database.
- **Clean clone and REST.** A fresh local clone of `d8b6b12` matched GitHub `main`. Offline `npm ci` from the
  lockfile, the production build, and `npm start` succeeded. REST checks covered validation, intake,
  editing, reassignment, four statuses, both filters, timestamps, HTTP 503 and its audit entry, and
  persistence across a server restart. An HTTP 503 came after the request transaction had committed and
  the updated status remained readable after restart.
- **Browser.** Exercised form validation, intake, editing, assignment, the four board states, both filters,
  success and failure messages, Activity Log, and Integrations in the in-app browser against that build.
- **P2 observations.** The README PATCH example targets request `1`, which may be seeded data. The UI
  reports an unrecorded delivery outcome as a notification failure even when the receiver may have accepted it.
  Same-field concurrent edits remain last-write-wins and outbound delivery order can differ from update order.
  Load, screen readers, and additional browser and operating-system combinations remain unverified.
- **GitHub.** Verified the remote default branch was `main` at `d8b6b12`, with seven commits in the reviewed
  history. The independent review changes were committed locally.

## Localization and focused improvements — 2026-12-16

Implemented by Claude Code, working alone, on top of the reviewed baseline including the P1 rollback fix.

**Architecture review.** The server was left unchanged: routes only parse, call a service and respond;
webhooks are sent after commit; and the layers are already simple. The problems below were in the client.

| Problem found | Change |
|---|---|
| An unrecorded delivery outcome was reported as a failure (P2 in the independent review) | It now has its own message saying the result is unknown |
| A failure to load the team list or simulation mode was silent | Both show the standard error with a retry |
| Without the team list, the edit form showed an owned request as Unassigned | The board and form share one assignee list that always includes the current owner |
| Status and priority values were repeated in types, labels and form validation | One list in `client/src/api.ts` is the source for all three |

**Found during browser verification and fixed:** the malformed-email message appeared as a raw translation
key, and Integrations table headings were centred rather than aligned with their columns.

**Verified.** The 22 tests (unchanged), type checks and production build pass. In the browser, against the
production build and a separate database: creation, validation, editing, status changes, the priority filter
and the activity log in both languages; assignment, the status filter, the failed webhook and the phone-width
layout in Arabic; the successful webhook in English. The language survived a reload, and switching it made
no write request and left all API data identical. Unknown-outcome, network and team-list errors were
checked by simulating those responses in the browser.

**Not done.** The Arabic text has not been reviewed by a second person, and there are no automated UI tests.

**Possible later improvement:** every change refreshes all visible queries. That is simple and correct at
this size; target the refresh if the data grows.
