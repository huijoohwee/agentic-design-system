# Agentic Design System

Public, static design-system catalog for [airvio.co/agentic-design-system](https://airvio.co/agentic-design-system/).

The public catalog stays empty until each entry has a verified owner, source revision, license,
attribution, permission evidence, and digest. The local ownership map pins the four native source
repositories and keeps rights and adoption state explicit. External consumers remain source-mapped
until their owners review a migration; no adoption or cross-repository parity is implied.

## Runtime ownership

The static catalog publishes governed references. Each product keeps one native owner for its
palette, tokens, components and icons. Shared roles consume that owner without redefining or overriding its values. Separate products may keep distinct palettes. Consumers pin the exact
owner revision and reuse rights, then generate read-only outputs from that source. The applicable
policy is the [Native design consistency contract 1.1.0](https://github.com/huijoohwee/huijoohwee.github.io/blob/148cb5ccd3bd9f1db69ca1b8b261939bcee5e582/guidelines/design-theme-contract.md).

Unverified tokens, components and icons stay out of the public catalog until their owner,
source revision, license, attribution, permission evidence and digest are present.

Four candidate profiles centrally own Commerce, Base, Graph and shared interface tokens.
Profile bytes, source revisions, generated output, rights and consumer pins are checked independently.
The Graph token grant covers its eight pinned sources; the 2026-11-17 user instruction separately authorizes transferring the shared Markdown/formatting and color-palette implementations. Other private Graph source remains outside those grants. Consumers use immutable projections and native component behavior. Design System owns the
shared KTV row APIs; Base retains dropdown adapters outside this migration. The Design System's `toolbar-icons.js` runtime also owns
panel-control rendering and state visibility; framework hosts only bind their app callbacks and state.

The central Icon Library owns the verified artwork inventory. Shared interface roles own glyph size,
stroke, typography, responsive row/control geometry and icon presentation. Local appearance settings
show these roles read-only; glyph-scale and animation preferences stay explicit. Checks prove the
registered profiles and listed consumer pins, rather than whole-repository parity.

`agentic-design-system/react/panels` exports `DialogShell`, `ActionButton` and `DesignIcon`.
Use the shared dialog surface and actions for modal confirmation flows; provide the
product-specific title, content, labels and callbacks as children and props. Native hosts load
`agentic-design-system/dialog-shell.css` and build the footer with `createActionButton`.

## Private archive

This public repository is canonical. `agentic-design-system-private-archive` is a private, frozen
history copy only; it is not a build or release source. See the [private archive policy](https://github.com/huijoohwee/agentic-os/blob/main/guides/PRIVATE-ARCHIVE-POLICY.md).

## Run locally

Node.js 22.22 or newer is required. Install the pinned development packages once, and again when
the lockfile changes; `npm run dev` stops if they do not match:

```sh
npm ci
npm run dev
```

For a committed UI change in a task worktree, use `agentic-os review-preview`
to open Dev and verify the URL for review before asking for merge approval.

The server prints its local URL, using port 4180 when available. Use `npm run dev -- --port 0` for a free port or specify a port number. The default has its own origin so another app's cached offline page cannot mask this catalog. It serves only the static site on `127.0.0.1`; the browser reads the
same catalog and pinned profile files used by the registry check. No backend or runtime network
service is used.

The local HTML response derives a report-only CSP from the static policy and adds only
`style-src-elem 'unsafe-inline'` for browser annotation overlays that inject a shadow-root stylesheet.
The strict production policy remains in `site/index.html`; release validation checks that policy separately.

## Offline cache and browser checks

The service worker caches only the versioned, checked-in static site files listed in
`site/sw.js`; activation retires older caches in the `agentic-design-system-` namespace. This cache
contains static public assets, not consumer records. For cache-content changes, bump the versioned
`CACHE_NAME` in `site/sw.js`; activation then retires prior namespaced caches. Browser E2E should use
a run-owned context and measure cold install and warm reuse separately. Do not clear the browser
profile or unrelated origin storage to claim a storage saving.

## One owner for each part of the page

The registry page has a searchable section list beside one sheet for each kind of token, the live components, the assets and the token owners. Each part has one source:

- [Section routes](site/registry-query.js) name and order the sections for the page, search and the agent tools.
- [The token catalog](site/token-catalog.js) sorts every pinned token into one section and reads its light, dark and black values. It stores no values.
- [The component catalog](site/component-catalog.js) names each component, its export and React bindings, how to import and call it, its usage guidance, and the common names people search for. The Usage notes beside each preview, the page's search and the agent tools all read this one list, so searching for “toast” finds the shared notifications. No two components may claim the same name.
- [The preview list](site/registry-previews.js) mounts one live preview for each component in the catalog. Add a component to both once.
- Usage notes and named text styles are read from the loaded stylesheets. The page keeps no written copy of where a token is used.
- [The theme script](site/theme.js) applies light, dark or black before first paint and remembers the choice.
- `CORE_FILES` in [the service worker](site/sw.js) is the only list of page files. The local server reads it for each request, so a new file needs no restart.

Every section, group, token, preview and icon carries a unique `data-selection-target`, such as `section.colors`, `token.kg-accent` or `component.tree`. An annotation tool can use it to name the exact part a person picked. The browser check scrolls to each one on desktop and phone and fails if it is unnamed, duplicated, covered or hidden.

`scripts/single-owner.test.mjs` fails when a shared selector, stylesheet, package entry, page section, preview or cached file has a second copy, when a versioned `?v=` address returns, when a token is missing from the page, or when a test sits where the release check does not run it.

## Verify

The GitHub Actions **Integration Gate** checks JavaScript syntax, the catalog and owner-registry
contracts, singleton and override guards, strict content security policy, license notices, and the
public file allowlist. Run the source checks and Chromium audit together with the command below.

```sh
npm run check:design-system
```

For a local read-only MCP client, run `npm run mcp`; the process speaks newline-delimited JSON-RPC
over stdin/stdout and reads only the checked-in catalog. `design_registry_search` finds tokens, owners
and components, and returns how to use each component, so an agent can look before it builds. It tries the
exact phrase first, then every word. `design_registry_get` with a token section such as `section:/colors`
lists each token with its value in every theme; `section:/components` lists every component. Browser WebMCP registration is a progressive
enhancement; regular search remains available when a browser does not expose that API.

### Use it with a design skill

`.mcp.json` offers these tools in this folder. `.claude-plugin/plugin.json` offers the same server in any
project once the repository is installed as a plugin. The server's own instructions tell an agent what is fixed
and what is free, so general design skills need no changes:

- A design-system skill that audits reads the token sections and `section:/components` for its coverage counts,
  and searches before it extends the system.
- A front-end design skill treats the shared values as a brief that already fixes palette, type, spacing and
  radius. It still chooses layout, content and wording. A page outside these products may choose its own look.

Keep that guidance in `MCP_INSTRUCTIONS` in `scripts/design-registry.mjs`; do not copy it into a skill.

The shared UI profile centrally owns body typography (14px/20px), font families, responsive KTV column tracks, icon sizes and row geometry. Consumers pin its generated projection. Design System owns the native `agentic-design-system/ktv` and React `agentic-design-system/react/ktv` row APIs; products supply typed content and callbacks.

Put `data-agentic-typography` on the document body or a region. Body text uses the shared sans stack. Definition values, code, preformatted text, sample output, keyboard keys and timestamps use dashboard detail sizing, the shared monospace stack and tabular numerals. For other elements, `agentic-mono-detail` opts into the same data typography and `agentic-text-detail` selects only its size and line height. Use `agentic-mono` for monospace text with contextual sizing. Standalone documents can load `agentic-design-system/typography.css`. The full profile already contains those same rules.

### Headings follow Markdown

Use the tag for the level: `#` is `h1` and `######` is `h6`. Put `data-agentic-heading-scale` on the region that holds the headings, and load `agentic-design-system/sections.css`. The nearest region wins, so a panel can sit inside a document.

| Value | Use | `h1` to `h6` |
|---|---|---|
| `document` | Markdown and long text | 36, 30, 24, 20, 18, 16px |
| `presentation` | Slides | 48, 36, 30, 24, 20, 18px |
| `interface` | Panels, cards and dialogs | 14px at every level |

Every heading uses the shared sans font and semibold weight. Nothing changes until a region sets the value. These rules are not in a cascade layer, so they win over layered utility classes: remove size and weight utilities from headings in the region. Text that is not a heading has two styles, body (14/20px) and detail (12/16px). `agentic-panel-title` gives the interface title to a title outside such a region. A dashboard heading (`data-dashboard-primitive="heading"`) inside a region takes that region's size for its level; outside any region it keeps its display size.

KTV sizing adapts to the shared row container; the shared profile owns tracks, the stacking breakpoint and the default field-panel width. Consumer projections remain immutable local artifacts.

Each KTV row represents one independently editable value. Range minimum and maximum use separate rows through `createKeyTypeValueRows` (`/ktv`) or `KeyTypeValueRows` (`/react/ktv`). Supply a unique stable `id` and key/type/value content for each row; the group composes the existing row owner without another layout. Native groups validate all descriptors before moving controls; React uses the same IDs as list keys. Multiple controls that edit the same value, such as a slider and its numeric input, remain one value.

In a grid with roving keyboard focus, apply `agentic-grid-cell` to native cells with `role="gridcell"`. The selected cell with `tabindex="0"` receives an inset blue perimeter even while focus is in a separate editor. Use `agentic-control-selected` for the selected fill. To mark a region for annotation, set `data-agentic-annotation-target="true"` on the region and remove it to clear the outer outline. The host owns both states. The rings use the shared selection color and width tokens, preserve layout and pointer hits, and adapt to forced colors.

To pair a named reference with grid cells, set the same `data-agentic-reference` value (1, 2 or 3) on an `agentic-reference-label` and each corresponding `agentic-grid-cell`. Wrap labels in an `agentic-reference-list` for responsive spacing. The slots use distinct line patterns as well as themed colors. Include a readable address or name for every reference. The host assigns slots and clears them when inspection ends.

For in-place text editing, import `mountInlineEditor` from `agentic-design-system/inline-editor` and load the shared UI profile. Pass a host, the initial value, an accessible label and callbacks for input, commit and cancel. Focus the returned native input when editing starts. Enter requests a commit, Escape requests cancellation, and composition retains native keyboard handling. Call `destroy()` after accepting or cancelling. The host controls persistence and can keep the draft open when validation fails.

For text that must stay readable, use `--agentic-text-subtle` for captions, placeholders and column headings, and `--agentic-intent-danger-text` for destructive actions and refused values. The primary action pairs `--agentic-action-solid` with `--agentic-on-action-solid`, and moves to `--agentic-action-solid-hover` under a pointer. `--agentic-control-track` is the unfilled part of a bar, slider or switch. Control outlines use `--agentic-theme-control-border`, and focus rings use `--agentic-control-focus`. `scripts/readable-tokens.test.mjs` checks these pairs in light, dark and black.

### One variant for each role

This repository and the page it serves are the only editable source. `scripts/single-owner.test.mjs` fails the release check when a stylesheet gives a token a second value, including in a `var()` fallback; writes a color instead of a token; draws a focus ring in another color; reads a shared variable that nothing sets; or when Base data-view colors differ from the shared surfaces. A fallback is allowed only for a Graph, Base or Commerce token that a host may not load, and it must equal the token. Values a host may supply are listed in `HOST_INPUTS` in that test.

Component guidance lives in `guide` beside each entry in `site/component-catalog.js`. Do not repeat it in another document. A published copy of this system, such as a Claude artifact, is a read-only projection: change this repository, then regenerate the copy.

Apply `agentic-status` with `data-intent` (`neutral`, `primary`, `info`, `success`, `warning`, `danger` or `example`) for a short status. Include the word; an icon is optional. Color alone does not carry the state.

Dropdowns and textboxes reuse the generated `agentic-form-control` utility; native fields opt in through `agentic-form-controls`. Shared geometry is 28px desktop and 48px on coarse pointers or viewports up to 768px, with 8px inline padding, a 6px radius and body typography. Focus color stays with the local theme; native select behavior, labels, validation and Graph menu behavior stay with their existing owners.

Opened dropdown menus also reuse the generated shared surface, option, hover, selected, focus and touch styles. Base owns the neutral menu behavior and native/React adapters; this registry adds no runtime dependency on Base.

Icon presentation uses the same shared profile: stroke width, control padding, pills, badge chips and text consume central roles. Consumer settings show these roles read-only; saved local appearance classes cannot replace the owner. Glyph scale and animation remain explicit user preferences.

[Toolbar](site/toolbar.css) owns the compact navigation surface, action states and sticky dock. Use an accessible name on the navigation element and the shared `agentic-toolbar-item` class for links and buttons. For an icon-only action, add `data-icon-only`, give the button an accessible name and put `agentic-icon` on its SVG. Use [the shared icon helpers](site/toolbar-icons.js) to create native buttons or apply the same button props and glyph classes in a component host. Place floating actions directly in the dock with `data-dock-edge="start"` or `"end"`. The toolbar stays centered when either action is hidden. A dock sits below an open FloatingPanel. Graph retains its canvas placement.

A dashboard card uses `.agentic-panel-card` for the shared panel border, radius, background, and padding. The selected card or row adds `.agentic-selection-outline`, which draws the shared 1px perimeter and reinforces the leading edge, and `data-agentic-selected="true"`. Its direct child `.agentic-selection-toolbar` is shown only while that surface is selected. A dashboard disclosure puts one `data-selection-target` on the `details` element, so a hit on the summary or the body selects that same disclosure.

MainPanel, FloatingPanel, BottomPanel, and Editor Workspace layout share one owner: [the panel stylesheet](site/floating-panel.css), [the shared UI profile](site/tokens/shared-ui-profile.json), [the panel-control runtime](site/toolbar-icons.js), and the candidate React API at `agentic-design-system/react/panels`. The profile owns panel dimensions, gap, surface colors, border, radius, and shadow. The runtime owns control roles, order, glyph and accessible-label rendering, action binding, and minimized visibility. The React adapter owns shared markup, keyboard behavior, and the panel shell contract; consumers provide content, view state, placement callbacks, and product actions. Consumers pin exact source revisions; competing panel variants and local visual or behavior overrides are forbidden. Base's current React shell location is migration residue, not a second owner; the clean cutover removes it and consumers import this API directly. Canvas OS consumes Graph's UI. See **Components → Editor workspace** in the registry for desktop and mobile previews.

The Agent Mission dashboard renderer owns the shell, overview cards and optional evidence sections. React hosts import `DashboardCanvasLayout`, `DashboardCardGrid` and `DashboardPrimitive` from `agentic-design-system/react/dashboard`. Native hosts call `createNativeDashboard(document)` from `agentic-design-system/dashboard` to obtain the same three renderers and pass text or DOM nodes as slots. Both use the shared profile and collection stylesheet.

Dashboard primitive props are native HTML attributes in the shared UI profile. Use `data-dashboard-primitive="heading"` on the semantic heading, `text` on body copy, and `divider` on hr. Use `container` with `data-columns="2|3|4"` inside an `agentic-dashboard-region`; it uses the same responsive grid as Mission cards. Disclosure is `DashboardPrimitive` kind `disclosure`: the same panel surface, header, and body as the floating panel, and the same toolbar height when minimized. Supply domain content, labels and state in the host. Do not restyle these roles in a consumer.

Four more `DashboardPrimitive` kinds present evidence. `metric` shows a title and a value with an optional unit and detail. `figure` frames a host-supplied chart and requires a title, `axes.x` and `axes.y` labels, and a `source`. `table` renders named `headers` and matching `rows` with the shared table styles and also requires a `source`. `note` sets a short remark apart with an optional accent. A missing metric or cell reads Unknown, and a figure, table or note with no content renders nothing.

The optional local column editor is enabled with `DESIGN_LAYOUT_ADMIN=1 npm run dev`. Its scoped credential is the owner-only file `~/.local/state/agentic-design-system/dashboard/admin-token` (override the directory with `DESIGN_LAYOUT_STATE_DIR`). Only read the key locally and paste it into the Commerce Admin edit-mode prompt. The static registry remains read-only. The loopback authoring service stores column counts separately and checks the expected revision before saving. Stop the service or restart without the opt-in to disable writes. Back up or restore the layout.json file with the service stopped.

Shared section mechanics are owned here: `agentic-design-system/sections` exports
`installPanelSections`, `setPanelSectionExpanded` and the immutable section contract.
Load `agentic-design-system/sections.css` with the shared UI profile. Native hosts
opt in existing `<details data-agentic-section>` with a direct `<summary>`. Install
once per DOM root and dispose when the root is retired; inserted sections are
enhanced without cloning inputs. Bulk controls use `data-agentic-sections-action`
(`expand`, `collapse`, `toggle`) and `aria-controls` naming their local group.

React hosts import `SettingsSectionHeader`, `CollapsibleSection`, `PanelDisclosure`,
`PanelScrollRegion`, `ExpandCollapseAllButton` and `useCollapsibleSectionGroup` from
`agentic-design-system/react/panels`. Product owners retain saved state/callbacks.
Collapsed sections mount lazily and retain opened children; disclosure children
always stay mounted. Action buttons are outside the expansion button. Sticky
headers use `--agentic-section-offset` for host chrome geometry; scroll regions
use `--agentic-scroll-block-size` only when the host has a bounded viewport. Do not
redeclare sticky, collapse or overflow behavior in consumer section variants.

Shared rich-text source owns Markdown command IDs, labels, syntax and selection transforms (`/markdown`), Markdown-it parser configuration (`/markdown/parser`), colour conversion/native palette (`/color`) and native/React controls (`/react/rich-text`). Load `/rich-text.css` with the shared UI profile. React mounts the native toolbar and palette; hosts retain source text, selection, product commands and overlay placement. Parser constructors and optional plugins are injected from the host's installed FOSS engine; no runtime network or reverse product import is used. Rich HTML renderers must preserve their existing sanitization boundary. Native fields use `attachMarkdownEditor`; dispose before retiring the field. Generic command callbacks never invoke providers.

Viewer surfaces use `agentic-design-system/viewer` or `/react/viewer` with `/viewer.css`. Activation updates editing semantics on the existing rendered element; it never reparses, replaces children, changes geometry or publishes source. Hosts own parsing, serialization and explicit dirty-edit commit/cancel callbacks. Read-only consumers set `editable: false`; Graph supplies its source-aware callbacks.

Collection surfaces load `agentic-design-system/collection-layout.css` with the shared UI profile. Apply `agentic-collection` to the container and `agentic-collection-item` to entries. Set `data-layout` to `list`, `card`, or `grid`. The stylesheet owns optional leading, preview, title, metadata, and trailing slots. Use `mountCollectionLayoutPicker` from `agentic-design-system/collection-layout` for the shared selector. Hosts supply names, item semantics, content, state, and callbacks. The Skills & Commands catalog loads this same stylesheet for its entries.

For pictures and clips, keep `data-layout="grid"` and add `data-content="media"` to the container and its items. The grid keeps its one track formula, gap and radius; only its inputs change, to upright tiles in up to six columns. Put the picture in `agentic-collection-preview`, the number in `agentic-collection-trailing`, and words for an entry without a picture in `agentic-collection-title`. Set `data-emphasis` to `strong` or `soft`. An opened entry takes a full row with `data-agentic-collection-detail`.

Clips preview by default. Add `<video data-agentic-preview data-src="…">` after the still picture and call `bindCollectionPreviews(collection)`. Clips are muted, load and play only while in view, and start paused when a person prefers less motion. Give people a control that calls `setPlaying`, and call `update` after the entries change. A clip that cannot play leaves its picture.

Do not start another grid in a host stylesheet. A host test can pass its CSS to `collectionStyleConflicts` and expect an empty list.

For tables, apply `agentic-table-frame` to the scroll container and `data-agentic-table-fit="container"` to the table. The grid fills the available width and scrolls within the frame when its columns need more room. Use `content` for a grid that follows its column widths. Hosts with resizable columns can supply their combined width through `--agentic-table-content-size` on the table. Omit it for intrinsic column sizing.

Use `agentic-table-head` on the original column header group. A bounded host can set `--agentic-table-frame-max-block-size`. Mark cells in a frozen leading column with `data-agentic-table-frozen="start"`. The host owns column widths and cell content.

For a bounded collection with a toolbar, use `agentic-collection-scrollport` with an `agentic-sticky-header agentic-collection-toolbar-header` and a sibling marked `data-agentic-collection-content`. For a collection embedded in an outer scrolling pane, mark its `agentic-sticky-header` with `data-agentic-collection-toolbar` and bind it through `bindStickyCollectionToolbar`. Table adapters use `createStickyTableHeader` with the table frame followed by its ancestor scroll candidates. The owner keeps the original rows aligned, samples one browser scroll timeline for eligible embedded stacks, releases at the table end, and shows one top border as the toolbar leaves the frame edge. Dispose both bindings when replacing the collection.

Standalone chrome can use `agentic-sticky-block-start` for the shared inset. Use `agentic-sticky-header` when the chrome also needs an opaque themed surface. Use `--agentic-panel-border` for adjoining surface edges.

### Actions, fields and feedback

An action is the one labelled button. Its tone says what it does: `default`, `primary` or `destructive`. `setActionBusy` marks work the button started; its label, size and focus stay, and more presses do nothing until the work ends. Icon-only controls stay with the toolbar.

A field joins one control to its label, hint and error. When someone submits the form, it shows the browser's own validation message in place of a bubble, moves focus to the first refused value and clears the message once the value is valid. A check that the host makes itself, for example with `checkValidity`, never shows a message here or takes the focus from someone who is typing. A message set with `setError` stays until the host clears it. A slider or progress bar in a field also shows its value. The refused outline belongs to the shared profile, so `aria-invalid="true"` looks the same on every shared field and dropdown.

Three kinds of feedback answer three questions. A notice is a lasting message beside the content it is about. `notify` reports something that happened elsewhere on the page. A region message stands in for content that is loading, missing or failed.

```js
import 'agentic-design-system/profile.css'
import 'agentic-design-system/field.css'
import 'agentic-design-system/feedback.css'
import { createField } from 'agentic-design-system/field'
import { notify } from 'agentic-design-system/feedback'

const email = createField({ label: 'Email', control: input, hint: 'We send one receipt.' })
email.setError('That address is already in use.')

notify({ id: 'export', message: 'Exporting the view…', busy: true })
notify({ id: 'export', intent: 'success', message: 'Exported the view.' })
```

Every page has one notification region, even when two bundles load this module. Reuse an ID to update a notification in place. Routine news leaves after six seconds, and waits while someone points at it, focuses it or has the page hidden. An error, work in progress, or news with an action stays until someone acts on it. While a modal dialog is open, the region moves into it. To keep notifications above fixed controls, set `--agentic-floating-panel-bottom-offset`.

React hosts import `ActionButton` from `/react/panels`, `Field` and `Switch` from `/react/field`, and `Notice`, `RegionMessage` and `Placeholder` from `/react/feedback`. `Field` passes its control props to a function, so spread them on the input. React hosts call the same `notify`.

For measured work use `<progress class="agentic-progress">` with an accessible name. Put `agentic-busy` on words that say what is happening; the ring is drawn beside them. Choices of one use `agentic-checkbox-group` with radio inputs, and a range input uses `agentic-slider`.

### Widget card

Canvas widgets, probe questions and media panels share one card. Native pages import `agentic-design-system/widget-card`, React pages import `agentic-design-system/react/widget-card`, and both use `/widget-card.css`. A card has a one-row header above a body. The body holds one slot, or a wide slot beside a narrow one with `data-columns="split"`. There are six layouts: `card`, `probe`, `choices`, `media`, `video` and `flow`. A product maps its own card types onto these and never draws another.

Put `agentic-widget-card`, `agentic-widget-card-body` and `agentic-widget-card-slot` on elements the product owns, because those carry its refs, position and events. The root sets no position, size or overflow, so a canvas can move and scale it. Add `data-surface="group"` to a card that holds other cards, and the canvas shows through it. `WidgetCardHeader`, `WidgetCardChoices` and `WidgetCardPreview` draw the rest. Set `--agentic-widget-card-padding` only on a card that the product scales. A host test can pass its CSS to `widgetCardStyleConflicts` and expect an empty list.

### Commands, menus and dialogs

An editor with many commands uses one ribbon. Call `mountCommandRibbon(host, { label, tabs, onCommand })` from `agentic-design-system/command-ribbon` and load `/command-ribbon.css`, `/toolbar.css`, `/floating-panel.css` and `/rich-text.css`. The ribbon reports a command and shows only the state that the host passes to `update`. It reuses the shared tab list, menu and palette. On a phone each group becomes one scrolling row.

`agentic-design-system/command-menu` opens commands under a button with `bindMenuButton`, or at the pointer with `bindContextMenu`. `agentic-design-system/dialog` opens a native dialog with `openDialog`, and asks for values with `openFormDialog`. A page that already contains its dialog passes it to `bindDialog`, which owns the frame, closing and the returning focus. React tables use `ColumnResizeHandle` from `/react/viewer`. `openColorPopover` in `agentic-design-system/color` puts the palette beside a button. `agentic-design-system/zoom-control` draws zoom buttons and a slider. `agentic-design-system/worksheet` adds the fill handle and filter buttons to a shared data table.

`agentic-design-system/document-review` reviews tracked changes in a document. `createReviewBar` steps through them and reports each decision, and the host changes the text. Put `data-agentic-change` on changed words and `agentic-document-page` on a page; both look the same in every product. React pages use `ReviewBar` from `/react/viewer`. A host sets `--agentic-document-page-width` only when its paper is not A4 or Letter.

`agentic-design-system/slide-deck` edits a slide deck. `createSlideBar` steps through the slides and reports each request to add, copy, move, hide or delete one, to change a setting or to save its notes, and the host changes the deck. Put `agentic-slide-stage` on a slide's frame. `data-agentic-slide-transition` plays how a slide enters, and `data-agentic-step-effect` how a click step enters; neither moves for people who ask for less motion. `createSlideShow` presents the deck over the whole page or screen, by keys, by click or by time, and the host draws each slide and step. React pages use `SlideBar` from `/react/viewer`.

Each of these mechanisms has one implementation. `scripts/single-owner.test.mjs` names the owner of each one and fails when another file repeats it. Extend the owner when something is missing.

### Usage notes

Use the shared trigger for short guidance. Supply a descriptive name and either plain text or a list of text and inline code. The component controls the icon, panel, focus and dismissal. Removing the trigger closes the panel.

To document an API, add `points` as `[term, text]` pairs, `usage` as text with inline code, and `properties` as `[prop, type, notes]` rows. All of them are text, never markup.

An open note carries `data-selection-target="usage-notes.<name>"`. It sits on the shared menu layer, below the browser's top layer, so an annotation overlay can cover it and pick its contents. Clicks that an annotation tool handles leave it open.

```js
import 'agentic-design-system/profile.css'
import 'agentic-design-system/toolbar.css'
import 'agentic-design-system/usage-notes.css'
import { createUsageNotes } from 'agentic-design-system/usage-notes'

cell.append(createUsageNotes({ name: 'Panel fill', content: ['Uses ', { code: 'panel-bg' }, '.'] }))
```

React consumers import `UsageNotes` from `agentic-design-system/react/usage-notes` with the same props. The adapter loads the styles. The native entry also exports `createUsageNotesIcon()` for a decorative legend. Use an exact release pin that includes these exports.
