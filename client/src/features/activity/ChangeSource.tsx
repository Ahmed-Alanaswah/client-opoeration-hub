import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/ui/Icon';

interface Decision {
  activeRequests: number;
  tieBroken: boolean;
  candidates: { id: number; name: string; activeRequests: number }[];
}

/** Says who or what made a change and, for workload-based assignment, why that member was chosen. */
export function ChangeSource({ details }: { details: Record<string, unknown> }) {
  const { t } = useTranslation();
  const { source, ruleName, decision } = details as { source?: string; ruleName?: string; decision?: Decision };
  // Entries written before sources were recorded have none.
  if (!source) return null;
  return (
    <div className="mt-0.5 text-muted">
      <p>
        {source === 'automation' ? (
          <>
            {t('activity.byRule')}: <bdi>{ruleName}</bdi>
          </>
        ) : (
          t(source === 'smart_assign' ? 'activity.bySmartAssign' : 'activity.byPerson')
        )}
      </p>
      {decision && (
        <div className="mt-2 rounded-control border border-line bg-canvas px-3 py-2.5">
          <p className="flex items-start gap-1.5">
            <Icon name="balance" className="mt-0.5 size-4 text-accent-solid" />
            {t('activity.decision', { active: decision.activeRequests })}
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {decision.candidates.map(({ id, name, activeRequests }) => (
              <li key={id} className="rounded-full border border-line bg-surface px-2 py-0.5 text-xs">
                <bdi>{name}</bdi>: <span className="font-semibold text-ink tabular-nums">{activeRequests}</span>
              </li>
            ))}
          </ul>
          {decision.tieBroken && <p className="mt-2 text-xs">{t('activity.tieBroken')}</p>}
        </div>
      )}
    </div>
  );
}
