# AI engineering

## How AI was used

Claude Code wrote the code, tests and documentation from a brief that fixed the business rules, stack,
reliability design and scope. The human owner set those constraints and priorities and is accountable for
the result.

**One agent worked sequentially; no work was delegated to sub-agents.** The application is small and its
parts share one API contract, so splitting it would have cost more in coordination than it saved. There
was also no independent review agent: the review below is the author checking its own work.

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

## Verified outcomes

**Automated** (`npm test`, 22 passing): creation, validation, assignment, filtering, persistence across a
reopen, delivery success, HTTP failure, timeout, unreachable endpoint, no event for an unchanged status,
event committed before delivery, rollback when the event cannot be stored, and append-only history.

**By hand in a browser:** form validation, creation, assignment, status change, editing, priority filter,
successful and failed notification messages, Integrations and Activity views, and the phone-width board.

**On a clean clone:** `npm ci`, tests, production build, start, and data surviving a restart.

**Not verified:** screen readers, browsers other than the built-in Chromium one, operating systems other
than Windows, Node versions other than 26, and behaviour under load.
