# Status — NetsuIcon

Decisions, what is verified, what remains. A decision is not reopened without saying so.

## 1. Idea

Make animated icons with an agent. Two references, both under the MIT license:

- `KobayashiRui/vibe-svg-editor`: an SVG editor for agents. The agent sends small changes through MCP instead of rewriting the file. No animation.
- `Avijit07x/animateicons`: 1,170 React icons animated with `motion/react`, on hover or click. A library, not an editor.

NetsuIcon brings the two together: an editor for agents, with animation. No file from these repositories is copied.

## 2. Decisions (2026-10-07)

| Topic | Decision |
|---|---|
| Folder | Its own repository. The name is provisional. |
| Modes | Two modes in the same application: `micro` (interface, view box 24, stroke) and `app` (application, view box 1024, fills and gradients). |
| Agent | One MCP server, two doors: the code editor's agent (done), a chat in the application (to do). |
| Wanted exports | Animated SVG in CSS, `motion` React component, Lottie, sets of application icons. |
| Document | One `<name>.nicon.json` file per icon: a tree of shapes and animations ("clips"), each with a trigger: hover, click, loop, arrival. |
| Changes | Always through a list of operations (`applyOps`). All pass or none passes. A saved document is always valid. |
| Pivot | `rotate` and `scale` turn around `origin`, in view box units. Default: the center of the view box. No bounding box calculation. |
| Move | `translate` is a single `[x, y]` value, to match the CSS property of the same name. |
| Rendering | SVG in the DOM. No WebGPU: an icon is a vector, and the preview is exactly the exported file. |
| First slice | Server in Node and web application. The Tauri shell comes after. |

### Packs (2026-10-07, same day)

The decision "one file per icon" holds. The open question "where do a project's icons live" gets a first answer: one **pack** per application.

| Topic | Decision |
|---|---|
| Pack | A sub-folder `icons/<pack>/` with a `pack.json` and the icons of the pack. Icons at the root stay "outside a pack". |
| Content | A frame (mode, view box), an inherited **style**, a **palette** of named colors, a **motion**: character in one sentence, hover and click durations, default easing, maximum amplitudes. |
| Inheritance | The icon copies nothing. It is dressed at drawing time (`resolve`): the pack's style under its own, `$name` replaced by the color, the pack's easing on the keys that have none. Changing the pack changes all its icons. |
| Two levels | What would prevent drawing is an **error**: a `$name` missing from the palette, and nothing is saved. What breaks harmony is **advice** (`lint`): a color outside the palette, a different stroke, a duration or amplitude out of limits. The agent may depart from it on purpose. |
| Motion limits | They apply to hover and click. Loops and arrivals are free: a loader turns a full turn. |
| Frozen frame | A pack's mode and view box do not change afterwards: the icons are drawn inside them. |
| Export | The pack's colors and style are written into the exported code. The code does not depend on the pack. |
| Animation method | It is not in the server. It is a skill, `netsu-icon-motion`, in the NetsuSkills repository: name the drawn object, its verb, its pivot, then write that motion. The server's guide gives the format; the skill gives the method. |

### Two reactions (2026-10-07, same day)

| Topic | Decision |
|---|---|
| Two reactions | An interface icon reacts twice, with two clips: `hover`, the intent (the lid lifts a little), and `click`, the whole action (the lid opens, a paper falls in, it closes again). |
| Link between the two | The click starts like the hover: same part, same pivot, same direction. It is not the hover made bigger: it holds, swings, leaves, or brings a prop. |
| Prop | A node visible only during the click, set with `opacity: 0`. Only one per icon. At rest the icon does not change. |
| Limits | The pack has two sets of limits, `motion.hover` and `motion.click`. This replaces the single limits decided above on the same day. A click is allowed more duration, distance and angle. |
| Missing reaction | In a pack, an icon that has one of the two reactions without the other is flagged (advice). A fixed icon is not flagged. |
| Whole click | In CSS, `:active` stops when the button comes up. The exported SVG carries the id of its click clip (`data-click`); the page plays it whole by setting `data-play`. The React component does it by itself. |
| No state | Replaced the same day by "Icon types", below. |
| No GIF | Tried, then removed on request: to show a pack, a live HTML page (`export_pack`), not an animated image. |

### Icon types, states and motion (2026-10-07, after seeing the result)

The result was looked at in the artifact. Three complaints: the small ball that falls into the trash can is not an object you recognize; the wind does not move like wind; a padlock or a heart must stay open or full, and close again at the next click.

| Topic | Decision |
|---|---|
| Type | What a press does gives the icon's type. **Action**: it is done and it is over (`hover` + `click`). **Switch**: a state that stays, undone by the next press (`hover` + `on`). **State**: nothing is pressed, something lasts (`loop`). |
| Switch | Two new triggers, `on` and `off`. The `on` clip goes from rest to the other state and **ends there**: its last values are the on state. Without an `off` clip, the way back is the `on` clip played in reverse, easings flipped. |
| One or the other | An icon has a `click` clip or an `on` clip, never both. This is an error, not advice. |
| In a page | The page sets `data-state="on"`, then `"off"` on the SVG. The React component keeps the state itself. |
| Less motion | With `prefers-reduced-motion`, animations last 1 ms instead of being cut: a switch still arrives in its state. |
| Running stroke | New property `trim`, `[start, end]`: the drawn piece of the stroke. A line can run along its path, entering and leaving. A shape takes `draw` or `trim` in a clip, not both. |
| Phases | A press is built in phases: anticipation, action, overshoot, rest. Written in the server's guide and in the skill. |
| Prop | An object you can name at a glance, drawn like the icon: a sheet of paper, an envelope, a coin. Never a dot or a ball. |
| Guide | `server/src/guide.ts` is the agent's system prompt. It now carries the types, hover and press, the phases and the props. The skill carries the method and the table of verbs. |

