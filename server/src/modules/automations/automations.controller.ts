import type { RequestHandler } from 'express';
import { parseId } from '../../shared/validation.js';
import { executionFilters, ruleSchema, ruleToggleSchema } from './automations.schemas.js';
import type { AutomationService } from './automations.service.js';

export function createAutomationsController(automations: AutomationService) {
  const listRules: RequestHandler = (_req, res) => {
    res.json({ data: automations.rules() });
  };

  const createRule: RequestHandler = (req, res) => {
    res.status(201).json({ data: automations.create(ruleSchema.parse(req.body ?? {})) });
  };

  const replaceRule: RequestHandler = (req, res) => {
    const id = parseId(req.params.id, 'Rule');
    res.json({ data: automations.replace(id, ruleSchema.parse(req.body ?? {})) });
  };

  const toggleRule: RequestHandler = (req, res) => {
    const id = parseId(req.params.id, 'Rule');
    res.json({ data: automations.setEnabled(id, ruleToggleSchema.parse(req.body ?? {}).enabled) });
  };

  const deleteRule: RequestHandler = (req, res) => {
    automations.remove(parseId(req.params.id, 'Rule'));
    res.status(204).end();
  };

  const listExecutions: RequestHandler = (req, res) => {
    res.json({ data: automations.executions(executionFilters.parse(req.query)) });
  };

  return { listRules, createRule, replaceRule, toggleRule, deleteRule, listExecutions };
}
