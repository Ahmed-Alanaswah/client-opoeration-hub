import type { ReactNode } from 'react';
import { Icon } from './Icon';

/** A labelled control with its error. The control carries `id={id}`. */
export function Field({
  id,
  label,
  error,
  wide = false,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex animate-fade items-start gap-1.5 text-sm text-danger-ink">
      <Icon name="warning" className="mt-0.5 size-4" />
      {children}
    </p>
  );
}
