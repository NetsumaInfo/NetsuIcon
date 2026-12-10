import { useTranslation } from 'react-i18next';

/** A dot beside an icon the agent changed a moment ago, and the words for a screen reader. */
export function FreshMark({ count }: { count?: number }) {
  const { t } = useTranslation();
  const words = count === undefined ? t('fresh.icon') : t('fresh.pack', { count });
  return (
    <span className="flex shrink-0 items-center" title={words}>
      <span aria-hidden className="size-1.5 rounded-control bg-primary" />
      <span className="sr-only">{words}</span>
    </span>
  );
}
