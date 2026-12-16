import type { ComponentProps } from 'react';
import { Icon } from './Icon';

const CONTROL =
  'block w-full rounded-control border border-control bg-surface font-normal text-ink transition-colors duration-150 hover:border-muted disabled:border-line disabled:bg-sunken disabled:text-muted aria-invalid:border-danger-solid aria-invalid:bg-danger-soft/40';

const REGULAR = 'px-3 py-2 text-sm';
const DENSE = 'px-2.5 py-1.5 text-dense';

type Styled<T extends 'input' | 'select' | 'textarea'> = Omit<ComponentProps<T>, 'className'>;

export function Input(props: Styled<'input'>) {
  return <input {...props} className={`${CONTROL} ${REGULAR}`} />;
}

export function Textarea(props: Styled<'textarea'>) {
  return <textarea {...props} className={`${CONTROL} ${REGULAR}`} />;
}

/** The browser's own select, so it keeps its keyboard and touch behaviour. */
export function Select({ dense = false, ...props }: { dense?: boolean } & Styled<'select'>) {
  return (
    <span className="relative block min-w-0">
      <select {...props} className={`${CONTROL} appearance-none truncate ${dense ? `${DENSE} pe-7` : `${REGULAR} pe-8`}`} />
      <Icon
        name="chevron-down"
        className={`pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted ${dense ? 'end-2' : 'end-2.5'}`}
      />
    </span>
  );
}

/** An on/off setting that takes effect as soon as it changes. */
export function Switch({ label, ...props }: { label: string } & Omit<Styled<'input'>, 'type'>) {
  return (
    <label className="inline-flex min-h-9 items-center gap-2.5 text-sm font-medium has-enabled:cursor-pointer has-disabled:opacity-55">
      <input
        type="checkbox"
        role="switch"
        {...props}
        className="relative h-5 w-9 shrink-0 cursor-[inherit] appearance-none rounded-full bg-control transition-colors duration-200 before:absolute before:start-0.5 before:top-0.5 before:size-4 before:rounded-full before:bg-white before:shadow-card before:transition-transform before:duration-200 checked:bg-brand-600 checked:before:translate-x-4 rtl:checked:before:-translate-x-4"
      />
      {label}
    </label>
  );
}
