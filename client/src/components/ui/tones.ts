export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'hold';

/** Background, border and text of a badge or message. */
export const SOFT_TONE: Record<Tone, string> = {
  neutral: 'border-line bg-sunken text-muted',
  brand: 'border-brand-200 bg-brand-50 text-brand-700',
  success: 'border-success-line bg-success-soft text-success-ink',
  warning: 'border-warning-line bg-warning-soft text-warning-ink',
  danger: 'border-danger-line bg-danger-soft text-danger-ink',
  info: 'border-info-line bg-info-soft text-info-ink',
  hold: 'border-hold-line bg-hold-soft text-hold-ink',
};

/** Icons and other marks on a plain surface. */
export const MARK_TONE: Record<Tone, string> = {
  neutral: 'text-muted',
  brand: 'text-brand-600',
  success: 'text-success-solid',
  warning: 'text-warning-solid',
  danger: 'text-danger-solid',
  info: 'text-info-solid',
  hold: 'text-hold-solid',
};

/** Chart segments. */
export const FILL_TONE: Record<Tone, string> = {
  neutral: 'bg-control',
  brand: 'bg-brand-600',
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
  danger: 'bg-danger-solid',
  info: 'bg-info-solid',
  hold: 'bg-hold-solid',
};
