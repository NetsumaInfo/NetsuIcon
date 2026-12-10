import clsx from 'clsx';
import { Package, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lint, resolve, toSvg, type IconDoc, type Pack } from '@netsuicon/core';
import { iconKey } from '../lib/fresh';
import type { Picked } from '../lib/picked';
import type { PackListing } from '../lib/useIcons';
import { FindingCount } from './FindingCount';
import { FreshMark } from './FreshMark';
import { IconBox } from './IconBox';

const ROW = 'flex items-center gap-3 rounded-control px-2 py-1.5 text-left';

function rowTone(current: boolean): string {
  return current ? 'bg-accent text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg';
}

interface IconRowProps {
  icon: IconDoc;
  pack?: Pack;
  current: boolean;
  /** The agent changed it a moment ago. */
  fresh: boolean;
  onSelect(): void;
}

function IconRow({ icon, pack, current, fresh, onSelect }: IconRowProps) {
  const { t } = useTranslation();
  const findings = pack ? lint(icon, pack).length : 0;
  return (
    <button type="button" aria-current={current} onClick={onSelect} className={clsx(ROW, rowTone(current))}>
      <IconBox svg={toSvg(resolve(icon, pack))} app={icon.mode === 'app'} className="size-5 shrink-0 text-fg" />
      <span className="min-w-0 flex-1 truncate" title={icon.name}>
        {icon.name}
      </span>
      {fresh && <FreshMark />}
      {pack === undefined && <span className="shrink-0 text-muted">{t(`list.${icon.mode}`)}</span>}
      <FindingCount count={findings} />
    </button>
  );
}

interface IconListProps {
  /** The icons outside the packs. */
  icons: IconDoc[];
  packs: PackListing[];
  /** What is on screen. */
  current: Picked;
  /** The icons the agent changed a moment ago, by `iconKey`. */
  fresh: ReadonlySet<string>;
  onSelect(picked: Picked): void;
}

/** The next or the previous row of the list, from the one that has the focus. */
function moveFocus(list: HTMLElement, event: React.KeyboardEvent): void {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const rows = [...list.querySelectorAll<HTMLButtonElement>('button')];
  const at = rows.indexOf(document.activeElement as HTMLButtonElement);
  if (at === -1) return;
  event.preventDefault();
  rows[Math.min(rows.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus();
}

/** Every pack and every icon of the folder, with a field that narrows them by name. */
export function IconList({ icons, packs, current, fresh, onSelect }: IconListProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const wanted = query.trim().toLowerCase();
  const fits = (icon: IconDoc): boolean => icon.name.includes(wanted);
  // A pack whose name fits shows all its icons; another shows the ones that fit, and goes when none does.
  const shelves = packs
    .map((entry) => ({ ...entry, icons: entry.pack.name.includes(wanted) ? entry.icons : entry.icons.filter(fits) }))
    .filter((entry) => wanted === '' || entry.icons.length > 0);
  const loose = icons.filter(fits);
  // The row on screen is brought into view: opening an icon from the sheet or the address must not leave it below the fold.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [current.pack, current.icon]);

  // "/" goes to the filter from anywhere, as in a code editor's file list.
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const jump = (event: KeyboardEvent): void => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable]');
      if (event.key !== '/' || typing || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      field.current?.focus();
    };
    window.addEventListener('keydown', jump);
    return () => window.removeEventListener('keydown', jump);
  }, []);

  return (
    <nav aria-label={t('list.title')} className="flex w-48 shrink-0 flex-col gap-2 rounded-panel bg-surface p-2 xl:w-56">
      <label className="flex h-control shrink-0 items-center gap-2 rounded-control bg-bg px-2 text-muted focus-within:text-fg focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-primary">
        <Search aria-hidden className="size-3 shrink-0" />
        <input
          ref={field}
          type="search"
          aria-keyshortcuts="/"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('list.filter')}
          aria-label={t('list.filter')}
          className="peer min-w-0 flex-1 bg-transparent text-fg outline-hidden placeholder:text-muted"
        />
        {/* The shortcut, shown while the field waits: gone once it has the focus or a word. */}
        {query === '' && (
          <kbd aria-hidden className="rounded-inner border border-border px-1 font-mono text-muted peer-focus:hidden">
            /
          </kbd>
        )}
      </label>
      <div ref={list} onKeyDown={(event) => list.current && moveFocus(list.current, event)} className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        {shelves.length === 0 && loose.length === 0 && <p className="px-2 py-1 text-muted">{t('list.none')}</p>}
        {shelves.map(({ pack, icons: inside }) => {
          const here = current.pack === pack.name && current.icon === undefined;
          // A pack lists its icons when it is open or when the filter looks inside it: hundreds of rows otherwise.
          const open = current.pack === pack.name || wanted !== '';
          // Closed, the pack itself says the agent is at work inside it.
          const busy = open ? 0 : inside.filter((icon) => fresh.has(iconKey(pack.name, icon.name))).length;
          return (
            <section key={pack.name} className={clsx('flex flex-col gap-0.5', open && 'pb-3')}>
              <button type="button" aria-current={here} aria-expanded={open} onClick={() => onSelect({ pack: pack.name })} className={clsx(ROW, 'font-semibold', here ? 'bg-accent text-fg' : 'text-fg hover:bg-surface-2')}>
                <Package aria-hidden className="size-4 shrink-0 text-muted" />
                <span className="min-w-0 flex-1 truncate">{pack.name}</span>
                {busy > 0 && <FreshMark count={busy} />}
                <span className="shrink-0 font-normal text-muted">{inside.length}</span>
              </button>
              {open && inside.map((icon) => (
                <IconRow
                  key={icon.name}
                  icon={icon}
                  pack={pack}
                  current={current.pack === pack.name && current.icon === icon.name}
                  fresh={fresh.has(iconKey(pack.name, icon.name))}
                  onSelect={() => onSelect({ pack: pack.name, icon: icon.name })}
                />
              ))}
            </section>
          );
        })}
        {loose.length > 0 && packs.length > 0 && <h2 className="px-2 py-1 text-muted">{t('list.loose')}</h2>}
        {loose.map((icon) => (
          <IconRow
            key={icon.name}
            icon={icon}
            current={current.pack === undefined && current.icon === icon.name}
            fresh={fresh.has(iconKey(undefined, icon.name))}
            onSelect={() => onSelect({ icon: icon.name })}
          />
        ))}
      </div>
    </nav>
  );
}
