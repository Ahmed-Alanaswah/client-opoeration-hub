import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ActivityList } from './ActivityView';
import {
  api,
  ApiError,
  errorCode,
  PRIORITIES,
  STATUSES,
  type ClientRequest,
  type RequestInput,
  type TeamMember,
} from './api';
import { requestRef } from './format';
import { useNotify, useUpdateRequest } from './hooks';
import type { en } from './i18n/en';
import { QueryState } from './ui';

type MessageKey = keyof typeof en.validation;
const message = (key: MessageKey) => key;

const MAX_LENGTH = { customerName: 120, title: 160, description: 5000 };

const required = (field: keyof typeof MAX_LENGTH) =>
  z.string().trim().min(1, message('required')).max(MAX_LENGTH[field], message('tooLong'));

/**
 * Immediate feedback only; server/src/validation.ts is the authority. Messages are translation
 * keys, resolved on render so that visible errors follow a language change.
 */
const formSchema = z
  .object({
    customerName: required('customerName'),
    title: required('title'),
    description: required('description'),
    contactEmail: z.string().trim().pipe(z.union([z.literal(''), z.email()], message('email'))),
    contactPhone: z
      .string()
      .trim()
      .regex(/^$|^(?=(?:\D*\d){7})\+?[\d\s().-]{7,25}$/, message('phone')),
    priority: z.enum(PRIORITIES),
    status: z.enum(STATUSES),
    assigneeId: z.string(),
  })
  .refine((v) => v.contactEmail || v.contactPhone, {
    path: ['contactEmail'],
    message: message('contactRequired'),
    when: () => true,
  });

type FormValues = z.infer<typeof formSchema>;

const toInput = ({ assigneeId, ...values }: FormValues): RequestInput => ({
  ...values,
  assigneeId: assigneeId ? Number(assigneeId) : null,
});

export function RequestDialog({
  request,
  team,
  onClose,
}: {
  request: ClientRequest | null;
  team: TeamMember[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const notify = useNotify();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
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
  const create = useMutation({
    mutationFn: api.createRequest,
    onSuccess: ({ data }) => {
      notify({ tone: 'success', message: 'created', ref: requestRef(data.id) });
      return queryClient.invalidateQueries();
    },
  });
  const saving = update.isPending || create.isPending;
  const error = update.error ?? create.error;

  const submit = form.handleSubmit(async (values) => {
    const input = toInput(values);
    try {
      if (request) {
        // Send only what this user changed, so a colleague's edits to other fields survive.
        const changed = Object.entries(input).filter(([key]) => dirtyFields[key as keyof FormValues]);
        await update.mutateAsync(Object.fromEntries(changed));
      } else {
        const { status: _, ...body } = input;
        await create.mutateAsync(body);
      }
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      for (const { field } of err.details) {
        if (field in values) form.setError(field as keyof FormValues, { message: message('rejected') });
      }
    }
  });

  const field = (name: keyof FormValues) => ({
    ...form.register(name),
    id: name,
    className: 'control',
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const label = (name: keyof FormValues, control: ReactNode, wide = false) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {t(`fields.${name}`)}
      </label>
      {control}
      {errors[name] && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {t(`validation.${errors[name].message as MessageKey}`, {
            field: t(`fields.${name}`),
            max: MAX_LENGTH[name as keyof typeof MAX_LENGTH],
          })}
        </p>
      )}
    </div>
  );

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className={`m-auto w-full rounded-lg p-6 shadow-xl backdrop:bg-slate-900/40 ${request ? 'max-w-5xl' : 'max-w-2xl'}`}
    >
      <h2 id="dialog-title" className="mb-5 text-lg font-semibold">
        {request ? t('form.editTitle', { ref: requestRef(request.id) }) : t('form.createTitle')}
      </h2>
      <div className={request ? 'grid gap-8 lg:grid-cols-[3fr_2fr]' : ''}>
        <form onSubmit={submit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            {label('customerName', <input dir="auto" {...field('customerName')} autoFocus />, true)}
            {label('title', <input dir="auto" {...field('title')} />, true)}
            {label('description', <textarea dir="auto" rows={4} {...field('description')} />, true)}
            {label('contactEmail', <input dir="ltr" type="email" {...field('contactEmail')} />)}
            {label('contactPhone', <input dir="ltr" type="tel" {...field('contactPhone')} />)}
            <p className="-mt-2 text-sm text-slate-600 sm:col-span-2">{t('form.contactHint')}</p>
            {label(
              'priority',
              <select {...field('priority')}>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {t(`priority.${priority}`)}
                  </option>
                ))}
              </select>,
            )}
            {label(
              'assigneeId',
              <select {...field('assigneeId')}>
                <option value="">{t('common.unassigned')}</option>
                {team.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}, {member.role}
                  </option>
                ))}
              </select>,
            )}
            {request &&
              label(
                'status',
                <select {...field('status')}>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t(`status.${status}`)}
                    </option>
                  ))}
                </select>,
              )}
          </div>
          {error && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {t(`errors.${errorCode(error)}`)}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn-primary" disabled={saving || (request !== null && !isDirty)}>
              {t(saving ? 'common.saving' : request ? 'form.save' : 'form.create')}
            </button>
          </div>
        </form>
        {request && <RequestHistory requestId={request.id} />}
      </div>
    </dialog>
  );
}

function RequestHistory({ requestId }: { requestId: number }) {
  const { t } = useTranslation();
  const history = useQuery({
    queryKey: ['activity', requestId],
    queryFn: () => api.activity(requestId),
  });
  return (
    <section aria-labelledby="history-title">
      <h3 id="history-title" className="mb-2 text-sm font-semibold">
        {t('form.history')}
      </h3>
      <div className="max-h-112 overflow-y-auto">
        <QueryState query={history}>{(entries) => <ActivityList entries={entries} />}</QueryState>
      </div>
    </section>
  );
}
