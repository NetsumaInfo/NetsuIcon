# AGENTS.md — NetsuIcon (provisional name)

Instructions for any coding agent working on this repo. `CLAUDE.md` points here: **this file is the single source**.

An app to make animated icons with an AI agent: small interface icons (hover, click) and application icons. The agent edits the icon through MCP with small targeted operations; the user watches it change live.

## Status (2026-12-10, first slice, packs, reactions, switches, two manners, interface redone, application icons, drawing)

- `core/`: the icon document, the operations, sampling, and three outputs (still SVG, animated SVG with CSS keyframes, React component on `motion/react`). Packs: shared style, palette and motion, `resolve` (what an icon inherits), `lint` (where it departs), `sheet` (all icons in one picture), `exportPage` (a pack alive on one HTML page). An icon reacts to the pointer (a `hover` clip) and to a press: an action has a `click` clip and comes back to rest, a switch has an `on` clip, stays in its other state and goes back at the next press (`core/src/clips.ts`). A clip may belong to one of two manners, `subtle` or `expressive`; an icon can carry both and an export writes one. A pack limits hover and press separately, in each manner. An icon may be one mode of another (`variant`: same button, another insertion or export mode, `core/src/variants.ts`); the stage shows the modes of a button side by side. Unit tested.
- `server/`: local HTTP server. `/mcp-code` is code mode: the same tools, called by the agent's scripts (`server/src/codeMode.ts`). `/mcp` is the MCP endpoint (stateless streamable HTTP) for the agent of an IDE; `/api/icons` and `/api/events` feed the app. Icons are files in `icons/`; a pack is a sub-folder with a `pack.json`.
- `app/`: web front (Vite, React, Tailwind v4). Read only. Three columns: the list (packs, icons, a filter by name; a dot on the icons the agent just changed), the middle (the sheet of a pack, or the stage of one icon: live, one clip replayed, a scrubber, two backgrounds, real sizes), the panel (for an icon, tabs: animations, shapes, code; for a pack: rules, harmony). The choice is in the address (`#/courrier/send`). One manner for the whole window. An icon answers the pointer and plays its click clip whole.
- The method for animating an icon after how the thing it draws works is a skill, `netsu-icon-motion`, in `skills/`. `server/src/guide.ts` holds the format; the skill holds the method. The NetsuSkills repository publishes a copy.
- `docs/images/`: the pictures of the README. The animated ones are written by `server/scripts/readme.ts` from the icons (`demo` in core makes an icon play by itself in a loop), and `logo.svg` from `mascot/netsuicon-app-icon.svg`, without its background and cut to its visible pixels; the two screenshots are taken by hand.
- The app speaks English and French and starts in English. Its language is one setting kept by the server (`icons/settings.json`, git-ignored): the switch in the header and the `set_language` tool both write it, and the app follows at once.
- Application icons (mode `app`) are drawn full bleed; each platform cuts its own shape (`core/src/appIcon.ts`). `proof` puts one to the test in one picture (platforms, no colour, blur, 64/32/16 px, the library logos it looks like), `edit_icon` adds the app checks, `export_app` writes the files of iOS, macOS (`.icns`), Windows (`.ico`), Android and the web. The method is a second skill, `netsu-app-icon`.
- The logo library of kaankiziltug/logo-design-skill (1,432 logos, each the trademark of its owner) is downloaded into `library/` by a script and never committed. `search_library` searches it; `proof` compares a mark with every logo by its print (`core/src/print.ts`).
- Drawing interface icons: `import_svg` brings an SVG in (`core/src/importSvg.ts`, `xml.ts`), `edit_icon` adds the drawing checks of a micro icon and `look_pack` the icons out of scale (`core/src/drawing.ts`), `review` draws a family on light and dark at 16, 20 and 24 px (`core/src/review.ts`); the app's pack has a **Sizes** view. The method is a third skill, `netsu-icon-draw`. Its ideas come from Jaksenc/icon-design (MIT); nothing was copied.
- The repository is a Claude Code plugin (`.claude-plugin/`): the three skills and the server of `.mcp.json`.
- Not yet: editing by hand in the app, chat inside the app, Tauri shell, Lottie, reference images, path morphing. See `docs/STATUS.md`.

## Read first

`docs/STATUS.md`: decisions, what is verified and what is not, what comes next. A decision is not reopened without saying so.

## Structure

