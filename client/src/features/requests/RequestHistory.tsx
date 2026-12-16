import { useTranslation } from 'react-i18next';
import { QueryState } from '../../components/ui/QueryState';
import { RowsSkeleton } from '../../components/ui/Skeleton';
import { ActivityList } from '../activity/ActivityList';
import { useActivity } from '../activity/queries';

/** Beside the form on wide screens, where it takes the form's height and scrolls on its own. */
export function RequestHistory({ requestId }: { requestId: number }) {
  const { t } = useTranslation();
  const history = useActivity(requestId);
  return (
    <section
      aria-labelledby="history-title"
      className="relative border-t border-line bg-canvas lg:border-s lg:border-t-0"
    >
      <div
        // Focusable so that the keyboard can scroll it.
        tabIndex={0}
        className="p-5 -outline-offset-2 sm:p-6 lg:absolute lg:inset-0 lg:overflow-y-auto"
      >
        <h3 id="history-title" className="mb-4 text-sm font-semibold">
          {t('form.history')}
        </h3>
        <QueryState query={history} skeleton={<RowsSkeleton framed={false} />}>
          {(entries) => <ActivityList entries={entries} />}
        </QueryState>
      </div>
    </section>
  );
}
