import { useTranslation } from 'react-i18next';
import type { DashboardMetrics, SlaStatus } from '../../api/contracts';
import { Icon } from '../../components/ui/Icon';
import { SegmentedBar } from '../../components/ui/SegmentedBar';
import { MARK_TONE } from '../../components/ui/tones';
import { routeHref } from '../../hooks/useCurrentRoute';
import { LANGUAGES, type Language } from '../../i18n';
import { SLA_STYLES } from './slaStyles';

const OPEN: SlaStatus[] = ['breached', 'due_soon', 'on_track'];
const COMPLETED: SlaStatus[] = ['met', 'missed'];

/** Requests against their deadlines. Each figure opens the requests it counts. */
export function SlaHealth({ sla }: { sla: DashboardMetrics['sla'] }) {
  const { t, i18n } = useTranslation();
  const completed = sla.met + sla.missed;
  const percent = new Intl.NumberFormat(LANGUAGES[i18n.language as Language].dateLocale, { style: 'percent' });
  return (
    <div className="@container">
      <div className="grid gap-x-8 gap-y-6 @xl:grid-cols-2 @4xl:grid-cols-[3fr_2fr]">
        <Group title={t('sla.openRequests')} statuses={OPEN} sla={sla} columns="@4xl:grid-cols-3" />
        <Group
          title={t('sla.completedRequests')}
          note={completed ? t('sla.onTimeRate', { rate: percent.format(sla.met / completed) }) : undefined}
          statuses={COMPLETED}
          sla={sla}
          columns="@4xl:grid-cols-2"
        />
      </div>
    </div>
  );
}

function Group({
  title,
  note,
  statuses,
  sla,
  columns,
}: {
  title: string;
  note?: string | undefined;
  statuses: SlaStatus[];
  sla: DashboardMetrics['sla'];
  columns: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <h3 className="mb-2 flex flex-wrap justify-between gap-x-3 text-sm text-muted">
        {title}
        {note && <span className="font-medium text-ink">{note}</span>}
      </h3>
      <SegmentedBar segments={statuses.map((key) => ({ key, value: sla[key], tone: SLA_STYLES[key].tone }))} />
      <ul className={`mt-3 grid gap-2 ${columns}`}>
        {statuses.map((status) => {
          const { tone, icon } = SLA_STYLES[status];
          return (
            <li key={status}>
              <a
                href={routeHref('board', { sla: status })}
                className="flex h-full items-center gap-2.5 rounded-control border border-line px-3 py-2 text-sm transition-colors duration-150 hover:border-control hover:bg-canvas"
              >
                <Icon name={icon} className={`size-4.5 ${MARK_TONE[tone]}`} />
                <span className="min-w-0 flex-1">{t(`sla.status.${status}`)}</span>
                <span className="text-lg font-semibold tabular-nums">{sla[status]}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
