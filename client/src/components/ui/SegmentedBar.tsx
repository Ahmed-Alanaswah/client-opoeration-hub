import { FILL_TONE, type Tone } from './tones';

/** Parts of a whole. Decorative: the legend beside it states every value. */
export function SegmentedBar({ segments }: { segments: { key: string; value: number; tone: Tone }[] }) {
  return (
    <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-sunken">
      {segments.map(
        ({ key, value, tone }) =>
          value > 0 && (
            <div
              key={key}
              className={`min-w-1.5 transition-[flex-grow] duration-300 ${FILL_TONE[tone]}`}
              style={{ flexGrow: value }}
            />
          ),
      )}
    </div>
  );
}
