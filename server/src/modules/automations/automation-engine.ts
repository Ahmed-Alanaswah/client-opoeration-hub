import { transaction, type Db } from '../../db.js';
import { toIso, type Clock } from '../../shared/clock.js';
import { recordActivity } from '../activity/activity.repository.js';
import type { DomainEvent } from '../events/event-queue.js';
import type { ClientRequest } from '../requests/requests.repository.js';
import type { ActionResult, ChangeOrigin, RequestService } from '../requests/requests.service.js';
import {
  insertAlert,
  insertExecution,
  listEnabledRules,
  wasExecuted,
  type AutomationRule,
  type ExecutionOutcome,
} from './automations.repository.js';

function matches({ conditions }: AutomationRule, request: ClientRequest): boolean {
  return (
    (conditions.priority === null || conditions.priority === request.priority) &&
    (conditions.status === null || conditions.status === request.status) &&
    (conditions.assignment === null || (conditions.assignment === 'assigned') === (request.assignee !== null))
  );
}

/**
 * Runs the enabled rules for one event in creation order.
 *
 * - Conflicts: each rule sees the request as the previous rule left it, so the first rule to assign
 *   it wins and later ones are recorded as skipped.
 * - Duplicates: a rule's effect and its execution record commit together, and the record is unique
 *   per rule and event, so handling an event again cannot repeat an effect.
 * - Loops: no action creates a request or changes a status, so no action raises an event. Escalation
 *   can bring a deadline forward, but only once, because high priority cannot be escalated again.
 */
export function createAutomationEngine({ db, now, requests }: { db: Db; now: Clock; requests: RequestService }) {
  function perform(rule: AutomationRule, event: DomainEvent): ActionResult {
    const origin: ChangeOrigin = { source: 'automation', ruleId: rule.id, ruleName: rule.name };
    const { action } = rule;
    switch (action.type) {
      case 'smart_assign':
        return requests.assignIfUnassigned(event.requestId, origin);
      case 'assign_member':
        return requests.assignIfUnassigned(event.requestId, origin, action.memberId);
      case 'escalate_priority':
        return requests.escalate(event.requestId, origin);
      case 'create_alert': {
        const at = toIso(now());
        insertAlert(db, rule, event, at);
        const details = { ruleId: rule.id, ruleName: rule.name, trigger: event.type };
        recordActivity(db, event.requestId, 'alert_created', details, at);
        return { applied: true };
      }
    }
  }

  function run(rule: AutomationRule, event: DomainEvent): ExecutionOutcome {
    if (!matches(rule, requests.get(event.requestId))) {
      return { result: 'skipped', reason: 'conditions_not_met', error: null };
    }
    try {
      // Nested: a failing action undoes its own writes but keeps the record of the failure.
      const outcome = transaction(db, () => perform(rule, event));
      return outcome.applied
        ? { result: 'success', reason: null, error: null }
        : { result: 'skipped', reason: outcome.reason, error: null };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      console.error(`[automation] rule ${rule.id} failed for request ${event.requestId}`, err);
      const details = { ruleId: rule.id, ruleName: rule.name, action: rule.action.type, error };
      recordActivity(db, event.requestId, 'automation_failed', details, toIso(now()));
      return { result: 'failed', reason: null, error };
    }
  }

  return {
    handle(event: DomainEvent): void {
      for (const rule of listEnabledRules(db, event.type)) {
        transaction(db, () => {
          if (wasExecuted(db, rule.id, event.id)) return;
          insertExecution(db, rule, event, run(rule, event), toIso(now()));
        });
      }
    },
  };
}
