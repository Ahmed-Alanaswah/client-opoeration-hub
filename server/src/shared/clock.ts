/** Injected wherever time matters, so tests can move it instead of sleeping. */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

/**
 * Every timestamp is stored as a UTC ISO 8601 string with milliseconds. The fixed width makes
 * text comparison in SQL equivalent to comparing instants.
 */
export const toIso = (time: Date | number): string => new Date(time).toISOString();
