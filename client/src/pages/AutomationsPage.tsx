import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { CARD } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadBoundary } from '../components/ui/LoadBoundary';
import { QueryError } from '../components/ui/QueryError';
import { QueryState } from '../components/ui/QueryState';
import { ExecutionHistory } from '../features/automations/ExecutionHistory';
import { useAutomationRules } from '../features/automations/queries';
import { RuleCard } from '../features/automations/RuleCard';
import { useTeamMembers } from '../features/requests/queries';
import { closeOverlay, openOverlay, useOverlay } from '../hooks/useCurrentRoute';
import { lazyComponent } from '../lib/lazyComponent';

const RuleDialog = lazyComponent(async () => (await import('../features/automations/RuleDialog')).RuleDialog);

export function AutomationsPage() {
  const { t } = useTranslation();
  const rules = useAutomationRules();
  const teamMembers = useTeamMembers();
  const team = teamMembers.data ?? [];
  const shown = useOverlay('rule');
  const edited = rules.data?.find(({ id }) => String(id) === shown);

  return (
    <>
      <PageHeader title={t('automations.title')} subtitle={t('automations.subtitle')}>
        <Button variant="primary" icon="plus" onClick={() => openOverlay('rule', 'new')}>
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
                  <RuleCard
                    key={rule.id}
                    rule={rule}
                    order={index + 1}
                    team={team}
                    onEdit={() => openOverlay('rule', String(rule.id))}
                  />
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

      {(shown === 'new' || edited) && (
        <LoadBoundary key={shown}>
          <Suspense>
            <RuleDialog rule={edited ?? null} team={team} onClose={() => closeOverlay('rule')} />
          </Suspense>
        </LoadBoundary>
      )}
    </>
  );
}
