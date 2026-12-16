import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AutomationRule } from '../api/contracts';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { CARD } from '../components/ui/Card';
import { Dialog } from '../components/ui/Dialog';
import { EmptyState } from '../components/ui/EmptyState';
import { QueryError } from '../components/ui/QueryError';
import { QueryState } from '../components/ui/QueryState';
import { ExecutionHistory } from '../features/automations/ExecutionHistory';
import { useAutomationRules } from '../features/automations/queries';
import { RuleCard } from '../features/automations/RuleCard';
import { RuleForm } from '../features/automations/RuleForm';
import { useTeamMembers } from '../features/requests/queries';

export function AutomationsPage() {
  const { t } = useTranslation();
  const rules = useAutomationRules();
  const teamMembers = useTeamMembers();
  const team = teamMembers.data ?? [];
  const [editing, setEditing] = useState<AutomationRule | 'new' | null>(null);

  return (
    <>
      <PageHeader title={t('automations.title')} subtitle={t('automations.subtitle')}>
        <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
          {t('automations.newRule')}
        </Button>
      </PageHeader>

      {!rules.error && <QueryError query={teamMembers} />}
      <QueryState query={rules}>
        {(data) => (
          <>
            {data.length ? (
              <ol className="space-y-3">
                {data.map((rule, index) => (
                  <RuleCard key={rule.id} rule={rule} order={index + 1} team={team} onEdit={() => setEditing(rule)} />
                ))}
              </ol>
            ) : (
              <div className={CARD}>
                <EmptyState icon="bolt" text={t('automations.empty')} />
              </div>
            )}
            <ExecutionHistory rules={data} />
          </>
        )}
      </QueryState>

      {editing && (
        <Dialog
          title={t(editing === 'new' ? 'automations.newRule' : 'automations.editRule')}
          width="max-w-3xl"
          onClose={() => setEditing(null)}
        >
          {(close) => (
            <RuleForm rule={editing === 'new' ? null : editing} team={team} onSaved={close} onCancel={close} />
          )}
        </Dialog>
      )}
    </>
  );
}