### Two manners and lightening (2026-10-07, after seeing the version with types)

Request: keep the subtle manner, and add one that really moves, pushed further. And lighten the skill to spend fewer tokens.

| Topic | Decision |
|---|---|
| Manner | A clip may state its manner: `subtle` or `expressive`. An icon carries both; a clip without a manner plays in both. The type (action, switch) holds in each manner. |
| Choice | The pack says which one the application uses (`motion.manner`, `subtle` by default). Exports write one manner at a time. The application and the page have a selector. |
| Limits | `motion.hover` and `motion.click` hold the subtle manner; `motion.expressive` holds the other, wider (a prop may cross the whole view box). |
| Expressive | The same idea played as a small scene in three beats: the run-up, the action, what it leaves behind. What leaves really goes out of the view box and comes back by the other side. Up to three real props (trail, splash, puff). More of the verb, never decoration. |
| Jump | New easing `hold`: the value stays, then jumps to the next key. For what leaves by one side and comes back by the other without crossing the image. |
| Props | A node invisible at rest is a prop: its thinner stroke is no longer flagged by the harmony check. |
| Guide | The guide is paid for by every agent that connects: a line that does not change what the agent does is removed. The skill no longer repeats the guide. |
| One look | `look` with `clip: "*"` shows all the clips of an icon in one image. The skill sets a budget: one `get_icon`, one `edit_icon`, one `look` per icon. |

### How the object works, shorter answers, interface (2026-10-07, evening)

Request: that the agent understand how the drawn object works and animate it from that; optimize the guide and the skill further; tidy the interface, for a person as for an agent; write the README with its images.

| Topic | Decision |
|---|---|
| How it works | Before any change, the agent writes eight lines: the object, its parts, how the moving part is held, what pushes it, what it is made of, what it means, the hover, the click. Three tables derive the motion from them: held (hinge: it turns; rail: it slides; nothing: it flies in a curve), driver (hand, gravity, spring, motor, wind, living, light, slow change, nothing), material (heavy, light, soft, weightless). |
| What wins | The eight lines come before the verb line. The verb gives the sizes and the shape; the driver and the material say what is kept of the pull-back, the overshoot and the bounce. A gear does not overshoot its stop, a liquid does not overshoot its level, a lightning bolt has no run-up. |
| Cause first | What frees the part moves before it: the key turns, then the shackle jumps; the cloud tightens, then the rain falls. |
| Guide | The same rule, in six lines. Three format facts added: the order of transformations (the pivot travels with the part), a path with several strokes plays them all at the same time, `remove_node` takes its tracks with it. |
| Tool answers | What a tool answers is paid for at every call. An icon's summary names the parts a clip moves, plus each property, and states its type. `list_icons` takes a `pack`. `get_icon` takes `clips`: `"ids"` (without the tracks), or a manner. |
| One instant | `look` on a single instant of a clip now draws the edge of the view box, like a strip of frames. |
| Terminal | `mcp` without a tool lists the tools and their arguments. |
| Type | `typeOf` in `core`: action, switch, state, arrival, still. Shown in the application and in the summary given to the agent. |
| Interface | Three columns kept. The address carries the selection (`#/courrier/send`). Header: breadcrumb, "Connect an agent", server status. List: filter by name. Middle: the name, the type, the manner and the background at the top; the icon; at the bottom "Live", the clips of the displayed manner, the scrubber. Panel: tabs (animations, shapes, code; rules, harmony). One manner for the whole window: the copied code is that of the displayed manner. |
| Same words | The application shows the identifiers the agent uses (icon, pack, clip, part). A button copies the reference of the open icon, to paste to the agent. |
| Skill in the repository | The skill now lives here, in `skills/netsu-icon-motion`. NetsuSkills publishes a copy and keeps the log of its trials. This answers the open question "where does the skill live". |
| README images | Animated SVGs written by `server/scripts/readme.ts` from the icons. `demo` in `core` plays a reaction in a loop, alone, for an `<img>` tag: an action plays and rests, a switch turns on, holds, goes back. |
| Logo | The project's icon is a NetsuIcon icon in app mode (`icons/netsuicon.nicon.json`): an icon frame and a play triangle. |

### One language setting, English docs, contribution files (2026-10-07, night)

Asked: the app in English by default, easy to change, and set by the agent; every document in English; the same contribution files as the other Netsu repositories; a GitHub repository.

