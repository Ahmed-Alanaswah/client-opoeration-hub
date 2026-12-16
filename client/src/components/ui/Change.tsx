/** "from → to" in reading order. Each side is isolated so mixed scripts cannot reorder it. */
export function Change({ from, to }: { from: string; to: string }) {
  return (
    <>
      <bdi>{from}</bdi> <span className="inline-block rtl:-scale-x-100">→</span> <bdi>{to}</bdi>
    </>
  );
}
