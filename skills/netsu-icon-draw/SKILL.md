---
name: netsu-icon-draw
description: Use when the user asks to draw, redraw, fix or review an interface icon or a family of them in NetsuIcon (the netsuicon MCP server) — a new toolbar or menu icon, icons that match the app's own SVGs or an open icon set, bringing an existing SVG in, an icon that looks off centre, too heavy, too small or blurred at 16 px or on a dark screen, a pack that does not read as one family, or choosing what an icon should show. Do NOT use for animating an icon (netsu-icon-motion), application icons and logos (netsu-app-icon), or icons outside NetsuIcon.
argument-hint: "<icon, pack or concept> [match <icon set>]"
---

# NetsuIconDraw

Draw interface icons that read at 16 px beside text, on light and dark, and look like one
family with the icons already there.

## Requirements

- The `netsuicon` MCP server. Call `list_icons` first; if it fails, stop and say so (NetsuIcon
  starts with `pnpm dev` in its folder). With a shell and no MCP connection, the same tools:
  `pnpm -s --filter @netsuicon/server mcp <tool> '<json args>' [image.png]`, from that folder.
  Alone, `mcp` lists the tools and their arguments; long arguments in a file, `'@args.json'`.
- Its `guide` holds the format, the ops and what the drawing checks mean. Read it once. This
  page does not repeat it.

## Procedure

**Order of precedence.** The icons the app already draws (an icon package or SVG files) beat
the NetsuIcon pack's rules, and the pack's rules beat the defaults of step 4. Every later step
points back here.

1. **Find the host**: the icons the new ones must match. Look, in this order: an icon package in
   `package.json` (`lucide-react`, `@heroicons/react`, `@tabler/icons-react`…), an `icons/` or
   `assets/` folder of SVG, then a NetsuIcon pack (`list_icons`), which is the host only when the
   app draws no icons of its own. Measure one real SVG file of the set, not its documentation:
   its `viewBox`, `stroke-width`, `stroke-linecap`; a component that sets them in a wrapper: the
   wrapper's values. Write one line: the set, its view box, its stroke, its caps, filled or
   stroked. No host: say so, and the defaults of step 4 apply. Two icon sets in the app that
   disagree: ask the user which one the new icons follow.

2. **Reuse before you draw.** The concept already exists in the host set: `import_svg` its SVG
   text and stop drawing; animate it with `netsu-icon-motion` if asked. A package ships its SVG
   files in `node_modules`; with components only, ask the user for the SVG, and with none to
   give, draw it on the host's grid. Keep the set's licence file with the app. Draw only a
   concept the set lacks.

3. **Choose what it shows** (a new concept only). Four lines:

   ```
   Concept:   share a file outside the team
   Confused:  share inside the team (already an arrow out of a box)
   Shows:     the box and arrow, plus a globe: the arrow goes outside   ← kept
   Rejected:  a paper plane (reads "send a message"); a chain link (reads "copy link")
   ```

   Two or three candidates, each one silhouette. Keep the one a user would name right at 16 px
   without its label, beside its nearest confused neighbour; you choose, and when two are close
   you show both lines to the user before drawing. None does: say a text label alone is
   clearer, with the reason in one line, and draw nothing.

4. **Draw it** on the host's grid: `create_icon` when it does not exist, then one `edit_icon`
   for every shape. With no host, these defaults:

   | Rule | Value, in a view box of 24 |
   |---|---|
   | Live area | 1 to 23, strokes included: 1 unit of padding |
   | Stroke | 2 (1.33 px at 16 px); outlines on whole or half units |
   | Size by shape, outer edge of the stroke | a circle 20 across, a square 18, a tall thing 20 high and 14 to 16 wide |
   | Angles | 0, 45 and 90 degrees; a diagonal at 45, or at the host's own angle |
   | Gaps | at least one stroke wide between the edges of two strokes |
   | Holes in a filled shape | `fillRule: "evenodd"`, never a white shape on top |
   | Paint | `currentColor`, or the pack's `$names` |

   Read `references/host-sets.md` when the host is filled, or its grid or stroke is not 24
   and 2.
   When the icon will be animated, draw the part that moves as its own node.

5. **Read the drawing checks** `edit_icon` answers. Fix each one, unless the host's own icons
   do the same (import one and look): then keep it and say so in the report.

6. **Review the family.** `review` the new icons with three to six neighbours from step 1 (the
   ones they could be confused with first, then others of the same kind; all of them when the
   host has fewer), all in one pack or all outside the packs: `review` cannot mix the two, so
   `import_svg` the neighbours beside the new icons. Default sizes, unless the host shows its
   icons at another size (`sizes`). `review` answers with a picture: look at it, and check on
   both surfaces:
   1. The blurred row is an even grey: no icon darker or lighter than the others.
   2. Same size in the row: none looks larger or smaller than its neighbours.
   3. At 16 px, beside its name, every part is still there and no gap closes.
   4. Nothing touches the edge; nothing sits visibly off centre.
   5. On dark, no white patch and no part that disappears.

   Fix in one `edit_icon`, then `review` again the same icons: before and after at the same
   sizes. Two rounds of fix and review at most; then report what is left. An icon `review` names out of scale is advice: keep a sign drawn smaller on purpose
   (a chevron, a cross) and say so; resize an object.

7. **Report**, five lines per icon at most; for more than three icons, five lines for the whole
   family. The `Not verified` line comes on top. Say the host and the rule it set, what it shows
   and what it was told apart from, the checks that failed and what you did, what `review` showed. On
   its own line: `Not verified: in the app's real screen`, unless you looked at it there. The
   new icons are still; when the host's icons move, say so and offer `netsu-icon-motion`.

## Budget

An icon costs one `create_icon`, one `edit_icon` and one `review` with its neighbours; each fix
adds one `edit_icon` and one `review`. A family of eight: one `review` of all of them at the end,
not one per icon; `review` holds 24 icons at most.

## Anti-patterns

| ❌ Default behaviour | ✅ What we want |
|---|---|
| A new drawing of an icon the app's set already has | `import_svg` of the set's own file |
| Drawn in a 24 box with stroke 2 because that is usual | The host's grid and stroke, measured first |
| The first metaphor that comes to mind | Two or three silhouettes, against the confused neighbour |
| A white dot or bar to cut a hole | `fillRule: "evenodd"`, or a gap |
| A circle and a square drawn the same size | The circle larger: they then look the same size |
| One icon judged alone, at 96 px, on white | `review`: the family, light and dark, at 16 px beside text |
| "Matches the set" from the code | The blurred row and the sizes seen in `review` |
| The whole icon in one path | The moving part as its own node |

## Checklist

- [ ] The host set and its grid named, or its absence said
- [ ] Every concept asked for that the host has was imported, not redrawn
- [ ] No drawing check left unexplained
- [ ] One `review` of the new icons beside their neighbours, after the last edit
- [ ] `Not verified` written for what was not seen in the real app

## References

- `references/host-sets.md` — step 4, when the host is filled, or not on a grid of 24 with a
  stroke of 2: the grids and strokes of common sets, filled sets, and how to carry one into a
  pack.
