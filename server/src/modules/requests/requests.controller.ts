import type { RequestHandler } from 'express';
import { toIso, type Clock } from '../../shared/clock.js';
import { parseId } from '../../shared/validation.js';
import { createRequestSchema, requestFilters, updateRequestSchema } from './requests.schemas.js';
import type { RequestService } from './requests.service.js';

export function createRequestsController(requests: RequestService, now: Clock) {
  const create: RequestHandler = (req, res) => {
    const request = requests.create(createRequestSchema.parse(req.body ?? {}));
    res.status(201).location(`/api/requests/${request.id}`).json({ data: request });
  };

  /** `serverTime` lets a client show the time remaining without trusting its own clock. */
  const list: RequestHandler = (req, res) => {
    res.json({ data: requests.list(requestFilters.parse(req.query)), serverTime: toIso(now()) });
  };

  const get: RequestHandler = (req, res) => {
    res.json({ data: requests.get(parseId(req.params.id, 'Request')) });
  };

  const update: RequestHandler = async (req, res) => {
    const id = parseId(req.params.id, 'Request');
    const { request, integration } = await requests.update(id, updateRequestSchema.parse(req.body ?? {}));
    res.json({ data: request, integration });
  };

  const smartAssign: RequestHandler = (req, res) => {
    res.json({ data: requests.smartAssign(parseId(req.params.id, 'Request')) });
  };

  return { create, list, get, update, smartAssign };
}
