import type { ComponentProps } from 'react';
import { Icon, type IconName } from './Icon';

const BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-control text-sm font-medium transition duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55';
const VARIANTS = {
  primary: 'bg-primary text-white shadow-card hover:bg-primary-hover',
  secondary: 'border border-line bg-surface text-ink shadow-card hover:border-control hover:bg-canvas',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
  danger: 'bg-danger-fill text-white shadow-card hover:brightness-90',
};
const SIZES = { sm: 'min-h-8 px-2.5 py-1', md: 'min-h-9 px-3.5 py-1.5' };

interface Appearance {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  icon?: IconName;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  loading = false,
  disabled,
  children,
  ...props
}: Appearance & { loading?: boolean } & Omit<ComponentProps<'button'>, 'className'>) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]}`}
    >
      {loading ? <Icon name="refresh" className="size-4 animate-spin" /> : icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** A link that looks like a button, for moving to another page. */
export function ButtonLink({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  ...props
}: Appearance & Omit<ComponentProps<'a'>, 'className'>) {
  return (
    <a {...props} className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]}`}>
      {icon && <Icon name={icon} />}
      {children}
    </a>
  );
}

/** A button without visible text. The label is its accessible name and its tooltip. */
export function IconButton({
  icon,
  label,
  tone = 'default',
  ...props
}: {
  icon: IconName;
  label: string;
  tone?: 'default' | 'danger' | 'inverse';
} & Omit<ComponentProps<'button'>, 'className' | 'children'>) {
  const tones = {
    default: 'text-muted hover:bg-sunken hover:text-ink',
    danger: 'text-muted hover:bg-danger-soft hover:text-danger-ink',
    inverse: 'text-brand-100 hover:bg-brand-800 hover:text-white focus-visible:outline-brand-200',
  };
  return (
    <span className="group/tip relative inline-flex shrink-0">
      <button
        type="button"
        aria-label={label}
        {...props}
        className={`grid size-9 place-items-center rounded-control transition duration-150 active:scale-95 disabled:pointer-events-none disabled:opacity-55 ${tones[tone]}`}
      >
        <Icon name={icon} className="size-4.5" />
      </button>
      <Tooltip text={label} />
    </span>
  );
}

/** Shown while its `group/tip` parent is hovered or focused. It repeats an accessible name, so it is hidden from screen readers. */
function Tooltip({ text }: { text: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute end-0 top-full z-20 mt-1 w-max max-w-48 rounded-md bg-ink px-2 py-1 text-xs text-surface opacity-0 shadow-raised transition-opacity delay-0 duration-150 group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-[:focus-visible]/tip:opacity-100"
    >
      {text}
    </span>
  );
}
