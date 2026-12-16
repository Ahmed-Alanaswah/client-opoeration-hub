import type { ActivityEntry } from '../../api/contracts';
import { CARD } from '../../components/ui/Card';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { ActivityList } from './ActivityList';

/** The whole log, divided into the days of this device's time zone. */
export function ActivityByDay({ entries }: { entries: ActivityEntry[] }) {
  const formatDay = useFormatDateTime({ dateStyle: 'full' });
  const days = new Map<string, ActivityEntry[]>();
  for (const entry of entries) {
    const day = formatDay(entry.createdAt);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }
  return (
    <div className="max-w-4xl space-y-6">
      {[...days].map(([day, ofDay]) => (
        <section key={day}>
          <h2 className="mb-2.5 text-sm font-semibold text-muted">{day}</h2>
          <div className={`p-4 sm:p-5 ${CARD}`}>
            <ActivityList entries={ofDay} showRequest timeOnly />
          </div>
        </section>
      ))}
    </div>
  );
}
