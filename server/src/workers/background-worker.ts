export interface Job {
  name: string;
  run: () => unknown;
}

export interface BackgroundWorker {
  start(): void;
  /** Runs one cycle now, or joins the one in progress. */
  runOnce(): Promise<void>;
  /** Stops scheduling and waits for the current cycle to finish. */
  stop(): Promise<void>;
}

/**
 * Runs the jobs in order, then waits `intervalMs` before the next cycle, so cycles cannot overlap.
 * It remembers nothing between cycles: what is due is always read from SQLite, so a restart resumes
 * where the last process stopped.
 */
export function createBackgroundWorker(jobs: Job[], intervalMs: number): BackgroundWorker {
  let timer: NodeJS.Timeout | undefined;
  let current: Promise<void> | undefined;
  let running = false;

  async function cycle(): Promise<void> {
    for (const { name, run } of jobs) {
      try {
        await run();
      } catch (err) {
        // One failing job must not stop the others or the server; it runs again next cycle.
        console.error(`[worker] ${name} failed`, err);
      }
    }
  }

  function runOnce(): Promise<void> {
    current ??= cycle().finally(() => (current = undefined));
    return current;
  }

  async function loop(): Promise<void> {
    await runOnce();
    if (running) timer = setTimeout(loop, intervalMs);
  }

  return {
    runOnce,
    start() {
      if (running) return;
      running = true;
      void loop();
    },
    async stop() {
      running = false;
      clearTimeout(timer);
      await current;
    },
  };
}
