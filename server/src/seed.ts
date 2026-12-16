import type { Db } from './db.js';
import { rulesWereEverCreated } from './modules/automations/automations.repository.js';
import type { RuleInput } from './modules/automations/automations.schemas.js';
import type { Services } from './services.js';

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

/**
 * Adds sample requests to an empty database. They are backdated so that ageing is visible, and all
 * start as New so that history contains no status change without a matching notification.
 */
function seedRequests(db: Db, { requests }: Services): void {
  if (db.prepare('SELECT 1 FROM requests LIMIT 1').get()) return;

  requests.create(
    {
      customerName: 'Northwind Logistics',
      title: 'Shipment export missing tracking numbers',
      description: 'The nightly CSV export has had an empty tracking column since the weekend.',
      priority: 'high',
      contactEmail: 'ops@northwind.example',
      assigneeId: 2,
    },
    hoursAgo(76),
  );
  requests.create(
    {
      customerName: 'Cedar Clinic Group',
      title: 'Add two users to the scheduling portal',
      description: 'New reception staff start on Monday and need standard access.',
      priority: 'medium',
      contactPhone: '+1 555 010 0142',
    },
    hoursAgo(20),
  );
  requests.create(
    {
      customerName: 'Brightline Retail',
      title: 'Clarify a line on the latest invoice',
      description: 'Finance would like a breakdown of the "platform services" line.',
      priority: 'low',
      contactEmail: 'finance@brightline.example',
      assigneeId: 3,
    },
    hoursAgo(3),
  );
}

const anyRequest = { priority: null, status: null, assignment: null };

/** Only the alert starts enabled: it changes no request. The others wait for someone to turn them on. */
const DEMO_RULES: RuleInput[] = [
  {
    name: 'Alert the team when a deadline is missed',
    enabled: true,
    trigger: 'sla_breached',
    conditions: anyRequest,
    action: { type: 'create_alert' },
  },
  {
    name: 'Assign new high-priority requests',
    enabled: false,
    trigger: 'request_created',
    conditions: { ...anyRequest, priority: 'high', assignment: 'unassigned' },
    action: { type: 'smart_assign' },
  },
  {
    name: 'Escalate medium requests that miss their deadline',
    enabled: false,
    trigger: 'sla_breached',
    conditions: { ...anyRequest, priority: 'medium' },
    action: { type: 'escalate_priority' },
  },
];

/** Added once per database, so deleting them is permanent. */
function seedRules(db: Db, { automations }: Services): void {
  if (rulesWereEverCreated(db)) return;
  for (const rule of DEMO_RULES) automations.create(rule, true);
}

export function seedDemoData(db: Db, services: Services): void {
  seedRequests(db, services);
  seedRules(db, services);
}