| Subject | Decision |
|---|---|
| Language of the app | English and French. It starts in English. One setting, kept by the server in `icons/settings.json` (git-ignored). A switch in the header and the `set_language` tool both write it; the app follows at once through the event stream. Before this it followed the language of the browser. |
| Who sets it | The agent, once, with the language the user writes to it in. `list_icons` starts with the language the app shows. The user can change it in the header at any time. |
| One write from the app | `POST /api/language` is the only thing the app writes. It goes through the same local-only check as everything else. |
| Language of the repository | Everything written in the repository is in English: README, this file (it was `SUIVI.md`, in French), the contribution files. Only the conversation with the maintainer is in French. |
| Contribution files | `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/` (funding, issue templates, pull request template, CI: types, locales, tests), `.gitattributes`. Modelled on NetsuRush. |

### Application icons (2026-10-15)

Asked: use `kaankiziltug/logo-design-skill` (MIT) to improve how application icons are made, and keep its logo library to make icons unique. Taken from it: the method (brief, clichés of the category, many one-line concepts, three built, the user chooses before polishing), the construction rules, the tests (sizes, one colour, blur, platforms, the shelf of neighbours) and the library. Left: its Python scripts (the server already draws with resvg), mockups and presentation boards, wordmarks and lockups (an application icon is a symbol alone).

| Topic | Decision |
|---|---|
| Full bleed | An application icon covers its whole view box; its first node is the background, a rect with no `rx`. Each platform cuts its own shape: iOS a squircle (superellipse of exponent 5), macOS the same at 824 of 1024, Android a circle of the middle 72 of 108 units. This replaces the plate with a margin of the first two icons, which were redrawn. |
| Safe zone | A circle of radius 33/108 of the view box (313 of 1024): the part Android keeps whole, the strictest platform. |
| Background and mark | Told apart by geometry: a shape whose box covers the view box is background, the rest is the mark. Android's layers and the likeness check use that split. |
| App checks | Advice, like a pack's: no background, a part past the safe circle, a stroke or a part under a 48th of the icon, more than three colours, a mark under 36% of the icon, a mark off centre (up to 4% high is the optical centre). Measured on the shapes at rest, transforms and groups included, animations not. `edit_icon` adds them to its answer for an icon in mode `app`. |
| `fillRule` | New style field, `nonzero` or `evenodd`: holes in one path, the way to cut a shape out of another. |
| `proof` | One picture: the three platforms, a dark screen, no colour, blur, two tones, 64/32/16 px at their true size, 32 and 16 px with enlarged pixels, and the three library logos closest in shape. |
| Library | The 1,432 logos of logo-design-skill, each the trademark of its owner. Not committed: `pnpm --filter @netsuicon/server library` fetches a pinned commit with git into `library/` (git-ignored) with the licence and the trademark notice. `search_library` filters its catalog, sums up a category, shows logos, reads one logo's SVG. |
| Likeness | A print of 32 × 32 cells of the ink, cropped and centred; two prints compared by shared ink times shared outline, each way. Chosen among four measures on the library (below). 0.6 or more is called "that logo drawn again". |
| Exports | `export_app` writes, at rest: iOS 1024 PNG, macOS 1024 PNG and `.icns`, Windows `.ico` (16 to 256), Android adaptive layers (background, foreground, monochrome, 432 px) with their XML and two legacy PNGs, the web (favicon `.ico` and `.svg`, apple-touch, 192/512, maskable, manifest, `<head>` lines). In `icons/exports/<name>/`, git-ignored. The `.ico` and `.icns` are written in core, without a dependency. |
| In the app | An application icon is shown cut to a rounded square (CSS `clip-path`), as a launcher would. |
| Method | A second skill, `netsu-app-icon`. The guide holds the format (full bleed, safe circle, tools); the skill holds the method. |

### Icons of NetsuRush and NetsuBoard (2026-10-28)

- The mascot is placed whole, never redrawn. Two passes that rebuilt it in icon shapes lost its likeness. `server/scripts/appIcons.mjs` writes these icons as SVG in `mascot/`. Since 2026-12-11 they are also icons of the app (`netsuicon-app`, `netsurush-app`, `netsuboard-app`), brought in with `import_svg`: see below.
- Same head, same size, same place in both (scale 3.4). Each app owns a symbol and a colour behind it, running to the edges: a black and yellow film strip for NetsuRush, a pink and a coral polaroid tied by a yellow thread for NetsuBoard. Warm colours because they oppose the cyan hair.
- Transparent, no background square. Installed with `tauri icon` in `src-tauri/icons/` of each app.
- Judged in the real Windows taskbar, with the `netsu-taskbar-preview` skill (NetsuSkills), by the maintainer.
- Not verified: `proof` and Android's safe circle on these two (the symbols are cut by the frame on purpose); a rebuilt app. The website of NetsuRush and the Discord assets still have the old icon.

### Code mode (2026-11-29)

- A second MCP endpoint, `/mcp-code`, beside `/mcp`. The agent gets two tools, one to look up the tools and one to run scripts that call them. The code comes from NetsuGate and is under this repository's license here. It keeps `/mcp`'s rule: each request gets its own server and transport. The session id only finds what an agent's scripts keep. After a restart the same id still works, with nothing kept.
- The "Link an agent" panel gives the command for the tools, code mode or both.

### Drawing interface icons (2026-12-10)

