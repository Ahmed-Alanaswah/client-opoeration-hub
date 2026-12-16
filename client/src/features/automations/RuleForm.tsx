import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  ACTION_TYPES,
  ASSIGNMENT_STATES,
  PRIORITIES,
  STATUSES,
  TRIGGERS,
  type AutomationRule,
  type TeamMember,
} from '../../api/contracts';
import { errorCode } from '../../api/errors';
import { Button } from '../../components/ui/Button';
import { ChoiceCards } from '../../components/ui/ChoiceCards';
import { Input, Select, Switch } from '../../components/ui/Controls';
import { DialogFooter } from '../../components/ui/Dialog';
import { Field } from '../../components/ui/Field';
import { Message } from '../../components/ui/Message';
import { useSaveRule } from './mutations';
import { ACTION_ICONS, TRIGGER_ICONS } from './ruleIcons';
import { MAX_RULE_NAME, ruleFormSchema, toFormValues, toRuleInput, type RuleFormValues } from './ruleSchema';
import { RuleSummary } from './RuleSummary';

type TextField = 'name' | 'priority' | 'status' | 'assignment' | 'memberId';

export function RuleForm({
  rule,
  team,
  onSaved,
  onCancel,
}: {
  rule: AutomationRule | null;
  team: TeamMember[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const save = useSaveRule(rule?.id ?? null);
  const form = useForm<RuleFormValues>({ resolver: zodResolver(ruleFormSchema), defaultValues: toFormValues(rule) });
  const { errors, isSubmitted } = form.formState;
  const values = form.watch();

  const submit = form.handleSubmit((input) => save.mutate(toRuleInput(input), { onSuccess: onSaved }));

  // The trigger and action decide which conditions make sense, so all errors are checked again.
  const choose = <K extends 'trigger' | 'action'>(name: K) => (value: RuleFormValues[K]) => {
    form.setValue(name, value as never, { shouldDirty: true });
    if (isSubmitted) void form.trigger();
  };

  const labels: Record<TextField, string> = {
    name: t('automations.name'),
    priority: t('fields.priority'),
    status: t('fields.status'),
    assignment: t('automations.assignmentLabel'),
    memberId: t('automations.member'),
  };
  const field = (name: TextField) => {
    const key = errors[name]?.message as 'required' | 'tooLong' | 'neverApplies' | undefined;
    const error = key && t(`validation.${key}`, { field: labels[name], max: MAX_RULE_NAME });
    return { id: `rule-${name}`, label: labels[name], error };
  };
  const control = (name: TextField) => ({
    ...form.register(name),
    id: `rule-${name}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `rule-${name}-error` : undefined,
  });

  return (
    <form onSubmit={submit} noValidate>
      <div className="p-5 sm:p-6">
        <Field {...field('name')}>
          <Input dir="auto" data-autofocus {...control('name')} />
        </Field>

        <div className="mt-6">
          <Step number={1} title={t('automations.when')} hint={t('automations.whenHint')}>
            <ChoiceCards
              name="trigger"
              legend={t('automations.triggerLabel')}
              hideLegend
              columns="sm:grid-cols-3"
              value={values.trigger}
              onChange={choose('trigger')}
              options={TRIGGERS.map((value) => ({
                value,
                label: t(`automations.trigger.${value}`),
                icon: TRIGGER_ICONS[value],
              }))}
            />
          </Step>

          <Step number={2} title={t('automations.if')} hint={t('automations.ifHint')}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field {...field('priority')}>
                <Select {...control('priority')}>
                  <option value="">{t('automations.any')}</option>
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {t(`priority.${priority}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field {...field('status')}>
                <Select {...control('status')}>
                  <option value="">{t('automations.any')}</option>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t(`status.${status}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field {...field('assignment')}>
                <Select {...control('assignment')}>
                  <option value="">{t('automations.any')}</option>
                  {ASSIGNMENT_STATES.map((state) => (
                    <option key={state} value={state}>
                      {t(`automations.assignment.${state}`)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Step>

          <Step number={3} title={t('automations.then')} hint={t('automations.thenHint')} last>
            <ChoiceCards
              name="action"
              legend={t('automations.actionLabel')}
              hideLegend
              columns="sm:grid-cols-2"
              value={values.action}
              onChange={choose('action')}
              options={ACTION_TYPES.map((value) => ({
                value,
                label: t(`automations.action.${value}`),
                icon: ACTION_ICONS[value],
              }))}
            />
            {values.action === 'assign_member' && (
              <div className="mt-3 animate-enter">
                <Field {...field('memberId')}>
                  <Select {...control('memberId')}>
                    <option value="">{t('automations.chooseMember')}</option>
                    {team.map(({ id, name, role }) => (
                      <option key={id} value={id}>
                        {name}, {role}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}
          </Step>
        </div>

        <section
          aria-labelledby="rule-preview"
          aria-live="polite"
          className="mt-6 rounded-control border border-accent-line bg-accent-soft p-4"
        >
          <h3 id="rule-preview" className="mb-2.5 text-sm font-semibold text-accent-ink">
            {t('automations.preview')}
          </h3>
          <RuleSummary rule={toRuleInput(values)} team={team} />
        </section>

        {save.error && (
          <div className="mt-4">
            <Message tone="danger">{t(`errors.${errorCode(save.error)}`)}</Message>
          </div>
        )}
      </div>
      <DialogFooter>
        <div className="me-auto">
          <Switch label={t('automations.enabled')} {...form.register('enabled')} />
        </div>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" variant="primary" loading={save.isPending}>
          {t(save.isPending ? 'common.saving' : 'automations.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Step({
  number,
  title,
  hint,
  last = false,
  children,
}: {
  number: number;
  title: string;
  hint: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="relative flex gap-3.5">
      <div aria-hidden className="flex flex-col items-center">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-white tabular-nums">
          {number}
        </span>
        {!last && <span className="w-px flex-1 bg-accent-line" />}
      </div>
      <div className={`min-w-0 flex-1 ${last ? '' : 'pb-6'}`}>
        <h3 className="mb-2.5 pt-0.5 text-sm">
          <span className="font-semibold">{title}</span> <span className="text-muted">{hint}</span>
        </h3>
        {children}
      </div>
    </section>
  );
}
