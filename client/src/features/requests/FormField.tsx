import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_LENGTH, type RequestFormValues, type ValidationMessage } from './requestSchema';

/** A labelled control with its validation message. The control carries `id={name}`. */
export function FormField({
  name,
  error,
  wide = false,
  children,
}: {
  name: keyof RequestFormValues;
  error: string | undefined;
  wide?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {t(`fields.${name}`)}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {t(`validation.${error as ValidationMessage}`, {
            field: t(`fields.${name}`),
            max: MAX_LENGTH[name as keyof typeof MAX_LENGTH],
          })}
        </p>
      )}
    </div>
  );
}