Asked: take from `Jaksenc/icon-design` (MIT) what NetsuIcon lacks. That repository is one skill for drawing product icons, a Python checker and a gallery. Taken, as ideas rewritten for NetsuIcon: judge an icon at its use size beside text, on light and dark; a blurred row to compare weight; reuse the icon set the app already has before drawing; choose what an icon shows against what it could be confused with; holes cut out, never painted white; the weight of a stroke on screen, not in units. Left: its Python tools (the server already draws with resvg), its manifests, registries and font delivery, its evaluation harness (blind runs are recorded in NetsuSkills).

| Topic | Decision |
|---|---|
| Drawing checks | Advice on a micro icon at rest, like the app checks: ink past 1 unit of padding, off centre by more than 1.5 units, ink under 60% of the box, a stroke outside 1 to 2 px at 16 px, white paint (a hole that shows on dark), a fixed colour outside a pack. `edit_icon` adds them to its answer. |
| Family | An icon whose ink box is more than 25% larger or smaller than the middle of its pack is named by `look_pack`, `review` and the app. Measured on the 11 packs of the folder, 15% flagged one icon in ten, mostly chevrons and crosses drawn small on purpose. |
| `review` | A new tool: the family on light and dark, the same row blurred, each icon beside its name at 16, 20 and 24 px, at 2 device pixels per CSS pixel. It loads the system's fonts, the only picture that does: it holds text. 24 icons at most. |
| `import_svg` | A new tool: an SVG becomes an icon. Shapes, groups, paint, `style` declarations, polylines and polygons as paths, transforms of translate, rotate and an even scale (several: one group each). Fitted and centred in the view box of the pack; what the pack gives is left to it; a colour of the palette becomes its `$name`. Masks, gradients, text, skew: listed as left out. A document type is refused. The parser is a small one in core, no dependency. |
| App | A pack of interface icons has a **Sizes** view beside its sheet: the same three rows as `review`, at rest. **Harmony** lists the drawing checks with the departures. An icon with no label is hidden from screen readers. |
| Skill | A third skill, `netsu-icon-draw`. `netsu-icon-motion` sends drawing to it. |
| Plugin | The repository is a Claude Code plugin: `.claude-plugin/` with the three skills; the plugin's MCP server is the `.mcp.json` of the root. |

## 3. Done and verified (2026-10-07)

- `core`: 57 tests pass (operations, errors, sampling, CSS export, React export, page, packs, harmony, sheet, path length, switches, `trim`, manners, `hold`, icon type, self-playing icon).
- `server`: 12 tests pass, with a real in-memory MCP client (icons, packs, strip of frames, a pack's page, all clips in one image, a single pack, an icon without its tracks).
- The HTTP entry point was tried with the official MCP client (`seed.ts`): creation and modification of two icons.
- A request with a foreign origin gets 403.
- In the built-in browser (Chromium), on `localhost:1440`: the list, the preview, "replay" (the animation runs, pivot at `12px 3px`, back to 0 at the end), the gradient of the application icon, and the live update after a change sent through MCP.

### Packs and animation (2026-10-07)

- Two packs drawn through the HTTP entry point: `meteo` (8 icons, script `seed:pack`) and `courrier` (8 icons).
- Changing the palette and the stroke of `meteo` with a single `edit_pack`: the 8 icons follow. Seen on the PNG sheet.
- A change outside the pack (color, stroke, duration, angle) comes back with 4 pieces of advice and stays saved. A `$name` missing from the palette is refused and nothing is written.
- In Chromium, on `localhost:1440`: the list by pack, a pack's sheet, the rules panel, a pack icon dressed (the pack's stroke, colors and easing in the exported SVG).
- **First trial with a real agent.** An agent that had only the `netsu-icon-motion` skill and the tools (through the terminal, not through an MCP connection) animated the 8 icons of `courrier`. Each icon got the motion of its object: the bell swings, the trash can's lid lifts on its hinge, the plane leaves. Judged on 6-frame strips, not on the motion.
- This trial found 18 flaws in the skill and the guide. All fixed. The `send` icon was redone by hand after the fix.
- "Replay all" on the `courrier` sheet: 13 CSS animations run at the same time (counted in the page).
- After two server restarts, a color added to a pack through MCP shows up in the application without reloading the page.
- Skill routing on 21 sentences, descriptions only: 10 triggers out of 10, 11 non-triggers out of 11.

### Two reactions (2026-10-07)

- The 16 icons of the two packs have a hover and a click. Written by two agents run blind, one per pack, which had only the skill; `trash`, `heart` and `send` redone by hand afterwards. Judged on strips.
- The harmony check now flags only one departure, kept on purpose: `settings` turns by 45° on hover to land back on its 8 teeth (the pack asks for 30° at most).
- In Chromium, in the application: a click on `send` sets `data-play="fly"`, the two animations of the clip run, then the clip hands control back without replaying the hover.
- A pack's page, served locally: the click on the trash can plays `throw` whole; "play all clicks" launches the 8 clips of a pack; no horizontal scroll; no error in the console.
- This page is published as an artifact to show it.
- This second blind run again found 24 flaws in the skill and the tools. Fixed.

### Types, states and motion: trials (2026-10-07)

