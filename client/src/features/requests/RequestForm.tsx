import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PRIORITIES, STATUSES, type ClientRequest, type TeamMember } from '../../api/contracts';
import { ApiError, errorCode } from '../../api/errors';
import { AssigneeOptions } from './AssigneeOptions';
import { FormField } from './FormField';
import { useCreateRequest, useUpdateRequest } from './mutations';
import { message, requestSchema, toRequestInput, type RequestFormValues } from './requestSchema';

/** Creates a request, or edits the given one. */
export function RequestForm({
  request,
  team,
  onSaved,
  onCancel,
}: {
  request: ClientRequest | null;
  team: TeamMember[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      customerName: request?.customerName ?? '',
      title: request?.title ?? '',
      description: request?.description ?? '',
      contactEmail: request?.contactEmail ?? '',
      contactPhone: request?.contactPhone ?? '',
      priority: request?.priority ?? 'medium',
      status: request?.status ?? 'new',
      assigneeId: String(request?.assignee?.id ?? ''),
    },
  });
  // Read during render: react-hook-form only tracks form state that is subscribed to.
  const { errors, dirtyFields, isDirty } = form.formState;

  const update = useUpdateRequest(request?.id ?? 0);
  const create = useCreateRequest();
  const saving = update.isPending || create.isPending;
  const error = update.error ?? create.error;

  const submit = form.handleSubmit(async (values) => {
    const input = toRequestInput(values);
    try {
      if (request) {
        // Send only what this user changed, so a colleague's edits to other fields survive.
        const changed = Object.entries(input).filter(([key]) => dirtyFields[key as keyof RequestFormValues]);
        await update.mutateAsync(Object.fromEntries(changed));
      } else {
        const { status: _, ...body } = input;
        await create.mutateAsync(body);
      }
      onSaved();
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      for (const { field } of err.details) {
        if (field in values) form.setError(field as keyof RequestFormValues, { message: message('rejected') });
      }
    }
  });

  const control = (name: keyof RequestFormValues) => ({
    ...form.register(name),
    id: name,
    className: 'control',
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="customerName" error={errors.customerName?.message} wide>
          <input dir="auto" {...control('customerName')} autoFocus />
        </FormField>
        <FormField name="title" error={errors.title?.message} wide>
          <input dir="auto" {...control('title')} />
        </FormField>
        <FormField name="description" error={errors.description?.message} wide>
          <textarea dir="auto" rows={4} {...control('description')} />
        </FormField>
        <FormField name="contactEmail" error={errors.contactEmail?.message}>
          <input dir="ltr" type="email" {...control('contactEmail')} />
        </FormField>
        <FormField name="contactPhone" error={errors.contactPhone?.message}>
          <input dir="ltr" type="tel" {...control('contactPhone')} />
        </FormField>
        <p className="-mt-2 text-sm text-slate-600 sm:col-span-2">{t('form.contactHint')}</p>
        <FormField name="priority" error={errors.priority?.message}>
          <select {...control('priority')}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {t(`priority.${priority}`)}
              </option>
            ))}
          </select>
        </FormField>
        <FormField name="assigneeId" error={errors.assigneeId?.message}>
          <select {...control('assigneeId')}>
            <AssigneeOptions team={team} current={request?.assignee} showRole />
          </select>
        </FormField>
        {request && (
          <FormField name="status" error={errors.status?.message}>
            <select {...control('status')}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`status.${status}`)}
                </option>
              ))}
            </select>
          </FormField>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {t(`errors.${errorCode(error)}`)}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="btn" onClick={onCancel}>
          {t('common.cancel')}
        </button>
        <button type="submit" className="btn-primary" disabled={saving || (request !== null && !isDirty)}>
          {t(saving ? 'common.saving' : request ? 'form.save' : 'form.create')}
        </button>
      </div>
    </form>
  );
}
