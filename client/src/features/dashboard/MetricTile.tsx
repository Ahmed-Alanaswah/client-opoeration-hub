import { CARD } from '../../components/ui/Card';
import { Icon, type IconName } from '../../components/ui/Icon';
import { SOFT_TONE, type Tone } from '../../components/ui/tones';

/** One figure that opens the records behind it. The tone applies only when there is something to act on. */
export function MetricTile({
  label,
  value,
  note,
  href,
  icon,
  tone,
}: {
  label: string;
  value: number;
  note: string;
  href: string;
  icon: IconName;
  tone: Tone;
}) {
  return (
    <a
      href={href}
      className={`group flex flex-col p-4 transition duration-200 hover:-translate-y-0.5 hover:border-control hover:shadow-raised sm:p-5 ${CARD}`}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm text-muted">{label}</span>
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-control border ${SOFT_TONE[value ? tone : 'neutral']}`}
        >
          <Icon name={icon} className="size-5" />
        </span>
      </span>
      <span className="mt-1 text-3xl font-semibold tabular-nums">{value}</span>
      <span className="mt-auto flex items-end justify-between gap-2 pt-2 text-xs text-muted">
        {note}
        <Icon
          name="arrow-right"
          className="size-4 text-accent-solid opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
        />
      </span>
    </a>
  );
}