- In Chromium, in the application, on a test icon: a click sets `data-state="on"`, the shackle reaches 25° and −2 units and **stays there** (read again 1.5 s later); the second click replays the way back, then the attribute is removed and the icon is at rest. The stroke animated by `trim` does change length and start during the clip, with no stray dot.
- Third blind run, final guide and skill, one agent per pack. `courrier`: 6 actions, 2 switches (`lock` stays open, `heart` stays full), a sheet of paper in the trash can. `meteo`: the wind runs along its curls with `trim`, the cloud floats, the bolt pulls back, then strikes. Judged on strips.
- Hand touch-ups afterwards: a bigger sheet in `trash`, an envelope that falls in `inbox`.
- The artifact page, served locally: the 18 icons are there, `heart` and `lock` carry `data-switch`. "Play all clicks" turns on the two switches and lets the actions come back; a second press turns them off. With the animations' time advanced by hand: padlock on at 20° and −1.5, return from those values to rest; trash can at 450 ms, lid at 16° and sheet visible in flight; the three wind lines at staggered lengths.
- This trial found 24 more flaws (12 per pack) in the skill, the guide and the tools. Fixed: `draw` and `trim` refused outside 0 to 1, strips of up to 12 frames that say what they leave out, the skill's example redone on the real trash can.

### Two manners: trials (2026-10-07)

- Fourth blind run, one agent per pack: each icon now has its subtle clips (unchanged) and its expressive clips. `courrier`: the plane pulls back, takes off out of the view box with a trail, a new one lands; the trash can crouches, the lid tips over, the sheet arrives from outside, a puff rises. `meteo`: the rain falls all the way down with splashes, the wind blows two gusts and carries off leaves, the cloud leaves by one side and comes back by the other. Judged on 12-frame strips.
- Measured cost: 33 and 34 tool calls for 8 icons, against 39 to 76 in the earlier trials.
- Skill loaded each time: 31,300 characters before, 19,800 after (procedure and verbs); the expressive part, 7,700, only on request.
- The artifact page, served locally: 36 icons in the page, 18 visible per manner; the selector switches; in expressive the plane plays `takeoff` (8 animations), in subtle `fly`; "play all clicks" turns on the padlock and the heart.
- Hand touch-up: the "+" in the magnifier removed (it read as "zoom").
- This trial found 20 more flaws. Fixed: the `hold` easing, long strips spread over time, props no longer flagged for their stroke, and the skill's expressive file rewritten.

Four flaws found along the way, fixed:

- A path drawn at 0 left a dot at the end, with round caps (known limit of the first slice). The gap between two dashes is now double: no more dot, in a still image as in CSS.

- `look` drew a partial path (`draw`) wrongly: the PNG engine ignores `pathLength`. A still image now uses the real length of the path (`core/src/length.ts`).
- The application stayed frozen after a server restart: the event stream died without an error behind Vite's proxy. The server sends a heartbeat every 5 s, the application reopens a silent stream.
- `look` showed only one instant. With `frames`, it shows the clip from start to end in one image.

### How it works, answers, interface: trials (2026-10-07, evening)

- Fifth blind run, one agent per pack, with the skill and the terminal only: re-read the 16 icons against "how the object works" and rewrite only what does not follow it.
  - `courrier`: 4 icons kept (the trash can among them, as is), 4 touched up. The keyhole now turns before the shackle jumps; the plane leaves by one edge and comes back by the other with `hold`, with no fade; the "+" sparks of the heart become three strokes; the gear slows down before its stop.
  - `meteo`: 1 icon kept, 7 touched up. Sun with no run-up and no bounce; thermometer column that rises while slowing down, without overshooting, with tick marks drawn as it passes; bolt that pulls back, holds, strikes all at once; drops and flakes that fall without first rising and come back with `hold`; wind leaves that enter by one edge.
  - Seven rewritten clips followed their verb line to the letter: it was the lines that were wrong. They are fixed.
- Measured cost: 26 and 32 tool calls for 8 icons (33 and 34 in the previous trial). Agent tokens: 163,000 and 184,000, no fewer than before; this trial re-read 33 clips per pack.
- Measured sizes. Guide: 9,155 characters before, 9,396 after (+3%, the how-it-works rule and three format facts). Skill loaded each time: 19,797 before, 23,424 after (+18%, the three tables and the corrections). Answers: `list_icons` 9,785, a single pack 3,486; `get_icon` of `rain` 8,765, without its tracks 1,168.
- The two trials reported 46 flaws in the skill and the guide. Fixed in the text; three remain to do (below). Hand touch-ups afterwards: the "+" sparks of the storm removed, the gear without overshoot.
- Interface, seen on screenshots from headless Chrome at 1440 × 900: a pack's sheet, an icon's stage, an expressive clip running with the Code tab in the right manner, the "Connect an agent" window, the address `#/courrier/trash` opening the right icon.
- README images: the four animated SVGs shown as `<img>` in Chrome at two instants; the icons move in them (plane out of the frame, lid lifted, padlock open, heart full).

### Language and contribution files: trials (2026-10-07, night)

