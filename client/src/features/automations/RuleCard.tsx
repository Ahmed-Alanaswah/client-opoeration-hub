import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AutomationRule, TeamMember } from '../../api/contracts';
import { Badge } from '../../components/ui/Badge';
import { IconButton } from '../../components/ui/Button';
import { CARD } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Switch } from '../../components/ui/Controls';
import { useDeleteRule, useToggleRule } from './mutations';
import { RuleSummary } from './RuleSummary';

export function RuleCard({
  rule,
  order,
  team,
  onEdit,
}: {
  rule: AutomationRule;
  order: number;
  team: TeamMember[];
  onEdit: () => void;
}) {
  const { t } = useTranslation();
  const toggle = useToggleRule(rule.id);
  const remove = useDeleteRule(rule.id);
  const [confirming, setConfirming] = useState(false);
  const busy = toggle.isPending || remove.isPending;
  const enabled = toggle.isPending ? toggle.variables : rule.enabled;

  return (
    <li aria-busy={busy} className={`animate-enter p-4 sm:p-5 ${CARD}`}>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-2 font-semibold wrap-anywhere">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sunken text-xs text-muted tabular-nums">
            {order}
          </span>
          <bdi>{rule.name}</bdi>
          {rule.isDemo && <Badge>{t('automations.demo')}</Badge>}
          {!enabled && <Badge icon="pause">{t('automations.disabled')}</Badge>}
        </p>
        <div className="flex items-center gap-1">
          <div className="me-2">
            <Switch
              label={t('automations.enabled')}
              aria-label={`${t('automations.enabled')}: ${rule.name}`}
              checked={enabled}
              disabled={busy}
              onChange={(e) => toggle.mutate(e.target.checked)}
            />
          </div>
          <IconButton icon="pencil" label={t('automations.edit')} disabled={busy} onClick={onEdit} />
          <IconButton
            icon="trash"
            label={t('automations.delete')}
            tone="danger"
            disabled={busy}
            onClick={() => setConfirming(true)}
          />
        </div>
      </div>
      <div className={`transition-opacity duration-200 ${enabled ? '' : 'opacity-75'}`}>
        <RuleSummary rule={rule} team={team} />
      </div>
      {confirming && (
        <ConfirmDialog
          title={t('automations.deleteTitle')}
          description={t('automations.deleteDescription', { name: rule.name })}
          confirmLabel={t('automations.confirmDelete')}
          onConfirm={() => remove.mutate(undefined)}
          onClose={() => setConfirming(false)}
        />
      )}
    </li>
  );
}
