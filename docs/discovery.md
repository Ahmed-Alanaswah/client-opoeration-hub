# Discovery

## Business problem

Customer requests arrive through several channels and are tracked informally. The operations team cannot
reliably answer three questions: *what is outstanding, who owns it, and was the customer's system told when
it changed?*

**Objective:** one place to record, own, progress and audit customer requests, with external notification
that is visible when it fails and never costs the team their work.

## Confirmed requirements

Stated explicitly in the assessment brief.

- Intake through the web UI and a REST API, with validation and persistence in SQLite.
- Customer name, title, description, priority and contact information on each request.
- Kanban board with four statuses: New, In Progress, Waiting for Customer, Completed.
- Edit details, change priority and status, assign and reassign; filter by status and priority.
- Timestamps and current ownership visible.
- A real HTTP call to a simulated external endpoint on each actual status change, with deterministic
  success and failure, and recorded outcomes.
- A request update survives external delivery failure.
- Operational history covering creation, changes, assignments, integration attempts and errors.

## Assumptions

These are working defaults, **not confirmed customer answers**.

| # | Assumption | If wrong |
|---|---|---|
| A1 | Internal tool on a trusted machine; no authentication | Add identity, then record an actor in the audit log |
| A2 | Team members are predefined | Add team administration |
| A3 | A request has zero or one assignee | Add a join table |
| A4 | Priorities are Low, Medium (default), High | Extend the enum |
| A5 | New requests always start as New; every transition is allowed, including reopening | Add a transition map |
| A6 | Requests are never deleted | Add archiving |
| A7 | At least one of email or phone is required; description is required | Relax validation |
| A8 | An open request older than 48 hours deserves attention | Change one constant |
| A9 | Only status changes notify the external system (not creation or assignment) | Emit more event types |

## Open questions for the customer

1. Which external system receives notifications, and how does it authenticate and deduplicate them?
2. Who should be alerted when a notification fails, and how quickly must it be re-sent?
3. Are there SLAs per priority? They would replace the 48-hour rule in A8.
4. Are any status transitions forbidden, or do any need approval?
5. Who may see customer contact data, and how long must it be retained?

## Scope

**In:** the confirmed requirements above, for a single-machine local deployment.

**Out:** authentication, deletion, attachments, comments, drag and drop, reporting, automatic or manual
re-delivery, multi-instance deployment.

## Acceptance criteria

1. A valid request created by UI or API appears in the New column and survives a restart.
2. Invalid input is rejected with field-level messages and stores nothing.
3. Changing status, priority, assignee or details is persisted and produces matching history.
4. A status change sends exactly one webhook attempt; saving the same status sends none.
5. When the webhook fails or times out, the new status is still stored, the failure is recorded with its
   reason, and the user is told that the save succeeded but the notification did not.
