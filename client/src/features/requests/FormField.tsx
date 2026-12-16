import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Field } from '../../components/ui/Field';
import { MAX_LENGTH, type RequestFormValues, type ValidationMessage } from './requestSchema';

/** A request field with its translated label and validation message. */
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
  const label = t(`fields.${name}`);
  const message =
    error &&
    t(`validation.${error as ValidationMessage}`, {
      field: label,
      max: MAX_LENGTH[name as keyof typeof MAX_LENGTH],
    });
  return (
    <Field id={name} label={label} error={message} wide={wide}>
      {children}
    </Field>
  );
}
