import type { IconDoc } from '@netsuicon/core';

/** How long an icon the agent just changed stays marked, in milliseconds. */
export const FRESH_MS = 6000;

/** An icon wherever it lives: its pack and its name. */
export function iconKey(pack: string | undefined, name: string): string {
  return `${pack ?? ''}/${name}`;
}

/** Each icon of a reading of the folder, by key, with what its file says. */
export function prints(icons: IconDoc[], packs: { pack: { name: string }; icons: IconDoc[] }[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const icon of icons) out.set(iconKey(undefined, icon.name), JSON.stringify(icon));
  for (const { pack, icons: inside } of packs) for (const icon of inside) out.set(iconKey(pack.name, icon.name), JSON.stringify(icon));
  return out;
}

/**
 * The icons that changed between two readings of the folder: a new one, or one whose file differs. A removed
 * icon is not there to be marked. The first reading marks nothing: the user did not see the folder before it.
 */
export function changedIcons(before: Map<string, string> | undefined, after: Map<string, string>): string[] {
  if (before === undefined) return [];
  return [...after].filter(([key, print]) => before.get(key) !== print).map(([key]) => key);
}