- `server`: 13 tests pass; the new one covers `set_language` (English by default, the file written, a language the app does not speak refused).
- On screenshots: the app opens in English; after `set_language` with `fr` it is in French; a click on EN in the header puts it back in English. A request to `/api/language` from a foreign origin gets 403, an unknown language 400.
- The README pictures and the two screenshots were made again with the app in English.
- A black screen, reported by the user: stopping a clip at a moment with the scrubber, then opening another icon, asked the new icon for a clip it does not have, and React emptied the window. Fixed: a clip that is gone puts the stage back to live while rendering, each icon gets a fresh stage, and an error boundary now shows the error and a reload button instead of nothing. Replayed in the browser: scrub, change icon, scrub, change icon, play a clip, change manner, open a pack; no error.

### Application icons: trials (2026-10-15)

- Tests: core 73, server 19, all passing; `pnpm check` clean. New tests cover the shapes as seen (transforms, round corners, props left out), every app check, the platforms, the layers, `fillRule` in every output, prints and likeness, the `.ico` and `.icns` tables, `proof`, `search_library` on a small fake library, and the files of `export_app`.
- Likeness, measured on the library (square and tall logos, one in nine against all): of four measures, shared ink times shared outline separated best. The same logo drawn again at another size scores 0.89 (median; 0.58 at the tenth lowest); the closest logo of another brand 0.30 (median; 0.63 at the tenth highest). Ink alone gave 0.74 to the closest other brand.
- The library downloads with git in a few seconds; its 1,432 prints take 5 s. They took minutes at first: resvg loaded every system font for each picture. Fonts are now off wherever the server draws, `look` included (icons hold no text).
- `proof` looked at by me on four icons: platforms, blur, two tones, true sizes, pixels and neighbours read as intended. The blur first did nothing (its radius was in pixels, applied in the units of the icon); fixed.
- Every recipe of the skill's reference rendered and passed the app checks; two were wrong at first (a bubble whose points were off the circle, an A whose slopes did not match) and the leaf was too small.
- Three blind runs (Sonnet, only the skill and the shell form): Brindille and Relaypost on the first text, Ondes on the corrected one. About 100k tokens each; 21 to 32 tool calls. Results and the flaws they found are in NetsuSkills' journal; the flaws were fixed in the guide, the tools and the skill.
- Routing: shown only the five skill descriptions, a subagent sent 10 sentences out of 10 to the right skill or to none.
- Exports: `file` recognises the `.icns` and both `.ico` (7 and 3 PNG pictures). The README logo, now cut as a platform cuts it, rendered and looked at.
- The guide grew from 9,396 characters to 10,191 (+8%): the APPLICATION ICONS section and `fillRule`. The new skill loads 136 + 85 lines, the reference only at the first build.

### Code mode: trials (2026-11-29)

- Verified on 2026-11-29: the tests; and on the real server, on its own port with a copy of a pack: the guide whole, a picture shown, and what a script stores found by the next one. A foreign `Host` or `Origin` gets 403.
- A real Claude Code (Sonnet 5.5, tools loaded on demand, one run each) made every hover clip of a 38-icon pack 100 ms longer, on a copy. All 38 were right and nothing else changed. `/mcp`: 41 calls, 0.158 $. `/mcp-code`: 4 calls, 0.060 $. Calls leave out `ToolSearch`.
- The panel was looked at in English, in its three modes except "Code". Not looked at in French, and the copy button was not pressed.

### Drawing: trials (2026-12-10)

- Tests: core 99 (82 before), server 61 (57 before), all passing; `pnpm check` clean, 128 locale keys in sync. New tests cover every drawing check, the family, the review sheet, every case of the import (pack frame and palette, polylines, `style`, a non-square view box, transforms, what is left out, four refusals), and the two tools through a real in-memory MCP client.
- `review` of `courrier` looked at: both surfaces, the blurred row, the three sizes beside the names, as intended. The drawing checks on the 11 packs of the folder: none on `courrier` and `meteo`.
- In the app (headless Chrome, 1440 × 900, English): the **Sizes** view of `courrier`; screenshots in `docs/images/`.
- `claude plugin validate .` passes, with three warnings: `CLAUDE.md` at the root is not plugin context, no privacy policy URL (the server is local), no icon (fixed: `.claude-plugin/icon.png`). It lists the server and the three skills.
- Skill: a critique pass in a fresh context found 12 issues, among them a wrong live area (2 to 22 instead of 1 to 23); fixed. Routing, descriptions only (Haiku): 12 sentences out of 12 to the expected skill or to none. One blind run (Sonnet, the skill and the shell form only) added `archive` and `download` to a copy of `courrier`: no drawing check failed, its first `download` looked like `inbox` at 16 px and it changed it; 12 tool calls, 22 with retries. It found 9 gaps; fixed: the arguments of the tools (the skill now points to `mcp` alone), the folder of an image not created by `mcp`, how to choose neighbours, saying the new icons are still. A second critique pass on that text found 12 more issues, fixed; then, on the final text, routing over the eleven skills of NetsuSkills (14 out of 14) and a second blind run (`archive` and `forward`, no check failed, 3 small gaps left open). Published to NetsuSkills (0.13.0 to 0.13.2) with `netsu-icon-motion` and `netsu-app-icon`, whose descriptions now name it; the three folders are identical in both repositories. Details: NetsuSkills `docs/JOURNAL.md`.
- The guide grew from 10,343 characters to 10,831 (+5%): `import_svg` and a DRAWING section of three lines.

