// Writes the pictures of the README from the icons of the folder: `pnpm --filter @netsuicon/server readme`.
// Each one is an animated SVG where the icons play by themselves, for a page that shows it as an `<img>`.
// Run it again after an icon changed; it does not need the server.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { demo, exportCss, onPlatform, resolve, review, type DemoOptions, type IconDoc, type Platform } from '@netsuicon/core';
import { Store } from '../src/store';

const here = path.dirname(fileURLToPath(import.meta.url));
const store = new Store(path.join(here, '../../icons'));
const out = path.join(here, '../../docs/images');

/** The colours of the app: its darkest background, its text, its quiet text. */
const PAPER = '#0a0b0e';
const INK = '#e3e4e8';
const QUIET = '#888d99';
const SIDE = 72;
const WIDE = 132;
const TALL = 124;
const EDGE = 20;
/** Each icon starts a little after the one before it. */
const STAGGER = 220;

interface Cell {
  pack: string;
  icon: string;
  /** Written under the icon. Default: its name. */
  caption?: string;
  show?: DemoOptions;
}

function drawn({ pack, icon }: Cell): IconDoc {
  const owner = store.readPack(pack);
  return resolve(store.read(icon, pack), owner);
}

/** Cells of the packs of real applications: `pack/icon`, in the manner those applications use. */
function real(names: string[]): Cell[] {
  return names.map((name) => {
    const [pack, icon] = name.split('/') as [string, string];
    return { pack, icon };
  });
}

/** The cells side by side, every icon playing in a loop of the same length so that the picture never drifts apart. */
function figure(cells: Cell[], columns: number): string {
  const starts = cells.map((_, index) => 500 + index * STAGGER);
  const length = Math.max(...cells.map((cell, index) => demo(drawn(cell), { ...cell.show, start: starts[index] }).clips[0]?.duration ?? 0));
  const rows = Math.ceil(cells.length / columns);
  const width = columns * WIDE + 2 * EDGE;
  const height = rows * TALL + 2 * EDGE;
  const tiles = cells.map((cell, index) => {
    const x = EDGE + (index % columns) * WIDE;
    const y = EDGE + Math.floor(index / columns) * TALL;
    const doc = demo(drawn(cell), { ...cell.show, start: starts[index], length });
    // Two cells may hold the same icon: the place in the picture keeps their keyframes apart.
    const icon = exportCss(doc, { scope: `f${index}` }).replace(/ width="[^"]*" height="[^"]*"/, ` x="${x + (WIDE - SIDE) / 2}" y="${y + 12}" width="${SIDE}" height="${SIDE}"`);
    const caption = `<text x="${x + WIDE / 2}" y="${y + SIDE + 36}" text-anchor="middle">${cell.caption ?? cell.icon}</text>`;
    return icon + caption;
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" color="${INK}">`,
    `<rect width="${width}" height="${height}" rx="16" fill="${PAPER}"/>`,
    `<g font-family="system-ui,'Segoe UI',sans-serif" font-size="13" fill="${QUIET}" stroke="none">${tiles.join('')}</g>`,
    '</svg>',
  ].join('');
}

function names(pack: string): string[] {
  return store.all(pack).map((icon) => icon.name);
}

const FIGURES: Record<string, { cells: Cell[]; columns: number }> = {
  // Every example icon, pressed, in the expressive manner.
  packs: {
    columns: 8,
    cells: ['courrier', 'meteo'].flatMap((pack) => names(pack).map((icon) => ({ pack, icon, show: { manner: 'expressive' as const } }))),
  },
  // The two reactions of one icon.
  reactions: {
    columns: 2,
    cells: [
      { pack: 'courrier', icon: 'trash', caption: 'hover', show: { reaction: 'hover' } },
      { pack: 'courrier', icon: 'trash', caption: 'click' },
    ],
  },
  // An action comes back to rest; a switch stays, then goes back.
  types: {
    columns: 3,
    cells: [
      { pack: 'courrier', icon: 'inbox', caption: 'action' },
      { pack: 'courrier', icon: 'lock', caption: 'switch' },
      { pack: 'courrier', icon: 'heart', caption: 'switch' },
    ],
  },
  // The same press in the two manners.
  manners: {
    columns: 4,
    cells: [
      { pack: 'courrier', icon: 'send', caption: 'subtle' },
      { pack: 'courrier', icon: 'send', caption: 'expressive', show: { manner: 'expressive' } },
      { pack: 'meteo', icon: 'rain', caption: 'subtle' },
      { pack: 'meteo', icon: 'rain', caption: 'expressive', show: { manner: 'expressive' } },
    ],
  },
  // The "send to timeline" button of NetsuRush, then each of its modes: the press shows what the mode does.
  variants: {
    columns: 4,
    cells: ['', 'insert', 'overwrite', 'replace', 'ripple-overwrite', 'above', 'end', 'fit'].map((mode) => ({
      pack: 'netsurush',
      icon: mode === '' ? 'cut-send-timeline' : `cut-send-timeline-${mode}`,
      caption: mode === '' ? 'default' : mode,
      show: { manner: 'expressive' as const },
    })),
  },
  // Icons of four real applications, each pack with its own style.
  apps: {
    columns: 4,
    cells: real([
      'netsurush/chat-send',
      'netsurush/audio-wave',
      'netsuboard/camera-move',
      'netsuboard/add-image',
      'fulguria/refresh',
      'fulguria/upload',
      'amverge/folder-open',
      'amverge/paper-plane',
    ]),
  },
};

/** Pixels fainter than this are not counted in the edge of the logo. */
const FAINT = 8;

/**
 * The icon of the project for the README: its background taken away, so that the page shows through, and its view
 * box cut to its visible pixels, glow included, so that it fills the frame it is given.
 */
function readmeLogo(): string {
  const source = fs.readFileSync(path.join(here, '../../mascot/netsuicon-app-icon.svg'), 'utf8');
  const clear = source.replace(/<rect id="background"[^>]*\/>/, '');
  const picture = new Resvg(clear, { fitTo: { mode: 'width', value: 1024 } }).render();
  const [width, height, pixels] = [picture.width, picture.height, picture.pixels];
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (pixels[(y * width + x) * 4 + 3]! < FAINT) continue;
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
  }
  const box = `${left} ${top} ${right - left} ${bottom - top}`;
  return clear.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${box}" width="${right - left}" height="${bottom - top}"`);
}

