import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PRIORITIES, STATUSES, type ClientRequest, type TeamMember } from '../../api/contracts';
import { ApiError, errorCode } from '../../api/errors';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Controls';
import { DialogFooter } from '../../components/ui/Dialog';
import { Message } from '../../components/ui/Message';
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

  const update = useUpdateRequest();
  const create = useCreateRequest();
  const saving = update.isPending || create.isPending;
  const error = update.error ?? create.error;

  const submit = form.handleSubmit(async (values) => {
    const input = toRequestInput(values);
    try {
      if (request) {
        // Send only what this user changed, so a colleague's edits to other fields survive.
        const changed = Object.entries(input).filter(([key]) => dirtyFields[key as keyof RequestFormValues]);
        await update.mutateAsync({ id: request.id, patch: Object.fromEntries(changed) });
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
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form onSubmit={submit} noValidate className="flex min-w-0 flex-col">
      <div className="flex-1 space-y-6 p-5 sm:p-6">
        <Group title={t('form.sections.request')}>
          <FormField name="customerName" error={errors.customerName?.message} wide>
            <Input dir="auto" {...control('customerName')} autoFocus data-autofocus />
          </FormField>
          <FormField name="title" error={errors.title?.message} wide>
            <Input dir="auto" {...control('title')} />
          </FormField>
          <FormField name="description" error={errors.description?.message} wide>
            <Textarea dir="auto" rows={4} {...control('description')} />
          </FormField>
        </Group>
        <Group title={t('form.sections.contact')} hint={t('form.contactHint')}>
          <FormField name="contactEmail" error={errors.contactEmail?.message}>
            <Input dir="ltr" type="email" {...control('contactEmail')} />
          </FormField>
          <FormField name="contactPhone" error={errors.contactPhone?.message}>
            <Input dir="ltr" type="tel" {...control('contactPhone')} />
          </FormField>
        </Group>
        <Group title={t('form.sections.handling')}>
          <FormField name="priority" error={errors.priority?.message}>
            <Select {...control('priority')}>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {t(`priority.${priority}`)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField name="assigneeId" error={errors.assigneeId?.message}>
            <Select {...control('assigneeId')}>
              <AssigneeOptions team={team} current={request?.assignee} showRole />
            </Select>
          </FormField>
          {request && (
            <FormField name="status" error={errors.status?.message}>
              <Select {...control('status')}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(`status.${status}`)}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
        </Group>
        {error && <Message tone="danger">{t(`errors.${errorCode(error)}`)}</Message>}
      </div>
      <DialogFooter>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" variant="primary" loading={saving} disabled={request !== null && !isDirty}>
          {t(saving ? 'common.saving' : request ? 'form.save' : 'form.create')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-sm font-semibold text-accent-ink">{title}</legend>
      {hint && <p className="-mt-2 mb-3 text-sm text-muted">{hint}</p>}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