### Interface review (2026-12-10, same day)

- A review of the app with the netsu-peccable method (no `DESIGN.md`: measured against WCAG 2.2 and the rules of the skill), at 1024 × 768 and 1280 × 800, in French. Fixed: no visible focus on the filter field; at 1024 px the toolbars of the stage and the sheet pushed the paper switch and the scrubber out of the panel, and the stage hint ran over the real sizes (the bars now wrap, the side columns are narrower below 1280 px); the list held every icon of every pack (1,539 rows) and the open icon could sit 3,394 px below the fold (a pack now lists its icons when it is open or filtered, and the open row is scrolled into view); the departures beside an icon were a bare number with their meaning in a hover tooltip (a warning sign, and words for a screen reader); while the server was still answering, the app said the folder was empty; the tab title was the same on every screen; 32 places in the French strings had a breakable space before `:`, `;` or inside `« »`.
- `/api/icons` took 10 s with 1,376 icons in packs (each file read, checked and drawn again on every change). The store now keeps what it read while a file and its pack are unchanged: measured 0.23 s with curl, three times in a row. Four store tests.
- Second pass, same day, with a `DESIGN.md` now written from the code (`setup.md` of the skill; the tone and the words were not asked, they are read from the strings). Added: a dot on each icon the agent changed in the last 6 s, and on a closed pack that holds one (`app/src/lib/fresh.ts`: the app compares two readings of the folder); `/` goes to the filter and the arrow keys move through the list; `Enter` and `Space` press the icon on the stage; **Download** beside **Copy** in the Code tab; the names of the tiles cut with their full name in the tooltip; numbers written the French way in the panel (`2,914`, `57 %`, `app/src/lib/numbers.ts`). Found on the way: the drawing checks wrote English words into their values (`14.4 or more`), shown inside French sentences; the values are now signs (`≥ 14.4`, `0.5–23.5`). The app has its own tests now (8).
- Seen in the browser at 1280 × 800: the dot on a closed pack, on the row and on the tile after a file changed, gone after 6 s; `Enter` on the stage sets `data-play`; the panel in French with no English word left. The README screenshots were retaken through a second server on a copy of the tracked icons only, so that no private pack of the folder shows.
- Not done: the download was not clicked through to a saved file (the browser pane saves nowhere this run can see).
- The sixteen example icons (`courrier`, `meteo`) were animated again by an agent following the current `netsu-icon-motion`, both manners, hover and press: the bin's sheet slips under its lid, the heart fills from its tip, the sun's rays are eight parts, the padlock has an `off` in both manners. Their drawing checks found nothing to fix, before and after. Two departures are kept on purpose: the full heart grows from scale 0.1–0.15 (the pack stops at 0.7–0.85), and the hover of `settings` turns 45° (one tooth of eight) where the pack stops at 30°. Judged on still frames and on paused frames of the README pictures; not watched in motion by a person yet.
- README rewritten with `netsu-readme`: 1,625 words, from 2,800. New pictures: the modes of a button, icons of four real packs, the project's icon as each platform cuts it.

### Blur, clips and the Netsu app icons (2026-12-11)

