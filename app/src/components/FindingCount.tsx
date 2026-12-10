import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** How many times an icon departs from its pack: a sign that reads as a warning, and the words for a screen reader. */
export function FindingCount({ count }: { count: number }) {
  const { t } = useTranslation();
  if (count === 0) return null;
  const words = t('pack.findings', { count });
  return (
    <span className="flex shrink-0 items-center gap-0.5 text-warn" title={words}>
      <TriangleAlert aria-hidden className="size-3" />
      <span aria-hidden>{count}</span>
      <span className="sr-only">{words}</span>
    </span>
  );
}
