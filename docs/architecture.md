# Architecture

```
React SPA (client/)  --/api-->  Express API (server/)  -->  SQLite file
                                      |
                                      +--HTTP POST-->  webhook endpoint (default: /mock/webhook)
```

Two npm workspaces. In development Vite serves the UI and proxies `/api`; in production Express also serves
the built UI. The mock webhook lives in the same process for convenience, but is always reached over real
HTTP through `WEBHOOK_URL`, so pointing at another system is a configuration change.

## Data model

| Table | Purpose | Key columns |
|---|---|---|
| `team_members` | Predefined assignees | `id`, `name`, `role` |
| `requests` | Source of truth | customer, title, description, `priority`, `status`, contacts, `assignee_id` (nullable FK), timestamps |
| `activity_log` | Append-only history | `request_id`, `action`, `details` (JSON), `created_at` |
| `integration_events` | Durable notification record | `event_id` (UUID), `payload`, `status`, `attempts`, `last_attempt_at`, `response_status`, `last_error` |

`CHECK` constraints back up the API validation. Triggers reject `UPDATE` and `DELETE` on `activity_log`, so
immutability does not depend on the absence of an endpoint.

## API

| Method and path | Notes |
|---|---|
| `POST /api/requests` | `201`; status is always `new` |
| `GET /api/requests?status=&priority=` | High priority first, then oldest |
| `GET /api/requests/:id` | |
| `PATCH /api/requests/:id` | Partial update; returns `{ data, integration }` |
| `GET /api/team-members` | |
| `GET /api/activity?requestId=&limit=` | Newest first |
| `GET /api/integrations?status=&limit=` | Newest first |
| `GET`, `PUT /api/simulation` | Demo control: `success`, `failure` or `timeout` |
| `POST /mock/webhook` | Simulated external system |

Errors always have the shape `{ "error": { "code", "message", "details"? } }`, with `400` for validation,
`404` for unknown resources and `500` for unexpected faults.

## Status change and transaction boundary

1. **One transaction:** update the request, append audit entries, insert a `pending` integration event.
2. **Commit.** The user's change is now safe.
3. **Outside the transaction:** POST the event, bounded by `WEBHOOK_TIMEOUT_MS`.
4. **Second transaction:** mark the event `delivered` or `failed` and append the matching audit entry.
5. Respond `200` with the saved request and the notification outcome as a separate field.

A failed notification is not an API error, because the requested operation succeeded. `integration` is
`null` when the status did not actually change. No transaction is held open during network I/O.

This borrows the durable half of the transactional outbox pattern: the intent to notify is committed
together with the change. It deliberately has **no relay worker**.

## Localization

The interface is available in English (default, left to right) and Arabic (right to left), using `i18next`
and `react-i18next`. Everything is in `client/src/i18n/`:

- `en.ts` is the reference resource, grouped by feature. `ar.ts` is typed against it, so a missing or
  misspelled key fails the type check. Plural forms are the one exception, because languages differ.
- `index.ts` lists the languages, restores the choice from `localStorage`, and keeps the document's
  language, direction and title in step.

**Business values stay language-independent.** The database, API and webhook payloads only ever contain
canonical values such as `waiting_for_customer`. Labels are looked up when a value is displayed. Two users
can therefore work in different languages on the same data, filters and integrations do not depend on a
translation, and switching language makes no API write.

API errors follow the same rule: the interface translates the stable `error.code` and ignores the English
`message`, which remains for API consumers. Customer text, team members' names and roles, and raw technical
errors are never translated; they are isolated (`<bdi>`) so that mixed scripts keep their order.

To add a language, add a resource file and one entry in `LANGUAGES`.

## Trade-offs

- **Synchronous delivery.** The caller waits up to the timeout, in exchange for an immediate, accurate
  outcome and no background worker. A relay worker is the first thing to add for production.
- **`node:sqlite` instead of a native package.** No SQLite compiler or separate binary is needed on a
  clean clone. The toolchain supports the Node versions listed in the [README](../README.md#run-it).
- **Last write wins.** The UI sends only the fields that changed, which limits but does not remove
  overwrites between concurrent editors.
- **API types and allowed values exist in both workspaces.** They are short and stable; a shared package
  would add a build step before either side could start.
- **Validation is written twice,** in the client for fast feedback and in the server as the authority.

## Limitations

- Delivery is **neither guaranteed nor exactly-once.** One attempt is made per event.
- If the process dies between commit and recording the outcome, the event stays `pending`. It is visible in
  the UI and counted in a startup warning, but nothing re-sends it.
- In that crash window the receiver may already have processed the event, so any future re-send can
  duplicate it. Receivers should deduplicate on `eventId`.
- Rapid changes to one request may arrive out of order; receivers should compare `occurredAt`.
- There is no authentication, so the server binds to `127.0.0.1` by default and history has no actor.
- The simulation mode is held in memory and returns to `success` on restart.