- Asked: show the icons of the Netsu apps in the app, in place of the old play button and star. Their SVG uses a blur for the glow, a clip path and `<use>`, which the format could not hold.
- The format gains three optional fields on a node: `blur` (a Gaussian blur, radius in view box units), `clip` (path data in the node's own units) and `paintOrder` (`"stroke"`: the stroke under the fill). The still SVG, the animated SVG and the React component write them; the React component also carries the gradients now, which it did not before. The Compose output was not changed: it draws without them.
- `import_svg` reads gradients drawn on the shape's box, a filter that is one blur, a clip path that is one path, `<use>` (the element keeps its own paint, the `<use>` gives the rest, as in SVG) and `<symbol>` at its own size. A `<use>` of nothing or of itself is left out and named.
- Measured: the three SVGs of `mascot/` imported with nothing left out, drawn by resvg at 384 px: 0 pixels apart from the original out of 147,456 (threshold 24 of 255). Seen in the app: `netsurush-app` on the stage and in the list, glow included.
- Not verified: the React component of an icon with a blur mounted in a page; other SVGs with filters than these three.

## 4. Written but not verified

- **Nobody has yet watched the redone icons move.** They are judged on still images, by the agents, then by me on a few strips. The rhythm, the `hold` jumps, the key before the shackle: to be said by watching the application.
- **Application icons.** Nobody has loaded the exported files into Xcode, Windows or Android Studio. No person has judged the three icons of the blind runs, and no real user has answered the checkpoint. The corrected skill ran once. The squircle is a superellipse of exponent 5, close to Apple's shape, not Apple's own. Animated application icons were not tried with the new rules. The app shows an application icon cut by CSS: its computed style checked in the browser (14 boxes cut), not seen as a picture.
- The likeness score sees shapes, not ideas: an R scored 0.21 against another R. Said in the skill; nothing measures an idea.
- The skill and the guide corrected after the fifth run were not replayed. The skill's description is still not re-routed.
- Interface: not clicked by hand. The filter, the button that copies the reference, the Escape key on "Connect an agent", the scrubber: written and typed, not tried. Not seen in English, nor on a narrow screen.
- README images: seen in Chrome locally, not on GitHub.
- The manner selector: clicked by script in the stage (the clips and the code follow); not on the sheet.
- On the artifact page, the animations did not advance in real time during the check (the browser pane was not displayed): their time was advanced by hand. The application itself was seen in real time.
- The skill and the guide were corrected after this third run. This last version was not replayed, and the skill's description was not re-routed.
- A hand-written `off` clip: tested as text, used by no icon.
- On hover, an icon that is on does not replay its hover on the parts its state holds: intended, not verified.

- The exported React component was not mounted in a real React project. The produced text is tested, not its behavior. Point to look at: the pivot (`transformBox: 'view-box'`) with Motion.
- The animated SVG was seen only in Chromium. It uses the CSS properties `translate`, `rotate`, `scale`: to try in Firefox and Safari.
- The animations of the two packs were judged on still images. Nobody has yet watched them move and said whether the rhythm is right.
- The skill was replayed blind once (two reactions), then corrected again. This last version was not replayed. The description was not re-routed.
- The two-reaction React component is tested as text. It was not mounted in a project.
- A pack's page was seen only in Chromium, with a pointer. Not with a finger on a phone, not in Firefox or Safari.
- The dot at the end of a path at 0: fixed from reasoning and seen to disappear in PNG; not looked at in the browser.
- No agent has yet gone through a real MCP connection: the trial used `scripts/mcp.ts`, the same tools through the terminal.
- The application's English texts for packs were not displayed.
- The CI workflow has not run yet: it is written, and `pnpm install --frozen-lockfile`, `pnpm check` and `pnpm test` pass on this machine.
- The issue templates and the pull request template have not been seen rendered on GitHub.
- This file was translated from French by an agent and read through quickly, not line by line against the original.

- Drawing: the imported icon set of a real app (Lucide, Heroicons) was not tried end to end; the import is tested on hand-written SVG in their style. The drawing checks measure shapes, not ink: a gap that closes at 16 px is not flagged. The **Sizes** view was not seen on a narrow screen.

## 5. Known limits

- Hover and click only work if the SVG is in the page. In an `<img>` tag, only loop and arrival animations play.
- In pure CSS, without the page, "on click" is rendered by `:active`: the animation lasts as long as the button is held down. With `data-play` set by the page, or with the React component, it plays whole.
- If the pointer leaves the icon in the middle of a hover, the hover stops dead.
- An icon that is on cannot appear already on: the page plays the `on` clip on arrival.
- No hover of its own for the on state.
- A `trim` that closes in the middle of a path (start = end, neither 0 nor 1) leaves a dot with round caps.
- Animated colors blend only in hexadecimal. Otherwise they change all at once.
- The exported code contains the pack's colors hard-coded. Changing the theme requires exporting again. No CSS variables.
- Two icons with the same name in two packs, on the same page: their keyframes have the same name and trample each other.
- The harmony check does not see geometry: a part that leaves the view box during its motion is not flagged. It does not judge easings either, nor the return to rest. The two agents of the fifth run did this trigonometry by hand.
- `look_pack` at a given instant may land on the rest frame of an icon that spins.
- The skill grew with every trial. The two agents read its two references in full for five useful lines each.
- A pack's limits get in the way of two legitimate motions: a turn that must land back on itself, a part that must really leave. The agent keeps the departure and says why.
- In the PNG sheet, a part that leaves its cell is cut off, as in the browser.

## 6. To do

1. Watch the 16 redone icons move, in the application, and say what is wrong; fix the guide and the skill from those remarks. Then replay the skill blind, this time through a real MCP connection.
1 bis. **Application icons**: have a person judge the blind runs' icons and answer a real checkpoint; load the exports into Xcode and Android Studio; try an animated application icon (`in`, `hover`) with both skills. A choice remains open: flat or with volume and light (the skill goes flat first, a gradient on the background at most).
1 ter. Skill: split it so that an agent reads only the family of its object. Harmony check: flag a visible part outside the view box during a clip (at rest it is flagged since 2026-12-10). Skill: say what to do with a drop that must reappear in the middle of the image.
2. Edit by hand in the application: selection, inspector, timeline with keys, undo. For a pack: palette, stroke and motion.
2 bis. Packs: export a whole pack at once (folder of components, SVG sprite sheet), export with CSS variables for the theme, rename and delete a pack or an icon.
3. Reference image: import it, show it under the icon, give it to the agent.
4. Lottie export.
5. Per-platform masks in the app's preview (only a rounded square today), and the platform of each export chosen by the user.
6. Tauri shell and chat in the application (reuse `nf-agent` and `nf-mcp` from NetsuFlow).
7. Path morphing, masks, cutouts.
8. Choose the name.

## 7. Open questions

- The name.
- Where does the packs folder live: a global folder, or an `icons/` folder in each of the user's code projects? Today: a single folder, set by `NETSUICON_DIR`, with one sub-folder per pack.
- The guide now carries the essence of the method in six lines, for an agent that does not have the skill. Is that enough, or is a `method` tool needed that gives the whole skill?
- Should a pack's motion limits know how to recognize a full turn and a departure, instead of flagging them?
