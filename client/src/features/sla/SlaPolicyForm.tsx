import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import * as z from 'zod/mini';
import { PRIORITIES, type Priority, type SlaPolicy } from '../../api/contracts';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Controls';
import { FieldError } from '../../components/ui/Field';
import { useFormatDuration } from '../../hooks/useFormatDuration';
import { PriorityBadge } from '../requests/PriorityBadge';
import { useUpdateSlaPolicies } from './mutations';

const MAX_MINUTES = 365 * 24 * 60;
/** The server starts the warning after this share of the allowed time. */
const WARNING_SHARE = 0.75;

const allowedTime = z
  .object({ hours: z.int().check(z.minimum(0)), minutes: z.int().check(z.minimum(0), z.maximum(59)) })
  .check(
    z.refine(({ hours, minutes }) => {
      const total = hours * 60 + minutes;
      return total >= 1 && total <= MAX_MINUTES;
    }),
  );
const policiesSchema = z.object({ high: allowedTime, medium: allowedTime, low: allowedTime });
type PolicyValues = z.infer<typeof policiesSchema>;

const inMinutes = ({ hours, minutes }: PolicyValues[Priority]) => hours * 60 + minutes;

export function SlaPolicyForm({ policies }: { policies: SlaPolicy[] }) {
  const { t } = useTranslation();
  const formatDuration = useFormatDuration();
  const save = useUpdateSlaPolicies();
  const { register, handleSubmit, watch, trigger, formState } = useForm<PolicyValues>({
    resolver: zodResolver(policiesSchema),
    defaultValues: Object.fromEntries(
      policies.map(({ priority, resolutionMinutes: total }) => [
        priority,
        { hours: Math.floor(total / 60), minutes: total % 60 },
      ]),
    ),
  });
  const { errors, isDirty, isSubmitted } = formState;
  const values = watch();

  const submit = handleSubmit(({ high, medium, low }) =>
    save.mutate({ high: inMinutes(high), medium: inMinutes(medium), low: inMinutes(low) }),
  );

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-4 md:grid-cols-3">
        {PRIORITIES.map((priority) => {
          const invalid = Boolean(errors[priority]);
          const allowed = allowedTime.safeParse(values[priority]);
          return (
            <fieldset
              key={priority}
              aria-describedby={invalid ? `${priority}-error` : undefined}
              className="min-w-0 rounded-control border border-line bg-canvas p-4"
            >
              <legend className="sr-only">
                {t('fields.priority')}: {t(`priority.${priority}`)}
              </legend>
              <PriorityBadge priority={priority} />
              <div className="mt-3 grid grid-cols-2 gap-3">
                {(['hours', 'minutes'] as const).map((unit) => (
                  <label key={unit} className="text-sm text-muted">
                    <span className="mb-1 block">{t(`sla.${unit}`)}</span>
                    <Input
                      type="number"
                      min={0}
                      max={unit === 'minutes' ? 59 : undefined}
                      dir="ltr"
                      aria-invalid={invalid}
                      {...register(`${priority}.${unit}`, {
                        valueAsNumber: true,
                        // The error belongs to hours and minutes together, so either one can clear it.
                        onChange: () => isSubmitted && void trigger(priority),
                      })}
                    />
                  </label>
                ))}
              </div>
              {invalid ? (
                <FieldError id={`${priority}-error`}>{t('sla.invalidTime')}</FieldError>
              ) : (
                allowed.success && (
                  <p className="mt-3 text-sm text-muted">
                    {t('sla.warnsAfter', { time: formatDuration(inMinutes(allowed.data) * 60 * WARNING_SHARE) })}
                  </p>
                )
              )}
            </fieldset>
          );
        })}
      </div>
      <div className="mt-5 flex justify-end">
        <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
          {t(save.isPending ? 'common.saving' : 'sla.save')}
        </Button>
      </div>
    </form>
  );
}