/** The review sheet of the courrier pack, as the `review` tool draws it: a still picture, with text. */
function reviewPicture(): Buffer {
  const sheet = review(names('courrier').map((icon) => drawn({ pack: 'courrier', icon })));
  return Buffer.from(new Resvg(sheet.svg, { fitTo: { mode: 'width', value: sheet.width }, font: { loadSystemFonts: true } }).render().asPng());
}

const TILE = 160;
const GAP = 16;

/** The icon of this project as iOS, macOS and Android cut it, on a dark screen, then at 64, 32 and 16 px. */
function appIconsPicture(): Buffer {
  const source = fs.readFileSync(path.join(here, '../../mascot/netsuicon-app-icon.svg'), 'utf8');
  // Drawn once as a picture: its blurs would cost minutes if each tile drew them again.
  const png = new Resvg(source, { fitTo: { mode: 'width', value: 512 } }).render().asPng();
  const inner = `<image href="data:image/png;base64,${Buffer.from(png).toString('base64')}" width="1024" height="1024"/>`;
  const doc = { name: 'netsuicon', size: 1024 } as IconDoc;
  const cut = (platform: Platform, x: number, y: number, side: number): string =>
    onPlatform(doc, platform, inner).replace('<svg ', `<svg x="${x}" y="${y}" `).replace(/ width="1024" height="1024"/, ` width="${side}" height="${side}"`);
  const at = (column: number): number => GAP + column * (TILE + GAP);
  const tiles = [
    ...(['ios', 'macos', 'android'] as const).map((platform, column) => cut(platform, at(column), GAP, TILE)),
    `<rect x="${at(3) - GAP / 2}" y="0" width="${2 * (TILE + GAP) + GAP / 2}" height="${TILE + 2 * GAP}" rx="16" fill="${PAPER}"/>`,
    cut('ios', at(3), GAP, TILE),
    cut('ios', at(4), GAP + (TILE - 64) / 2, 64),
    cut('ios', at(4) + 76, GAP + (TILE - 32) / 2, 32),
    cut('ios', at(4) + 120, GAP + (TILE - 16) / 2, 16),
  ];
  const width = 5 * (TILE + GAP) + GAP;
  const height = TILE + 2 * GAP;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${tiles.join('')}</svg>`;
  return Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: width * 2 } }).render().asPng());
}

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'app-icons.png'), appIconsPicture());
fs.writeFileSync(path.join(out, 'review.png'), reviewPicture());
fs.writeFileSync(path.join(out, 'logo.svg'), readmeLogo());
for (const [name, { cells, columns }] of Object.entries(FIGURES)) {
  const file = path.join(out, `${name}.svg`);
  fs.writeFileSync(file, figure(cells, columns));
  console.log(`${path.relative(process.cwd(), file)}: ${cells.length} icons, ${Math.round(fs.statSync(file).size / 1024)} KB`);
}
