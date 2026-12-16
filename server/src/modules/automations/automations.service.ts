import type { Db } from '../../db.js';
import { toIso, type Clock } from '../../shared/clock.js';
import { invalid, notFound } from '../../shared/errors.js';
import { findTeamMember } from '../team-members/team-members.repository.js';
import {
  deleteRule,
  findRule,
  insertRule,
  listExecutions,
  listRules,
  updateRule,
  type AutomationExecution,
  type AutomationRule,
} from './automations.repository.js';
import type { ExecutionFilters, RuleInput } from './automations.schemas.js';

export type AutomationService = ReturnType<typeof createAutomationService>;

/** Manages rules. Running them is the engine's job. */
export function createAutomationService({ db, now }: { db: Db; now: Clock }) {
  function get(id: number): AutomationRule {
    const rule = findRule(db, id);
    if (!rule) throw notFound(`Automation rule ${id}`);
    return rule;
  }

  function requireMember({ action }: RuleInput): void {
    if (action.type === 'assign_member' && !findTeamMember(db, action.memberId)) {
      throw invalid([{ field: 'action.memberId', message: `Team member ${action.memberId} does not exist` }]);
    }
  }

  return {
    rules: (): AutomationRule[] => listRules(db),
    executions: (filters: ExecutionFilters): AutomationExecution[] => listExecutions(db, filters),

    create(input: RuleInput, isDemo = false): AutomationRule {
      requireMember(input);
      return get(insertRule(db, input, toIso(now()), isDemo));
    },

    replace(id: number, input: RuleInput): AutomationRule {
      get(id);
      requireMember(input);
      updateRule(db, id, input, toIso(now()));
      return get(id);
    },

    setEnabled(id: number, enabled: boolean): AutomationRule {
      updateRule(db, id, { ...get(id), enabled }, toIso(now()));
      return get(id);
    },

    /** The execution history of a deleted rule is kept. */
    remove(id: number): void {
      if (!deleteRule(db, id)) throw notFound(`Automation rule ${id}`);
    },
  };
}
