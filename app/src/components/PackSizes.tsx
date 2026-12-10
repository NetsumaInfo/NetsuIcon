import clsx from 'clsx';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { resolve, toSvg, type IconDoc, type Pack } from '@netsuicon/core';
import { IconBox } from './IconBox';
import { PAPERS, type Paper } from './PaperSwitch';

/** The sizes an interface icon is used at, beside text. */
const SIZES = [16, 20, 24] as const;
/** The size of the family rows: the largest of them. */
const ROW = 24;

interface Drawn {
  name: string;
  svg: string;
}

function Family({ icons, squint }: { icons: Drawn[]; squint: boolean }) {
  return (
    <div className={clsx('flex flex-wrap gap-3', squint && 'blur-[0.9px]')}>
      {icons.map((icon) => (
        <IconBox key={icon.name} svg={icon.svg} label={icon.name} className="shrink-0" style={{ width: ROW, height: ROW }} />
      ))}
    </div>
  );
}

function Surface({ icons, paper }: { icons: Drawn[]; paper: Paper }) {
  const { t } = useTranslation();
  return (
    <section aria-label={t(`stage.${paper}`)} className={clsx('flex min-w-0 flex-1 flex-col gap-3 rounded-inner p-4', PAPERS[paper])}>
      <h3 className="opacity-60">{t('sizes.family', { surface: t(`stage.${paper}`), size: ROW })}</h3>
      <Family icons={icons} squint={false} />
      <h3 className="opacity-60">{t('sizes.squint')}</h3>
      <Family icons={icons} squint />
      <h3 className="opacity-60">{t('sizes.beside', { sizes: SIZES.join(', ') })}</h3>
      <ul className="flex flex-col gap-2">
        {icons.map((icon) => (
          <li key={icon.name} className="grid grid-cols-3 gap-x-4">
            {SIZES.map((size) => (
              // Text a little smaller than the icon, the way a label sits beside it in a toolbar or a menu.
              <span key={size} className="flex min-w-0 items-center gap-1.5" style={{ fontSize: Math.round(size * 0.8) }}>
                <IconBox svg={icon.svg} className="shrink-0" style={{ width: size, height: size }} />
                <span className="truncate" title={icon.name}>
                  {icon.name}
                </span>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

interface PackSizesProps {
  pack: Pack;
  icons: IconDoc[];
}

/**
 * The icons of a pack at the sizes they are used at, at rest: on a light and a dark surface, in a row, the row
 * blurred, then each beside its name. The view that tells whether a family reads as one at 16 px.
 */
export function PackSizes({ pack, icons }: PackSizesProps) {
  const drawn = useMemo(() => icons.map((icon) => ({ name: icon.name, svg: toSvg(resolve(icon, pack)) })), [icons, pack]);
  return (
    <div className="flex min-h-0 flex-1 gap-2 overflow-y-auto">
      <Surface icons={drawn} paper="light" />
      <Surface icons={drawn} paper="dark" />
    </div>
  );
}
