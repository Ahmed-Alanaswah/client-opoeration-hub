import type { Db } from '../../db.js';
import type { DomainEvent, EventType } from '../events/event-queue.js';
import type { ExecutionFilters, EXECUTION_RESULTS, RuleInput } from './automations.schemas.js';

export interface AutomationRule extends RuleInput {
  id: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

function toRule(row: Record<string, unknown>): AutomationRule {
  const type = row.action_type as RuleInput['action']['type'];
  return {
    id: row.id as number,
    name: row.name as string,
    enabled: row.enabled === 1,
    isDemo: row.is_demo === 1,
    trigger: row.trigger_type as EventType,
    conditions: {
      priority: row.condition_priority,
      status: row.condition_status,
      assignment: row.condition_assignment,
    } as RuleInput['conditions'],
    action: type === 'assign_member' ? { type, memberId: row.action_member_id as number } : { type },
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Creation order, which is also the order of execution. */
export function listRules(db: Db): AutomationRule[] {
  return db.prepare('SELECT * FROM automation_rules ORDER BY id').all().map(toRule);
}

export function listEnabledRules(db: Db, trigger: EventType): AutomationRule[] {
  return db
    .prepare('SELECT * FROM automation_rules WHERE enabled = 1 AND trigger_type = ? ORDER BY id')
    .all(trigger)
    .map(toRule);
}

export function findRule(db: Db, id: number): AutomationRule | undefined {
  const row = db.prepare('SELECT * FROM automation_rules WHERE id = ?').get(id);
  return row && toRule(row);
}

const toParameters = (rule: RuleInput) => ({
  name: rule.name,
  enabled: rule.enabled ? 1 : 0,
  trigger: rule.trigger,
  priority: rule.conditions.priority,
  status: rule.conditions.status,
  assignment: rule.conditions.assignment,
  action: rule.action.type,
  memberId: rule.action.type === 'assign_member' ? rule.action.memberId : null,
});

export function insertRule(db: Db, rule: RuleInput, at: string, isDemo: boolean): number {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO automation_rules (name, enabled, is_demo, trigger_type, condition_priority, condition_status,
                                     condition_assignment, action_type, action_member_id, created_at, updated_at)
       VALUES (:name, :enabled, :isDemo, :trigger, :priority, :status, :assignment, :action, :memberId, :at, :at)`,
    )
    .run({ ...toParameters(rule), isDemo: isDemo ? 1 : 0, at });
  return Number(lastInsertRowid);
}

export function updateRule(db: Db, id: number, rule: RuleInput, at: string): void {
  db.prepare(
    `UPDATE automation_rules
        SET name = :name, enabled = :enabled, trigger_type = :trigger, condition_priority = :priority,
            condition_status = :status, condition_assignment = :assignment, action_type = :action,
            action_member_id = :memberId, updated_at = :at
      WHERE id = :id`,
  ).run({ ...toParameters(rule), id, at });
}

export function deleteRule(db: Db, id: number): boolean {
  return Number(db.prepare('DELETE FROM automation_rules WHERE id = ?').run(id).changes) === 1;
}

/** True once any rule has ever been stored, even if all have since been deleted. */
export function rulesWereEverCreated(db: Db): boolean {
  return db.prepare(`SELECT 1 FROM sqlite_sequence WHERE name = 'automation_rules'`).get() !== undefined;
}

export type ExecutionResult = (typeof EXECUTION_RESULTS)[number];

export interface ExecutionOutcome {
  result: ExecutionResult;
  /** Machine-readable explanation of a skip. */
  reason: string | null;
  error: string | null;
}

export interface AutomationExecution extends ExecutionOutcome {
  id: number;
  ruleId: number;
  ruleName: string;
  requestId: number;
  requestTitle: string;
  trigger: EventType;
  action: RuleInput['action']['type'];
  executedAt: string;
}

export function wasExecuted(db: Db, ruleId: number, eventId: number): boolean {
  return (
    db
      .prepare('SELECT 1 FROM automation_executions WHERE rule_id = ? AND event_id = ?')
      .get(ruleId, eventId) !== undefined
  );
}

export function insertExecution(
  db: Db,
  rule: AutomationRule,
  event: DomainEvent,
  outcome: ExecutionOutcome,
  at: string,
): void {
  db.prepare(
    `INSERT INTO automation_executions (rule_id, rule_name, event_id, request_id, trigger_type, action_type,
                                        result, reason, error, executed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    rule.id,
    rule.name,
    event.id,
    event.requestId,
    event.type,
    rule.action.type,
    outcome.result,
    outcome.reason,
    outcome.error,
    at,
  );
}

export function listExecutions(db: Db, filters: ExecutionFilters): AutomationExecution[] {
  return db
    .prepare(
      `SELECT x.id, x.rule_id AS ruleId, x.rule_name AS ruleName, x.request_id AS requestId,
              r.title AS requestTitle, x.trigger_type AS "trigger", x.action_type AS "action",
              x.result, x.reason, x.error, x.executed_at AS executedAt
         FROM automation_executions x JOIN requests r ON r.id = x.request_id
        WHERE (:ruleId IS NULL OR x.rule_id = :ruleId) AND (:result IS NULL OR x.result = :result)
        ORDER BY x.id DESC
        LIMIT :limit`,
    )
    .all({
      ruleId: filters.ruleId ?? null,
      result: filters.result ?? null,
      limit: filters.limit,
    }) as unknown as AutomationExecution[];
}

export interface Alert {
  id: number;
  requestId: number;
  requestTitle: string;
  ruleName: string;
  trigger: EventType;
  createdAt: string;
}

export function insertAlert(db: Db, rule: AutomationRule, event: DomainEvent, at: string): void {
  db.prepare(
    'INSERT INTO alerts (request_id, rule_id, rule_name, trigger_type, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(event.requestId, rule.id, rule.name, event.type, at);
}

export function listRecentAlerts(db: Db, limit: number): Alert[] {
  return db
    .prepare(
      `SELECT a.id, a.request_id AS requestId, r.title AS requestTitle, a.rule_name AS ruleName,
              a.trigger_type AS "trigger", a.created_at AS createdAt
         FROM alerts a JOIN requests r ON r.id = a.request_id
        ORDER BY a.id DESC LIMIT ?`,
    )
    .all(limit) as unknown as Alert[];
}
