import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ActivityList } from './ActivityView';
import { api, ApiError, type ClientRequest, type RequestInput, type TeamMember } from './api';
import { PRIORITIES, PRIORITY_LABELS, requestRef, STATUS_LABELS, STATUSES } from './format';
import { useNotify, useUpdateRequest } from './hooks';
import { QueryState } from './ui';

const required = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);

/** Immediate feedback only; server/src/validation.ts is the authority. */
const formSchema = z
  .object({
    customerName: required('Customer name', 120),
    title: required('Title', 160),
    description: required('Description', 5000),
    contactEmail: z.string().trim().pipe(z.union([z.literal(''), z.email()], 'Enter a valid email address')),
    contactPhone: z
      .string()
      .trim()
      .regex(/^$|^(?=(?:\D*\d){7})\+?[\d\s().-]{7,25}$/, 'Enter a valid phone number'),
    priority: z.enum(['low', 'medium', 'high']),
    status: z.enum(['new', 'in_progress', 'waiting_for_customer', 'completed']),
    assigneeId: z.string(),
  })
  .refine((v) => v.contactEmail || v.contactPhone, {
    path: ['contactEmail'],
    message: 'Provide an email address or a phone number',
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
      notify({ tone: 'success', text: `${requestRef(data.id)} created.` });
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
      for (const { field, message } of err.details) {
        if (field in values) form.setError(field as keyof FormValues, { message });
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
  const label = (name: keyof FormValues, text: string, control: ReactNode, wide = false) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {text}
      </label>
      {control}
      {errors[name] && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {errors[name].message}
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
        {request ? `Edit ${requestRef(request.id)}` : 'New request'}
      </h2>
      <div className={request ? 'grid gap-8 lg:grid-cols-[3fr_2fr]' : ''}>
        <form onSubmit={submit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            {label('customerName', 'Customer name', <input {...field('customerName')} autoFocus />, true)}
            {label('title', 'Title', <input {...field('title')} />, true)}
            {label('description', 'Description', <textarea rows={4} {...field('description')} />, true)}
            {label('contactEmail', 'Contact email', <input type="email" {...field('contactEmail')} />)}
            {label('contactPhone', 'Contact phone', <input type="tel" {...field('contactPhone')} />)}
            <p className="-mt-2 text-sm text-slate-600 sm:col-span-2">Provide at least one contact method.</p>
            {label(
              'priority',
              'Priority',
              <select {...field('priority')}>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </select>,
            )}
            {label(
              'assigneeId',
              'Assignee',
              <select {...field('assigneeId')}>
                <option value="">Unassigned</option>
                {team.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role})
                  </option>
                ))}
              </select>,
            )}
            {request &&
              label(
                'status',
                'Status',
                <select {...field('status')}>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>,
              )}
          </div>
          {error && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {error.message}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving || (request !== null && !isDirty)}>
              {saving ? 'Saving…' : request ? 'Save changes' : 'Create request'}
            </button>
          </div>
        </form>
        {request && <RequestHistory requestId={request.id} />}
      </div>
    </dialog>
  );
}

function RequestHistory({ requestId }: { requestId: number }) {
  const history = useQuery({
    queryKey: ['activity', requestId],
    queryFn: () => api.activity(requestId),
  });
  return (
    <section aria-labelledby="history-title">
      <h3 id="history-title" className="mb-2 text-sm font-semibold">
        History
      </h3>
      <div className="max-h-112 overflow-y-auto">
        <QueryState query={history}>{(entries) => <ActivityList entries={entries} />}</QueryState>
      </div>
    </section>
  );
}
