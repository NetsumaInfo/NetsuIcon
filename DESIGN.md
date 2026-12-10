# Design

<!-- Written with netsu-peccable. Read this before writing any screen, component or string a
user will see. Lines marked "(in use, no recorded reason)" describe the code as it is, not a
decision. -->

## Product

- What it is: a window where you watch an AI agent draw and animate your icons, then take their
  code.
- Who uses it, and where: developers who build apps with an AI agent, beside their code editor,
  while the agent works.
- Platforms: desktop, in a browser on the same machine (`http://localhost:1440`).

## Voice

- UI languages: en, fr. Source language: fr. Translations follow the source, not the reverse.
- Address, per language: fr: vous. One form per language, never mixed.
- Market, per language: fr: fr-FR. Numbers follow it: `2,9` in French, `2.9` in English.
- Tone: plain, precise, calm. Not: cute, salesy, technical for its own sake.
- Everyday words: a string must be something a user could say out loud to a colleague.
- Sentence case everywhere: buttons, titles, menus, tabs.
- The ids an agent uses (icon, pack, clip, node) stay as they are, in the monospace face, so the
  user can name to the agent what they see.

### Words we use

| Concept | FR | EN | Never say |
|---|---|---|---|
| The thing drawn | icône | icon | asset, glyphe, symbole |
| A set of icons sharing style and motion | pack | pack | collection, set, thème |
| One animation of an icon | animation | animation | clip (in text), keyframes |
| Pointer over the icon | survol | hover | mouseover |
| A press | clic | click | tap, activation |
| What departs from the pack's rules | écart | departure | erreur, warning |
| Calm or lively motion | discrète, expressive | subtle, expressive | soft, bold |

### Examples

| Where | FR | EN |
|---|---|---|
| Button | Relier un agent | Link an agent |
| Hint | Survolez, puis cliquez : l'action se joue et l'icône revient au repos. | Hover, then click: the action plays and the icon comes back to rest. |
| Empty state | Ce pack n'a pas encore d'icône. | This pack has no icon yet. |
| Advice | Des conseils, pas des erreurs : une icône peut s'écarter du pack exprès. | Advice, not errors: an icon may depart from its pack on purpose. |

## Look

- Direction: a dense dark tool, like a code editor's side panel, where the icons are the only
  colour on screen.
- Density: compact. Theme: dark only; icons are tried on dark and light paper inside it.
- Fonts: Inter Variable (in use, no recorded reason), from `@fontsource-variable/inter`; the
  system monospace face for ids and code.
- Colors: tokens in `app/src/styles.css` `@theme`, the dark palette shared by the Netsu apps.
  Accent `primary`, used only for focus, the scrubber and the dot of an icon the agent just
  changed; `accent` marks the current selection;
  `warn` marks a departure, always with a sign, never colour alone.
- Radius: 6px inner, 8px controls, 12px panels. Shadows: none.
- Spacing: Tailwind's 4 px scale; `control` 28 px, `row` 24 px, `bar` 32 px.
- Icons: lucide-react, at 12 to 16 px, `currentColor`. One library only.
- Motion: minimal in the chrome; the icons are what moves. Reduced motion is the icons' own
  business (their CSS carries it).

## Components

- Library: the project's own, in `app/src/components` (`Segmented`, `ToolButton`, `IconBox`,
  `CopyButton`). No vendor component.
- Every interactive component has: default, hover, focus-visible, active, disabled (with the
  reason shown), loading, error, and empty when it holds data.

## Checks

- The netsu-peccable `copy` scan on `app/src app/src/locales`: interface text
- The netsu-peccable `ui` scan on `app/src`: generic AI look, focus, transitions
- `pnpm check` (types and the same locale keys in every language)
