<div align="center">
  <img src="docs/images/logo.svg" width="160" alt="The NetsuIcon icon: the mascot, a character with spiky cyan hair and a grey visor, in a neon icon tile with anchor points on its edge">
  <h1>NetsuIcon</h1>

[![CI](https://github.com/NetsumaInfo/NetsuIcon/actions/workflows/ci.yml/badge.svg)](https://github.com/NetsumaInfo/NetsuIcon/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/NetsumaInfo/NetsuIcon)](LICENSE)

</div>

NetsuIcon is an editor of animated icons driven by an AI agent through MCP. You ask the agent of your code editor for an icon; it draws and animates it, you watch it change live in a web app, then you take the code: an SVG animated with CSS, or a React component.

<img src="docs/images/packs.svg" alt="Sixteen example icons, for a mail app and a weather app, each playing its click animation">

The sixteen example icons of the `courrier` (mail) and `meteo` (weather) packs play their click here, in the expressive manner.

> [!NOTE]
> First milestone, provisional name. There is no drawing by hand in the app: every change goes through the agent.

## Install

You need Node 22 and pnpm 9.

```bash
git clone https://github.com/NetsumaInfo/NetsuIcon.git
cd NetsuIcon
pnpm install
pnpm dev
```

The app opens on `http://localhost:1440`. The server listens on `127.0.0.1:6210` and refuses any other origin. Inside this folder, Claude Code finds the server in `.mcp.json`. From another project, link it:

```bash
claude mcp add --transport http netsuicon http://127.0.0.1:6210/mcp
```

With Claude Code, the plugin does both at once: the link to the server and the three skills that hold the method ([drawing](skills/netsu-icon-draw), [animating](skills/netsu-icon-motion), [application icons](skills/netsu-app-icon)). The server still runs from this folder.

```text
/plugin marketplace add NetsumaInfo/NetsuIcon
/plugin install netsuicon@netsuicon
```

Any agent that speaks MCP over HTTP connects the same way. **Link an agent**, in the header of the app, gives these commands. It also offers a second endpoint, `/mcp-code`, for a model that writes code well: the agent chains the tools in short scripts run in a sandbox, and only the result comes back.

## What to ask

- "make a bell icon that rings on hover";
- "here is our `archive.svg`: bring it in and make the lid open on click";
- "draw a download icon that matches the `courrier` pack, and check it at 16 px";
- "the `send` icon: make the plane really take off on click";
- "design the application icon of my app and export it for iOS and Android".

The agent checks its own work on pictures: the icon at rest, the key moments of each animation, or a whole family at the sizes it is used at.

## What an icon does

### Hover and click

<img src="docs/images/reactions.svg" width="300" alt="The same bin twice: on hover its lid lifts a little, on click it opens and a sheet of paper falls in">

On hover the icon hints at what it does; on click it does it. The bin lifts its lid a little on hover. On click a sheet of paper falls in and the lid shuts.

### Five types

<img src="docs/images/types.svg" width="436" alt="An inbox that takes an envelope and comes back to rest; a padlock that opens and stays open; a heart that fills and stays full">

An **action** plays and comes back to rest: send, delete. A **switch** turns on, stays on, and turns off at the next press: a padlock, a heart. A **state** moves for as long as it lasts, like a loader. An **arrival** plays once, when the icon appears. A **still** icon has no animation yet.

### One button, several modes

<img src="docs/images/variants.svg" width="568" alt="The send-to-timeline button of NetsuRush, eight times: the same clip above a track at rest, and on each press it lands its own way: in between, at the playhead, in place of another, with the rest pushed along, above, after the last one, or fitted to a gap">

One icon can do a different thing according to the action it is given. The **send to timeline** button of NetsuRush is one icon at rest; pressed to insert, the clip slides in between the others; to overwrite, it drops at the playhead; to the end, it lands after the last clip; and so on for its seven modes. Each mode is an icon of its own, marked as a `variant` of the button (`{"of": "cut-send-timeline", "mode": "insert"}`). The app shows the modes of a button side by side on the stage, and your app swaps the icon when the action changes.

### Two manners

<img src="docs/images/manners.svg" width="568" alt="The send plane and the rain cloud, twice each: subtle, a small move; expressive, the plane leaves the frame and the rain falls all the way down">

**Subtle** is one small idea, for an interface people work in. **Expressive** plays the same idea as a scene: the wind-up, the act, what it leaves behind. An icon can carry both; the app switches between them and an export writes one. Before animating, the agent says how the real thing works: where the moving part is held, what drives it, what it is made of. A plastic lid lifted by a hand does not move like a padlock let go by a spring.

### Drawn to read at 16 px

<img src="docs/images/review.png" alt="The eight icons of the courrier pack on a white and a dark surface: in a row, the same row blurred, then each icon beside its name at 16, 20 and 24 pixels">

After each edit of an interface icon, the agent gets drawing checks: ink past the padding, off centre, a stroke that fades or blots at 16 px, white used as a hole (a white patch on a dark screen), a colour that will not follow the text. `review` draws a family as above, on light and dark, blurred, and beside its names at 16, 20 and 24 px. An icon your app already has is brought in with `import_svg`, not redrawn.

## Packs

<img src="docs/images/apps.svg" width="568" alt="Eight icons from four real applications playing their click: a send plane, an audio wave, a camera that moves, an image being added, a refresh, an upload, a folder that opens, a filled paper plane">

A pack holds the icons of one application: a style, a palette of named colours, and how long and how far a hover or a press may go in each manner. Icons copy none of it, so changing the pack changes every icon. An icon that departs from its pack is reported, as advice: it may do so on purpose. Above, icons of NetsuRush, NetsuBoard, Fulguria and AMVerge, four of the seven packs in [`icons/`](icons). The last one draws with fills.

## Application icons

<img src="docs/images/app-icons.png" width="896" alt="The NetsuIcon icon as iOS, macOS and Android cut it, on a dark screen, then at 64, 32 and 16 pixels">

Application icons are drawn full bleed on 1024 units, and each platform cuts its own shape, as above with the icon of this project. A shape can be blurred, for a glow, and clipped by a path. `proof` tests one in a single picture: every platform, a dark screen, no colour, blurred, 64 to 16 px, and the three logos it looks most like in a library of 1,432. `export_app` writes the files of iOS, macOS (`.icns`), Windows (`.ico`), Android (adaptive, round and monochrome layers) and the web.

The library comes from [kaankiziltug/logo-design-skill](https://github.com/kaankiziltug/logo-design-skill). Its logos are trademarks of their owners: `pnpm --filter @netsuicon/server library` downloads them, and they are never committed.

## The app

<img src="docs/images/app-pack.png" alt="The courrier pack open in the app: the list of icons on the left, its eight icons side by side in the middle with their type, the rules of the pack on the right">

A pack opens on its **Sheet**: every icon alive, with its type. **Every hover** and **Every click** replay them all. On the right are its **Rules** and its **Harmony**, the icons that depart from them.

<img src="docs/images/app-sizes.png" alt="The courrier pack in the Sizes view: the eight icons on a light and a dark surface, in a row, blurred, and beside their names at 16, 20 and 24 pixels">

**Sizes** shows the pack the way `review` draws it.

<img src="docs/images/app-icon.png" alt="The trash icon open in the app, at rest, with its four animations listed on the right">

An icon opens on its stage. **Live**, it answers the pointer and the click as in a real page; otherwise one animation replays, with a scrubber. **Code** gives the animated SVG, the React component and the document, to copy or download.

<img src="docs/images/app-application.png" alt="The NetsuRush application icon open in the app: the mascot with its cyan glow in front of a yellow film strip, and the same icon at its real sizes in the corner">

An application icon opens the same way. NetsuIcon, NetsuRush and NetsuBoard are here as real icons, brought in from their SVG with `import_svg`: glow, gradients and clips included.

A dot marks the icons the agent changed a moment ago. <kbd>/</kbd> goes to the filter. The app speaks English and French.

## Exports

- Animated SVG: one file, CSS `@keyframes`, no script. The hover works on its own; for a click, the page sets `data-play` on the `<svg>`, or `data-state` for a switch.
- React: a component on `motion/react` that handles hover, click and state.
- From the agent: the still SVG, a page where a whole pack answers the pointer, the files of an application icon.
- From a terminal:

```bash
pnpm --filter @netsuicon/server bundle <pack> <out.ts>   # a pack as one TypeScript module
pnpm --filter @netsuicon/server compose <pack> <out.kt>  # a still pack as Kotlin ImageVectors for Compose
```

When the system asks for reduced motion, the SVG stops moving and a switch still changes state.

## Limits

- No drawing by hand and no chat inside the app: everything happens in your code editor.
- `import_svg` leaves out masks, text, filters other than a plain blur, and skewed transforms, and says so.
- No Lottie, no path morphing, and no GIF on purpose: the preview is the exported file.
- The agents judge motion on still frames. Expect to retouch the rhythm by eye.

What is verified and what is not: [`docs/STATUS.md`](docs/STATUS.md).

## Development

```bash
pnpm check   # types everywhere, and the same labels in every language
pnpm test    # vitest: the core, the MCP tools and the app's logic
pnpm --filter @netsuicon/server readme   # the pictures of this page, after an icon changed
```

Rules for working in the repository: [`AGENTS.md`](AGENTS.md); for the interface and its words: [`DESIGN.md`](DESIGN.md). Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first, and send security reports through [`SECURITY.md`](SECURITY.md), never a public issue.

The drawing method owes its ideas to [Jaksenc/icon-design](https://github.com/Jaksenc/icon-design) (MIT); nothing was copied. The skills are also published in [NetsuSkills](https://github.com/NetsumaInfo/NetsuSkills). [NetsuFont](https://github.com/NetsumaInfo/NetsuFont) makes fonts the same way.

## License

MIT. See [`LICENSE`](LICENSE).