```
core/src/      # pure TypeScript, no DOM, no Node: types, ops, validate, sample, clips, demo, svg, length, exportCss, exportReact, exportCompose, exportPage, pack, lint, sheet;
               # application icons: parts (shapes as seen), appIcon (platforms, layers, app checks), proof, print, iconFiles (.ico, .icns)
               # drawing: drawing (checks of a micro icon and of a family), importSvg and xml (an SVG in), review (the sheet at use sizes)
server/src/    # store.ts and library.ts (only code that touches the disk), tools.ts, packTools.ts, appTools.ts and drawTools.ts (MCP tools), librarySearch.ts, appExport.ts,
               # pictures.ts (resvg), reply.ts (what a tool answers), guide.ts (what the agent is told), main.ts (HTTP)
server/scripts/  # appIcons.mjs (the SVG icons of NetsuRush and NetsuBoard), seed.ts (two example icons), mcp.ts (one tool call from a shell), agent.ts (their client), readme.ts (the pictures of the README), library.ts (downloads the logo library)
app/src/       # components/ (Header, IconList, Stage, PackSheet, IconPanel, PackPanel, and the small ones they share), lib/ (useIcons, events, picked, reactions), locales/ (fr is the source, en)
icons/         # <name>.nicon.json, one per icon; <pack>/pack.json and the icons of that pack. meteo and courrier are the examples; netsuicon-app, netsurush-app and netsuboard-app are the icons of the Netsu apps, imported from `mascot/`
skills/        # netsu-icon-draw (drawing), netsu-icon-motion (animating), netsu-app-icon (designing an application icon). Written for an agent that has only its folder and the guide
.claude-plugin/  # the plugin: these skills and the server of .mcp.json
library/       # git-ignored: the logo library, downloaded by `pnpm --filter @netsuicon/server library`
mascot/        # the mascot of the Netsu icons, the icon of this app (hand-written SVG), and the icons of NetsuRush and NetsuBoard (written by appIcons.mjs)
docs/          # STATUS.md, images/
.github/       # issue and pull request templates, CI (types, locales, tests)
```

`server/code/`, `server/src/codeMode.ts` and its test are copied from the NetsuGate repository (its `sync.js`): change them there, never here. They follow its limits of length. They are under this repository's license here.

## Commands

```bash
pnpm install
pnpm dev        # server on 127.0.0.1:6210 and app on http://localhost:1440
pnpm check      # types everywhere + same locale keys
pnpm test       # vitest: core, the MCP tools and the app's logic
pnpm --filter @netsuicon/server seed        # example icons, needs the server running
pnpm --filter @netsuicon/server mcp look_pack '{"pack":"meteo"}' out.png   # any tool, from a shell
pnpm --filter @netsuicon/server readme      # the animated pictures of the README, after an icon changed
pnpm --filter @netsuicon/server bundle netsurush ../NetsuRush/src/components/ui/netsu-icons.generated.ts   # a pack as one TS module for an app
pnpm --filter @netsuicon/server compose netsurush-mobile ../NetsuRush\ Mobile/composeApp/src/commonMain/kotlin/com/netsuma/netsurush/ui/theme/Icons.kt   # a still pack as Kotlin ImageVectors for Compose
node server/scripts/appIcons.mjs             # the SVG icons of NetsuRush and NetsuBoard, into mascot/
pnpm --filter @netsuicon/server library     # downloads the logo library (needs git) and takes the print of each logo
```

Ports: app **1440**, server **6210** (1420 and 1430 belong to other Netsu apps).

## Rules

- Everything written in the repository is in **English**, in simple sentences: code, comments, error messages, commits, `README.md`, `docs/`, the contribution files. Only the conversation with the maintainer may be in French.
- **Say what is measured or verified and what is not.**
- A logo or an icon shown in a README or a page has a **transparent background** and fills its frame: its view box is cut to its visible pixels, glow included. Never a square of background colour around it.
- Licenses: MIT, Apache, BSD, MPL only.
- File ≤ 300 lines (ceiling 400), function ≤ 40, React component ≤ 200. No dead code.
- UI and UI text follow [`DESIGN.md`](DESIGN.md). Read it before writing a screen, a component or any string a user sees.
- No hard-coded visible text: `app/src/locales/fr/` (the source for wording), then every other language, same change.
- Every change of an icon goes through `applyOps` (`core/src/ops.ts`): all or nothing, validated. A document that is saved can always be rendered and exported.
- An icon of a pack is drawn through `resolve(doc, pack)`, never straight from its file: the file holds `$names` and no style. `Store.write` and `Store.writePack` refuse what could not be drawn.
- What a pack asks beyond the format is advice (`lint`), never an error: an agent may depart from it on purpose.
- A press needs a page: an action plays whole through `data-play` on the `<svg>`, a switch holds its state through `data-state`; CSS `:active` alone stops with the button. The steps are written twice, on purpose: `REACT_SCRIPT` in `core/src/exportPage.ts` for a page outside the app, `app/src/lib/reactions.ts` for the app. Change both together.
- An MCP tool is a thin adapter over `core`. When the format or an op changes, update `server/src/guide.ts` in the same change: it is all the agent knows. Every agent that connects pays for each of its lines: add one only if it changes what an agent does, and do not repeat it in the skill.
- What a tool answers is paid for at every call. An answer says what the agent needs next and no more: the outline names the nodes a clip moves, not each property; `list_icons` takes a `pack`, `get_icon` can leave the tracks out.
- The skills in `skills/` change with the guide: a rule lives in one of the two, never both. After a change, copy the folder to NetsuSkills, where its tests are recorded.
- The logo library is never committed, quoted or traced: its logos are trademarks of their owners, kept for study and for the likeness check. Its catalog is MIT; the notice is downloaded with it.
- The app shows the ids the agent uses (icon, pack, clip, node), in a monospace face, so that the user can name to the agent what they see.
- `core` stays free of DOM and Node APIs: it runs in the browser, in the server and in tests.
- The server listens on 127.0.0.1 only and refuses a foreign `Host` or `Origin`. Never loosen this.
- Pure logic gets a unit test next to it.

## Git

- Commit and push only when the user asks. Short conventional messages in English.
- Never a `Co-Authored-By` trailer. Never change `user.name` / `user.email`, never use `--author`.
