import { useTranslation } from 'react-i18next';
import type { AutomationRuleInput, TeamMember } from '../../api/contracts';
import { Icon } from '../../components/ui/Icon';
import { ACTION_ICONS, TRIGGER_ICONS } from './ruleIcons';

/** The rule in words, used both in the list and as the live preview in the form. */
export function RuleSummary({ rule, team }: { rule: AutomationRuleInput; team: TeamMember[] }) {
  const { t } = useTranslation();
  const { priority, status, assignment } = rule.conditions;
  const conditions = [
    priority && `${t('fields.priority')}: ${t(`priority.${priority}`)}`,
    status && `${t('fields.status')}: ${t(`status.${status}`)}`,
    assignment && t(`automations.assignment.${assignment}`),
  ].filter(Boolean);
  const memberId = rule.action.type === 'assign_member' ? rule.action.memberId : null;
  const member = team.find(({ id }) => id === memberId);

  const steps = [
    {
      label: t('automations.when'),
      icon: TRIGGER_ICONS[rule.trigger],
      text: t(`automations.trigger.${rule.trigger}`),
    },
    {
      label: t('automations.if'),
      icon: 'filter' as const,
      text: conditions.join(t('automations.and')) || t('automations.anyRequest'),
    },
    {
      label: t('automations.then'),
      icon: ACTION_ICONS[rule.action.type],
      text:
        rule.action.type === 'assign_member'
          ? t('automations.assignTo', { name: member?.name ?? '…' })
          : t(`automations.action.${rule.action.type}`),
    },
  ];
  return (
    <div className="@container">
      <ol className="grid gap-2 @xl:grid-cols-3">
        {steps.map(({ label, icon, text }, index) => (
          <li key={label} className="flex items-center gap-2">
            <div className="flex h-full min-w-0 flex-1 gap-2.5 rounded-control border border-line bg-surface px-3 py-2.5 text-sm">
              <Icon name={icon} className="mt-0.5 size-4.5 text-accent-solid" />
              <p className="min-w-0">
                <span className="block text-xs font-semibold text-accent-ink">{label}</span>
                {text}
              </p>
            </div>
            {index < steps.length - 1 && (
              <Icon name="arrow-right" className="-me-0.5 hidden size-4 text-muted @xl:block" />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
