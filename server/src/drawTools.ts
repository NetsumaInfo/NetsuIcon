import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { drawFindingText, drawLint, familyLint, IconError, importSvg, MODES, resolve, review, type IconDoc } from '@netsuicon/core';
import { z } from 'zod';
import { textPng } from './pictures';
import { guarded, text } from './reply';
import type { Store } from './store';

/** The most icons one review sheet holds: past that, the rows are too small to judge. */
const MOST = 24;

/** The drawing checks of an interface icon in a few lines: what edit_icon adds to its answer. */
export function drawAdvice(doc: IconDoc, inPack: boolean): string {
  if (doc.mode !== 'micro' || doc.nodes.length === 0) return '';
  const findings = drawLint(doc, inPack);
  if (findings.length === 0) return 'drawing checks: none failed.';
  return ['drawing checks (advice; the icon is saved):', ...findings.map((finding) => `  ${drawFindingText(finding)}`)].join('\n');
}

/** The icons of a pack out of scale with the rest, in one line; empty when none is. */
export function familyAdvice(docs: IconDoc[]): string {
  const found = [...familyLint(docs)];
  if (found.length === 0) return '';
  const names = found.map(([name, finding]) => `${name} ${finding.got}`).join(', ');
  return `out of scale with the family (longer side of the ink; aim ${found[0]![1].want}): ${names}`;
}

function reviewed(store: Store, pack: string | undefined, icons: string[] | undefined): IconDoc[] {
  const owner = pack === undefined ? undefined : store.readPack(pack);
  const names = icons ?? (pack === undefined ? [] : store.names(pack));
  if (names.length === 0) throw new IconError('nothing_to_review', 'Give "icons", or a "pack" that holds some.');
  if (names.length > MOST) throw new IconError('too_many', `${names.length} icons: a review holds ${MOST} at most. Give "icons", the ones to compare.`);
  const docs = names.map((name) => resolve(store.read(name, pack), owner));
  const app = docs.find((doc) => doc.mode !== 'micro');
  if (app) throw new IconError('not_micro', `"${app.name}" is an application icon: review is for interface icons. Use proof.`);
  return docs;
}

export function registerDraw(server: McpServer, store: Store): void {
  server.registerTool(
    'review',
    {
      description:
        'A review sheet of interface icons, as one PNG: on a light and a dark surface, the family in a row, the same row blurred (equal weight reads as an even grey), then each icon beside its name at 16, 20 and 24 px. Then the drawing checks of each icon. Use it before calling a family done.',
      inputSchema: {
        pack: z.string().optional().describe('The pack the icons are in. Alone: all its icons, up to 24.'),
        icons: z.array(z.string()).min(1).max(MOST).optional().describe('The icons to compare. Outside a pack: their names at the root.'),
        sizes: z.array(z.number().int().min(8).max(64)).min(1).max(4).optional().describe('Sizes in CSS pixels. Default [16, 20, 24].'),
      },
    },
    (args) =>
      guarded(() => {
        const docs = reviewed(store, args.pack, args.icons);
        const sheet = review(docs, { sizes: args.sizes });
        const advice = docs.map((doc) => drawAdvice(doc, args.pack !== undefined).replace('drawing checks', `${doc.name}: drawing checks`));
        const said = [sheet.legend, ...advice, familyAdvice(docs)].filter(Boolean).join('\n');
        return { content: [{ type: 'image', data: textPng(sheet.svg, sheet.width).toString('base64'), mimeType: 'image/png' }, { type: 'text', text: said }] };
      }),
  );

  server.registerTool(
    'import_svg',
    {
      description:
        'Creates an icon from an SVG, to animate it or to draw a family beside icons that already exist: shapes, groups, paint, gradients, a plain blur, a one-path clip, <use> and simple transforms. In a pack, it is fitted to the view box of the pack, what the pack already gives is left to it, and a colour of the palette is written as its $name. Answers with what it left out.',
      inputSchema: {
        name: z.string().describe('Name of the new icon: lowercase letters, digits and dashes.'),
        pack: z.string().optional().describe('The pack to put it in.'),
        svg: z.string().describe('The SVG file, as text.'),
        mode: z.enum(MODES).optional().describe('Outside a pack. Default: micro for a view box up to 64, app above.'),
      },
    },
    (args) =>
      guarded(() => {
        if (store.exists(args.name, args.pack)) throw new IconError('icon_exists', `An icon named "${args.name}" already exists.`);
        const owner = args.pack === undefined ? undefined : store.readPack(args.pack);
        const frame = owner === undefined ? { mode: args.mode } : { mode: owner.mode, size: owner.size, style: owner.style, palette: owner.palette };
        const { doc, dropped } = importSvg(args.svg, { name: args.name, ...frame });
        store.write(doc, args.pack);
        const left = dropped.length === 0 ? 'left out: nothing' : ['left out:', ...dropped.map((line) => `  ${line}`)].join('\n');
        const nodes = doc.nodes.map((node) => `${node.id} (${node.type})`).join(', ');
        return text([`${doc.name}: imported, ${doc.mode}, view box ${doc.size}. nodes: ${nodes}`, left, drawAdvice(store.drawn(args.name, args.pack), owner !== undefined)].filter(Boolean).join('\n'));
      }),
  );
}
