# Host sets

Detail for step 4 of `SKILL.md`, when the icons to match are filled, or not drawn on a grid of
24 with a stroke of 2.

## What a stroke weighs on screen

A stroke is seen at `stroke × size shown / view box`. Compare sets at the size they are shown,
never by their numbers: a stroke of 1.5 on a grid of 16 is heavier than 2 on a grid of 24.

| Set (licence) | View box | Stroke | At 16 px | At 24 px |
|---|---|---|---|---|
| Lucide (ISC), Feather (MIT), Tabler (MIT) | 24 | 2 | 1.33 px | 2 px |
| Heroicons outline (MIT) | 24 | 1.5 | 1 px | 1.5 px |
| Phosphor regular (MIT) | 256 | 16 | 1 px | 1.5 px |

Check the file itself before trusting this table: a wrapper may set its own `strokeWidth`, and
a set may ship several weights. The drawing check of NetsuIcon accepts a stroke from 0.95 px to
2.1 px at 16 px (1 to 2, with 5% on both ends): Heroicons and Phosphor sit on its lower edge.

## Carrying a set into a pack

1. `create_pack` with the set's grid as `size` and its stroke, caps and joins as `style`. A set
   on 24 with stroke 2: the defaults of the micro mode already are that.
2. `import_svg` the neighbours into the pack. A file on another grid is scaled to the pack's:
   its stroke scales with it, so the weight on screen stays the set's.
3. Draw the new icons in that pack. `look_pack` and `review` then compare them with the set.

## Filled sets

A set drawn in fills (Material Symbols filled, Heroicons solid): no stroke to match. Match the
area of ink instead: in `review`, the blurred row of the new icon is as dark as its neighbours.
Holes are cut with `fillRule: "evenodd"`, the way the set cuts them.
