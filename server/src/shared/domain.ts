/** Vocabulary shared by several modules. Values that belong to one module live in that module. */
export const STATUSES = ['new', 'in_progress', 'waiting_for_customer', 'completed'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
