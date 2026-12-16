import { Router } from 'express';
import { z } from 'zod';

const MODES = ['success', 'failure', 'timeout'] as const;
type Mode = (typeof MODES)[number];

const modeSchema = z.strictObject({
  mode: z.enum(MODES, { error: `Mode must be one of: ${MODES.join(', ')}` }),
});

/**
 * Stand-in for the customer's external system, plus the switch that controls it.
 * The mode is chosen explicitly and never random, so demos and tests are repeatable.
 */
export function createWebhookSimulator() {
  let mode: Mode = 'success';

  const control = Router();
  control.get('/', (_req, res) => void res.json({ data: { mode } }));
  control.put('/', (req, res) => {
    mode = modeSchema.parse(req.body ?? {}).mode;
    res.json({ data: { mode } });
  });

  const endpoint = Router();
  endpoint.post('/', (_req, res) => {
    if (mode === 'success') res.json({ received: true });
    else if (mode === 'failure') res.status(503).json({ error: 'Simulated outage' });
    // timeout: never answer; the caller's own time limit closes the connection.
  });

  return { control, endpoint };
}
