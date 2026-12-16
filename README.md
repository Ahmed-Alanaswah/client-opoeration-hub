# Client Operations Hub

An internal tool that gives an operations team one place to record customer requests, see who owns them,
move them to completion, and know whether the customer's external system was told.

**The problem:** requests arrive through several channels, ownership is unclear, and failed notifications
go unnoticed. **The solution:** web and API intake into one board, a permanent history of every change, and
webhook notifications whose failures are visible but never cost the team a saved update.

## Run it

Requires npm and **Node.js 22.13+ within Node 22, Node 24, or Node 26 and later**. SQLite is built into
Node. The database, schema, team members and sample requests are created on first start.

```
npm install
npm run dev
```

Open http://localhost:5173. The API listens on http://127.0.0.1:4000.

| Command | Purpose |
|---|---|
| `npm run dev` | API and UI with live reload |
| `npm test` | Automated tests |
| `npm run typecheck` | Type checks for both workspaces |
| `npm run build` | Production build |
| `npm start` | Serve the built app and API on http://127.0.0.1:4000 |

To start again with fresh sample data, stop the app and delete `server/data`.

The interface is in English or Arabic; switch at the top of any page. The choice is remembered in the
browser and never affects stored data.

## Configuration

All optional. Copy `.env.example` to `.env` to override.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `HOST` | `127.0.0.1` | Bind address. There is no authentication, so think before widening it |
| `DATABASE_PATH` | `data/hub.db` | SQLite file, relative to `server/` |
| `WEBHOOK_URL` | Built-in simulator | Where status changes are sent |
| `WEBHOOK_TIMEOUT_MS` | `3000` | Longest wait for the external system |
| `SEED_DEMO_DATA` | `true` | Add sample requests to an empty database |

## API examples

These use bash quoting. In PowerShell, use the `Invoke-RestMethod` form in the demo below.

```bash
# Create
curl -X POST http://127.0.0.1:4000/api/requests -H "Content-Type: application/json" \
  -d '{"customerName":"Acme Ltd","title":"Cannot log in","description":"Reset email never arrives.","priority":"high","contactEmail":"it@acme.example"}'

# Assign and change status in one call (use the id returned above in place of 1)
curl -X PATCH http://127.0.0.1:4000/api/requests/1 -H "Content-Type: application/json" \
  -d '{"assigneeId":1,"status":"in_progress"}'

# Filter, and read history
curl "http://127.0.0.1:4000/api/requests?status=in_progress&priority=high"
curl "http://127.0.0.1:4000/api/activity?requestId=1"

# Make the simulated external system fail: success | failure | timeout
curl -X PUT http://127.0.0.1:4000/api/simulation -H "Content-Type: application/json" -d '{"mode":"failure"}'
```

An update whose notification failed still returns `200`, with the outcome reported separately:

```json
{
  "data": { "id": 1, "status": "in_progress", "...": "..." },
  "integration": { "eventId": "…", "status": "failed", "error": "Endpoint responded with HTTP 503" }
}
```

The full endpoint list is in [docs/architecture.md](docs/architecture.md#api).

## Five-minute demo

1. **Problem** (30 s). Nobody can say what is outstanding, who owns it, or whether the customer was told.
   Point out the high-priority sample request flagged "Open 3 days".
2. **Create in the UI** (45 s). Choose *New request*, submit it empty to show validation, then complete it.
3. **Create through the API** (30 s). The board picks it up within 15 seconds, or on reload.

   ```powershell
   Invoke-RestMethod http://127.0.0.1:4000/api/requests -Method Post -ContentType application/json -Body '{"customerName":"Acme Ltd","title":"Cannot log in","description":"Reset email never arrives.","priority":"high","contactEmail":"it@acme.example"}'
   ```

4. **Assign it and move it to In Progress** (30 s). The message confirms the external system was notified.
5. **Break the external system** (60 s). On *Integrations*, select *Reject (HTTP 503)*. Move the card to
   *Waiting for Customer*: it moves, and a warning says the save succeeded but the notification did not.
   Reload to show that the status persisted.
6. **History** (30 s). *Integrations* shows the failure and its reason; *Activity Log* shows every step.
7. **Tests** (30 s). Run `npm test`. The key case is "keeps the status change when the webhook fails".
8. **Language** (15 s). Switch to العربية: the layout mirrors, and the data is untouched.
9. **Close** (30 s). Show the commit history, then the trade-offs in
   [docs/architecture.md](docs/architecture.md#trade-offs).

## Known limitations

- Each notification is attempted once. Failed and pending ones are visible but are not re-sent.
- No authentication, so history records what changed but not who changed it.
- Concurrent edits to the same field: the last save wins.
- Raw delivery errors and team roles appear in English in both languages.
- Activity and Integrations show the latest 200 entries, without paging.
- The automated tests cover the API and delivery logic; the UI was verified by hand in a browser.

## Documentation

- [Discovery](docs/discovery.md): requirements, assumptions, open questions, acceptance criteria
- [Architecture](docs/architecture.md): data model, transaction boundaries, failure handling, limitations
- [AI engineering](docs/ai-engineering.md): how AI was used and what was checked
