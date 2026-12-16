import { Icon } from './Icon';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('');

/** Decorative: the name is always written beside it. */
export function Avatar({ name }: { name: string | null }) {
  return name ? (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-100 text-[0.6875rem] font-semibold text-brand-700 uppercase"
    >
      {initials(name)}
    </span>
  ) : (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-full border border-dashed border-control text-muted"
    >
      <Icon name="user" className="size-3.5" />
    </span>
  );
}
