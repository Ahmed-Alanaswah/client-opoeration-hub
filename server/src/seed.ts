import type { Db } from './db.js';
import { createRequest } from './requests.js';

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

/**
 * Adds sample requests to an empty database. They are backdated so that ageing is visible, and all
 * start as New so that history contains no status change without a matching notification.
 */
export function seedDemoData(db: Db): void {
  if (db.prepare('SELECT 1 FROM requests LIMIT 1').get()) return;

  createRequest(
    db,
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
  createRequest(
    db,
    {
      customerName: 'Cedar Clinic Group',
      title: 'Add two users to the scheduling portal',
      description: 'New reception staff start on Monday and need standard access.',
      priority: 'medium',
      contactPhone: '+1 555 010 0142',
    },
    hoursAgo(20),
  );
  createRequest(
    db,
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
