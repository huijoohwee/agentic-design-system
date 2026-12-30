import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { dashboardLayoutCss } from "./dashboard-layout-css.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const profilePath = resolve(root, "site/tokens/shared-ui-profile.json");
const outputPath = resolve(root, "site/vendor/shared-ui-profile.css");
const typographyPath = resolve(root, "site/vendor/typography.css");
const TOKEN_KEY = /^[a-z][a-z0-9.-]{0,95}$/u;
const CSS_VAR = /^--agentic-[a-z0-9-]{1,64}$/u;
const DIMENSION = /^(?:0|[0-9]+(?:\.[0-9]+)?)(?:px|rem|em)$/u;
const RESPONSIVE_DIMENSION = /^(?:0|[0-9]+(?:\.[0-9]+)?)(?:px|rem|em|vw|vh|dvh|%)$/u;
const BORDER = /^(?:var\(--agentic-control-border-width\) solid var\(--agentic-theme-control-border\)|var\(--agentic-control-border-width\) solid var\(--agentic-panel-border-color\))$/u;
// Overlays prefer the shadow their host's theme registers, then the shared default.
const SHADOWS = new Map([
  ["surface.toolbar.shadow", /^0 1px 2px rgb\(0 0 0 \/ \.04\)$/u],
  ["surface.overlay.shadow", /^var\(--agentic-base-shadow-overlay, var\(--agentic-theme-shadow-overlay, 0 8px 24px rgb\(0 0 0 \/ \.12\)\)\)$/u],
]);
const DURATION = /^[1-9][0-9]{1,4}ms$/u;
const REFERENCE = /^var\((--agentic-[a-z0-9-]{1,64})\)$/u;
// Closed inventory: CSS values are validated before projection.
const channel = String.raw`(?:0|[1-9][0-9]{0,2})(?:\.[0-9]+)?`;
const oklch = String.raw`oklch\(${channel}% ${channel} ${channel}(?: / 0\.[0-9]+)?\)`;
const color = String.raw`(?:${oklch}|#[a-f0-9]{6}|rgb\(${channel} ${channel} ${channel}(?: / 0\.[0-9]+)?\))`;
const THEMED_COLOR = new RegExp(String.raw`^light-dark\(${color}, ${color}\)$`, "iu");
const panelThemeRoles = new Map([
  ["surface.panel.background", "--agentic-theme-panel-bg"],
  ["surface.panel.foreground", "--agentic-theme-text-primary"],
  ["surface.panel.border-color", "--agentic-theme-border"],
]);

function validThemedColor(key, value) {
  const role = panelThemeRoles.get(key);
  if (!role) return THEMED_COLOR.test(value);
  const prefix = `var(${role}, `;
  return value.startsWith(prefix) && value.endsWith(")") && THEMED_COLOR.test(value.slice(prefix.length, -1));
}
const EXPECTED = Object.freeze([
  ["icon.size.compact", "--agentic-icon-size-compact", "dimension"],
  ["icon.size.default", "--agentic-icon-size-default", "dimension"],
  ["icon.stroke-width", "--agentic-icon-stroke-width", "number"],
  ["surface.row-height", "--agentic-row-height", "dimension"],
  ["surface.row-height-touch", "--agentic-row-height-touch", "dimension"],
  ["typography.body.size", "--agentic-font-size-body", "dimension"],
  ["typography.body.line-height", "--agentic-line-height-body", "dimension"],
  ["typography.family.sans", "--agentic-font-sans", "font-family"],
  ["typography.family.mono", "--agentic-font-mono", "font-family"],
  ["typography.heading.weight", "--agentic-heading-weight", "number"],
  ["layout.ktv.columns", "--agentic-ktv-columns", "grid-template"],
  ["layout.ktv.columns-narrow", "--agentic-ktv-columns-narrow", "grid-template"],
  ["layout.ktv.stack-breakpoint", "--agentic-ktv-stack-breakpoint", "dimension"],
  ["layout.panel.width", "--agentic-panel-width", "dimension"],
  ["layout.ktv.panel-width", "--agentic-ktv-panel-width", "reference"],
  ["layout.panel.main-width", "--agentic-panel-main-width", "responsive-dimension"],
  ["layout.panel.main-width-mobile", "--agentic-panel-main-width-mobile", "responsive-dimension"],
  ["layout.panel.main-max-width", "--agentic-panel-main-max-width", "dimension"],
  ["layout.panel.main-height", "--agentic-panel-main-height", "responsive-dimension"],
  ["layout.panel.main-height-mobile", "--agentic-panel-main-height-mobile", "responsive-dimension"],
  ["layout.panel.main-max-height", "--agentic-panel-main-max-height", "dimension"],
  ["layout.panel.bottom-height", "--agentic-panel-bottom-height", "dimension"],
  ["layout.panel.gap", "--agentic-panel-gap", "dimension"],
  ["layout.toolbar.overlay-layer", "--agentic-toolbar-overlay-layer", "number"],
  ["surface.toolbar.shadow", "--agentic-toolbar-shadow", "shadow"],
  ["surface.overlay.shadow", "--agentic-overlay-shadow", "shadow"],
  ["surface.panel.background", "--agentic-panel-background", "themed-color"],
  ["surface.panel.foreground", "--agentic-panel-foreground", "themed-color"],
  ["surface.panel.border-color", "--agentic-panel-border-color", "themed-color"],
  ["surface.panel.border", "--agentic-panel-border", "border"],
  ["surface.panel.radius", "--agentic-panel-radius", "dimension"],
  ["layout.floating-panel.radius", "--agentic-floating-panel-radius", "reference"],
  ["control.height", "--agentic-control-height", "dimension"],
  ["control.height-touch", "--agentic-control-height-touch", "dimension"],
  ["control.padding-inline", "--agentic-control-padding-inline", "dimension"],
  ["control.padding-block", "--agentic-control-padding-block", "dimension"],
  ["control.radius", "--agentic-control-radius", "dimension"],
  ["control.border-width", "--agentic-control-border-width", "dimension"],
  ["control.border", "--agentic-control-border", "border"],
  ["control.focus-width", "--agentic-control-focus-width", "dimension"],
  ["control.focus-offset", "--agentic-control-focus-offset", "dimension"],
  ["menu.min-width", "--agentic-menu-min-width", "dimension"],
  ["menu.edge-gap", "--agentic-menu-edge-gap", "dimension"],
  ["menu.padding", "--agentic-menu-padding", "dimension"],
  ["menu.gap", "--agentic-menu-gap", "dimension"],
  ["control.active-border-color", "--agentic-control-active-border-color", "themed-color"],
  ["control.selected.foreground", "--agentic-control-selected-foreground", "themed-color"],
  ["control.hover.background", "--agentic-control-hover-background", "themed-color"],
  ["control.selected.background", "--agentic-control-selected-background", "themed-color"],
  ["dashboard.card-gap", "--agentic-dashboard-card-gap", "dimension"],
  ["dashboard.section-gap", "--agentic-dashboard-section-gap", "dimension"],
  ["dashboard.inset", "--agentic-dashboard-inset", "dimension"],
  ["dashboard.max-width", "--agentic-dashboard-max-width", "dimension"],
  ["dashboard.hero-height", "--agentic-dashboard-hero-height", "dimension"],
  ["dashboard.hero-height-wide", "--agentic-dashboard-hero-height-wide", "dimension"],
  ["dashboard.breakpoint.medium", "--agentic-dashboard-breakpoint-medium", "dimension"],
  ["dashboard.breakpoint.wide", "--agentic-dashboard-breakpoint-wide", "dimension"],
  ["dashboard.primary", "--agentic-dashboard-primary", "themed-color"],
  ["dashboard.secondary", "--agentic-dashboard-secondary", "themed-color"],
  ["dashboard.success", "--agentic-dashboard-success", "themed-color"],
  ["dashboard.warning", "--agentic-dashboard-warning", "themed-color"],
  ["dashboard.danger", "--agentic-dashboard-danger", "themed-color"],
  ["dashboard.neutral", "--agentic-dashboard-neutral", "themed-color"],
  ["dashboard.orange", "--agentic-dashboard-orange", "themed-color"],
  ["dashboard.pink", "--agentic-dashboard-pink", "themed-color"],
  ["hover.panel.background", "--agentic-hover-panel-background", "themed-color"],
  ["hover.text.color", "--agentic-hover-text-color", "themed-color"],
  ["hover.label.color", "--agentic-hover-label-color", "themed-color"],
  ["hover.width.default", "--agentic-hover-width-default", "dimension"],
  ["hover.width.label", "--agentic-hover-width-label", "dimension"],
  ["hover.anchor-gap", "--agentic-hover-anchor-gap", "dimension"],
  ["hover.edge-gap", "--agentic-hover-edge-gap", "dimension"],
  ["hover.padding.inline", "--agentic-hover-padding-inline", "dimension"],
  ["hover.padding.block", "--agentic-hover-padding-block", "dimension"],
  ["hover.radius", "--agentic-hover-radius", "dimension"],
  ["hover.typography.size", "--agentic-hover-font-size", "dimension"],
  ["hover.typography.line-height", "--agentic-hover-line-height", "dimension"],
  ["hover.key.max-width", "--agentic-hover-key-max-width", "dimension"],
  ["hover.expanded.max-height", "--agentic-hover-expanded-max-height", "dimension"],
  ["hover.layer", "--agentic-hover-layer", "layer"],
  ["text.subtle", "--agentic-text-subtle", "themed-color"],
  ["theme.danger", "--agentic-theme-danger", "themed-color"],
  ["theme.control-border", "--agentic-theme-control-border", "themed-color"],
  ["control.focus", "--agentic-control-focus", "reference"],
  ["control.track.background", "--agentic-control-track", "themed-color"],
  ["control.track.size", "--agentic-control-track-size", "dimension"],
  ["action.solid.background", "--agentic-action-solid", "themed-color"],
  ["action.solid.foreground", "--agentic-on-action-solid", "themed-color"],
  ["action.solid.hover", "--agentic-action-solid-hover", "themed-color"],
  ["intent.primary.text", "--agentic-intent-primary-text", "themed-color"],
  ["intent.primary.bg", "--agentic-intent-primary-bg", "themed-color"],
  ["intent.primary.border", "--agentic-intent-primary-border", "themed-color"],
  ["intent.success.text", "--agentic-intent-success-text", "themed-color"],
  ["intent.success.bg", "--agentic-intent-success-bg", "themed-color"],
  ["intent.success.border", "--agentic-intent-success-border", "themed-color"],
  ["intent.info.text", "--agentic-intent-info-text", "themed-color"],
  ["intent.info.bg", "--agentic-intent-info-bg", "themed-color"],
  ["intent.info.border", "--agentic-intent-info-border", "themed-color"],
  ["intent.example.text", "--agentic-intent-example-text", "themed-color"],
  ["intent.example.bg", "--agentic-intent-example-bg", "themed-color"],
  ["intent.example.border", "--agentic-intent-example-border", "themed-color"],
  ["intent.neutral.text", "--agentic-intent-neutral-text", "themed-color"],
  ["intent.neutral.bg", "--agentic-intent-neutral-bg", "themed-color"],
  ["intent.neutral.border", "--agentic-intent-neutral-border", "themed-color"],
  ["intent.warning.text", "--agentic-intent-warning-text", "themed-color"],
  ["intent.warning.bg", "--agentic-intent-warning-bg", "themed-color"],
  ["intent.warning.border", "--agentic-intent-warning-border", "themed-color"],
  ["intent.danger.text", "--agentic-intent-danger-text", "themed-color"],
  ["intent.danger.bg", "--agentic-intent-danger-bg", "themed-color"],
  ["intent.danger.border", "--agentic-intent-danger-border", "themed-color"],
  ["status.lilac.text", "--agentic-status-lilac-text", "themed-color"],
  ["status.lilac.bg", "--agentic-status-lilac-bg", "themed-color"],
  ["status.lilac.border", "--agentic-status-lilac-border", "themed-color"],
  ["status.pink.text", "--agentic-status-pink-text", "themed-color"],
  ["status.pink.bg", "--agentic-status-pink-bg", "themed-color"],
  ["status.pink.border", "--agentic-status-pink-border", "themed-color"],
  ["status.orange.text", "--agentic-status-orange-text", "themed-color"],
  ["status.orange.bg", "--agentic-status-orange-bg", "themed-color"],
  ["status.orange.border", "--agentic-status-orange-border", "themed-color"],
  ["layout.floating-panel.layer", "--agentic-floating-panel-layer", "layer"],
  ["menu.layer", "--agentic-menu-layer", "layer"],
  ["motion.busy.duration", "--agentic-motion-busy-duration", "duration"]
]);
const intentInputs = (id, state) => `:is(.agentic-status, .agentic-notice)${state} { --agentic-intent-text: var(--agentic-intent-${id}-text); --agentic-intent-bg: var(--agentic-intent-${id}-bg); --agentic-intent-border: var(--agentic-intent-${id}-border); }`;
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const fail = message => { throw new Error(`Invalid shared UI profile: ${message}`); };

function exactKeys(value, keys, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || Object.keys(value).sort().join(",") !== [...keys].sort().join(",")) fail(`${label} fields`);
}

export function validateSharedUiProfile(source) {
  const profile = JSON.parse(source);
  exactKeys(profile, ["schema", "id", "version", "status", "scope", "tokens"], "root");
  if (profile.schema !== "agentic-design-system/shared-ui-profile/v1" || profile.id !== "shared-ui"
    || profile.version !== "0.18.0" || profile.status !== "candidate") fail("identity");
  exactKeys(profile.scope, ["repository", "surfaces"], "scope");
  if (profile.scope.repository !== "github.com/huijoohwee/agentic-design-system"
    || JSON.stringify(profile.scope.surfaces) !== JSON.stringify(["shared-interface"])) fail("scope");
  if (!Array.isArray(profile.tokens) || profile.tokens.length !== EXPECTED.length
    || JSON.stringify(profile.tokens.map(token => [token?.key, token?.cssVar, token?.type])) !== JSON.stringify(EXPECTED)) fail("token inventory or order");
  const keys = new Set();
  const variables = new Set();
  for (const token of profile.tokens) {
    exactKeys(token, ["key", "cssVar", "type", "value"], token.key ?? "token");
    if (!TOKEN_KEY.test(token.key ?? "") || !CSS_VAR.test(token.cssVar ?? "")
      || (typeof token.value !== "string" || token.value.length > 256
        || token.type === "dimension" && !DIMENSION.test(token.value)
        || token.type === "responsive-dimension" && !RESPONSIVE_DIMENSION.test(token.value)
        || token.type === "layer" && (!/^[0-9]{1,10}$/u.test(token.value) || Number(token.value) > 2147483647)
        || token.type === "number" && (!/^[0-9]+(?:\.[0-9]+)?$/u.test(token.value) || Number(token.value) < 0.5 || Number(token.value) > 10000)
        || token.type === "border" && !BORDER.test(token.value)
        || token.type === "shadow" && !SHADOWS.get(token.key)?.test(token.value)
        || token.type === "duration" && !DURATION.test(token.value)
        || token.type === "themed-color" && !validThemedColor(token.key, token.value)
        || token.type === "reference" && !variables.has(REFERENCE.exec(token.value)?.[1])
        || token.type === "font-family" && !/^[A-Za-z0-9 ,._-]+$/u.test(token.value)
        || token.type === "grid-template" && (!/^[A-Za-z0-9()., %-]+$/u.test(token.value) || /url|expression|\b(?:auto|none)\b/iu.test(token.value))) || keys.has(token.key) || variables.has(token.cssVar)) fail(`invalid token ${token.key ?? ""}`);
    keys.add(token.key);
    variables.add(token.cssVar);
  }

  return profile;
}

export function renderTypographyCss(profile) {
  // Standalone surfaces use the same validated defaults without redeclaring the tokens.
  const font = key => {
    const { cssVar, value } = profile.tokens.find(token => token.key === 'typography.' + key);
    return `var(${cssVar}, ${value})`;
  };
  const label = ':where(dt), .agentic-fact-label';
  const data = '[data-agentic-typography] :where(dd, code, pre, samp, kbd, time)';
  return `:where([data-agentic-typography]) {
  font: ${font('body.size')}/${font('body.line-height')} ${font('family.sans')};
}
${label} {
  font-family: ${font('family.sans')}; font-weight: normal;
}
.agentic-mono, .agentic-mono-detail, ${data} {
  font-family: ${font('family.mono')}; font-variant-numeric: tabular-nums;
}
${label}, .agentic-text-detail, .agentic-mono-detail, ${data},
.agentic-dashboard-eyebrow, .agentic-dashboard-description, .agentic-dashboard-detail {
  font-size: var(--agentic-theme-text-xs, 0.75rem); line-height: var(--agentic-theme-text-xs-line, 1rem);
}
`;
}

export function renderSharedUiCss(profile, sourceRevision, profileDigest) {
  if (!/^[a-f0-9]{40}$/u.test(sourceRevision ?? "") || !/^[a-f0-9]{64}$/u.test(profileDigest ?? "")) fail("projection binding");
  const selected = ':is(.agentic-control-selected, .agentic-toggle-group > button[aria-pressed="true"])';
  const activeCell = '.agentic-grid-cell[role="gridcell"][aria-selected="true"][tabindex="0"]';
  const annotationTarget = '[data-agentic-annotation-target="true"]';
  const declarations = profile.tokens.map(token => `  ${token.cssVar}: ${token.value};`);
  const borderWidth = profile.tokens.find(token => token.key === "control.border-width").value;
  const input = 'input:not([type="hidden"], [type="file"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="button"], [type="submit"], [type="reset"], [type="image"], [hidden], .sr-only, .agentic-visually-hidden, .file-input)';
  const nativeField = `:is(:is(.agentic-form-controls, .agentic-field) :where(${input}, select, textarea), .agentic-input-controls :where(${input}, select))`;
  const selectedMenuOption = '.agentic-menu-option:is([aria-checked="true"], [aria-selected="true"], [data-selected="true"], .agentic-menu-selected)';
  const field = `.agentic-form-control, ${nativeField}, .agentic-select-trigger`;
  const focusedControl = `:is(${field}, .agentic-control-edge, .agentic-menu :where(button[aria-pressed]), .agentic-menu-option):focus-visible`;
  return `/* Generated from agentic-design-system@${sourceRevision}; profile sha256 ${profileDigest}. Do not edit. */
${renderTypographyCss(profile)}:root, :host {
${declarations.join("\n")}
}
.agentic-toggle-group {
  box-sizing: border-box; display: inline-flex; align-items: stretch;
  min-inline-size: 0; max-inline-size: 100%; block-size: var(--agentic-control-height); overflow-x: auto;
  scrollbar-width: none; border: var(--agentic-panel-control-border, var(--agentic-control-border));
  border-radius: var(--agentic-control-radius); background: var(--agentic-panel-background);
  color: var(--agentic-panel-foreground);
  font: 500 var(--agentic-theme-text-xs, .75rem)/var(--agentic-theme-text-xs-line, 1rem) var(--agentic-font-sans);
}
.agentic-toggle-group > button {
  display: inline-flex; flex: none; align-items: center; justify-content: center; gap: var(--agentic-control-padding-block);
  margin: 0; padding: 0 var(--agentic-control-padding-inline); border: 0; border-radius: 0;
  background: transparent; color: inherit; font: inherit; white-space: nowrap; cursor: pointer;
}
.agentic-toggle-group > button:where(:enabled:hover) { background: var(--agentic-control-hover-background); }
${selected} { color: var(--agentic-control-selected-foreground); background-color: var(--agentic-control-selected-background); }
.agentic-selection-outline {
  outline: ${borderWidth} solid var(--agentic-control-selected-foreground);
  outline-offset: 0;
  border-inline-start-color: var(--agentic-control-selected-foreground);
}
${activeCell} { position: relative; }
${activeCell}::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  border: var(--agentic-control-focus-width) solid var(--agentic-control-selected-foreground);
}
${annotationTarget} {
  outline: var(--agentic-control-focus-width) solid var(--agentic-control-selected-foreground);
  outline-offset: var(--agentic-control-focus-offset);
}
/* A reference label and its target use the same slot. Line patterns also work without color. */
[data-agentic-reference="1"] { --agentic-reference-color: var(--agentic-dashboard-primary); --agentic-reference-line: solid; }
[data-agentic-reference="2"] { --agentic-reference-color: var(--agentic-dashboard-secondary); --agentic-reference-line: dashed; }
[data-agentic-reference="3"] { --agentic-reference-color: var(--agentic-dashboard-success); --agentic-reference-line: dotted; }
.agentic-reference-list:not([hidden]) {
  display: flex; flex-wrap: wrap; gap: var(--agentic-control-padding-inline); align-items: baseline;
}
.agentic-reference-label[data-agentic-reference] {
  color: var(--agentic-reference-color); font: inherit; font-weight: 600;
  border-block-end: var(--agentic-control-focus-width) var(--agentic-reference-line) currentColor;
}
.agentic-grid-cell[data-agentic-reference] { position: relative; }
.agentic-grid-cell[data-agentic-reference]::before {
  content: ""; position: absolute; inset: var(--agentic-control-focus-width); pointer-events: none;
  border: var(--agentic-control-focus-width) var(--agentic-reference-line) var(--agentic-reference-color);
}
.agentic-toggle-group > button:focus-visible { outline: var(--agentic-control-focus-width) solid var(--agentic-control-focus); outline-offset: calc(-1 * var(--agentic-control-focus-width)); }
.agentic-toggle-group > button:disabled { opacity: .5; cursor: not-allowed; }
@media (forced-colors: active) {
  :root, :host { --agentic-control-active-border-color: Highlight; }
  ${selected} { color: HighlightText; background: Highlight; forced-color-adjust: none; }
  .agentic-selection-outline { outline-color: Highlight; border-inline-start-color: Highlight; }
  ${activeCell}::after { border-color: currentColor; }
  ${annotationTarget} { outline-color: Highlight; }
  .agentic-reference-label[data-agentic-reference], .agentic-grid-cell[data-agentic-reference]::before { --agentic-reference-color: CanvasText; }
  ${activeCell}[data-agentic-reference]::before { --agentic-reference-color: HighlightText; }
}
.agentic-checkbox-group {
  display: inline-flex; align-items: center; gap: var(--agentic-control-padding-block);
  min-inline-size: 0; max-inline-size: 100%; overflow-x: auto;
  margin: 0; padding: 0; border: 0;
  font: var(--agentic-font-size-body)/var(--agentic-line-height-body) var(--agentic-font-sans);
}
.agentic-checkbox-group > label {
  display: inline-flex; flex: none; align-items: center; gap: var(--agentic-control-padding-block);
  box-sizing: border-box; min-block-size: var(--agentic-control-height); padding-inline: var(--agentic-control-padding-block);
  margin: 0; white-space: nowrap; font: inherit; cursor: pointer;
}
.agentic-checkbox-group > label:has(:disabled) { opacity: .5; cursor: not-allowed; }
.agentic-checkbox-group > label > input:is([type="checkbox"], [type="radio"]):not([role="switch"]) {
  flex: none; inline-size: var(--agentic-icon-size-default); block-size: var(--agentic-icon-size-default);
  min-inline-size: 0; min-block-size: 0; margin: 0; padding: 0; cursor: inherit;
}
.agentic-panel-section { box-sizing: border-box; min-inline-size: 0; max-inline-size: 100%; padding-inline: calc(var(--agentic-control-padding-inline) + var(--agentic-control-padding-block)); }
.agentic-panel-section-header { box-sizing: border-box; display: flex; min-inline-size: 0; max-inline-size: 100%; min-block-size: var(--agentic-row-height); align-items: center; justify-content: space-between; gap: var(--agentic-control-padding-block); padding-inline: var(--agentic-control-padding-inline); font: var(--agentic-font-size-body)/var(--agentic-line-height-body) var(--agentic-font-sans); }
.agentic-panel-section-title { min-inline-size: 0; flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; font-weight: var(--agentic-heading-weight); }
.agentic-panel-section-actions { display: flex; flex: 0 0 auto; flex-wrap: wrap; align-items: center; justify-content: end; gap: var(--agentic-control-padding-block); }
.agentic-panel-section-body { min-inline-size: 0; max-inline-size: 100%; padding-inline: calc(var(--agentic-control-padding-inline) + var(--agentic-control-padding-block)); padding-block: var(--agentic-control-padding-inline); }
.agentic-panel-section :is(.agentic-panel-section, .agentic-panel-section-body) { padding-inline: 0; }
.agentic-panel-section-body > :not([hidden]) ~ :not([hidden]) { margin-block-start: var(--agentic-control-padding-inline); }
.agentic-ktv-container { min-inline-size: 0; inline-size: 100%; container: agentic-ktv / inline-size; }
.agentic-ktv-row { margin: 0; display: grid; grid-template-columns: var(--agentic-ktv-columns); gap: 0 var(--agentic-control-padding-inline); min-inline-size: 0; max-inline-size: 100%; inline-size: 100%; align-items: center; padding-block: var(--agentic-control-padding-block); font: var(--agentic-font-size-body)/var(--agentic-line-height-body) var(--agentic-font-sans); }
.agentic-ktv-row[data-align="start"] { align-items: start; }
.agentic-ktv-row > :is(dt, dd) { display: flex; align-items: center; min-inline-size: 0; max-inline-size: 100%; margin: 0; padding-inline: var(--agentic-control-padding-inline); overflow: hidden; }
.agentic-ktv-key { white-space: nowrap; text-overflow: ellipsis; }
.agentic-ktv-type { justify-content: center; }
.agentic-ktv-value { min-block-size: var(--agentic-control-height); justify-content: end; align-self: stretch; gap: var(--agentic-control-padding-block); }
.agentic-ktv-value > * { min-inline-size: 0; max-inline-size: 100%; }
.agentic-icon { display: block; flex: 0 0 auto; inline-size: var(--agentic-icon-size-default); block-size: var(--agentic-icon-size-default); stroke-width: var(--agentic-icon-stroke-width); }
.agentic-icon-compact { inline-size: var(--agentic-icon-size-compact); block-size: var(--agentic-icon-size-compact); }
.agentic-icon-color { color: var(--agentic-base-muted, var(--agentic-theme-text-secondary, CanvasText)); }
.agentic-icon-hover:is(:hover, :focus-visible) { background: var(--agentic-control-hover-background); }
.agentic-icon-padding { padding: var(--agentic-control-padding-block); }
.agentic-icon-pill, .agentic-icon-badge { display: inline-flex; align-items: center; justify-content: center; gap: var(--agentic-control-padding-block); min-inline-size: 0; max-inline-size: 100%; box-sizing: border-box; min-block-size: var(--agentic-control-height); padding: 0 var(--agentic-control-padding-inline); border: var(--agentic-panel-control-border, var(--agentic-control-border)); border-radius: var(--agentic-control-radius); white-space: nowrap; }
.agentic-icon-text, .agentic-icon-pill, .agentic-icon-badge { font: var(--agentic-font-size-body)/var(--agentic-line-height-body) var(--agentic-font-sans); }
/* One status, named in words. Color supports the word and never replaces it. */
.agentic-status { box-sizing: border-box; display: inline-flex; align-items: center; gap: var(--agentic-control-padding-block); min-block-size: 24px; padding-inline: var(--agentic-control-padding-inline); border: var(--agentic-control-border-width) solid var(--agentic-intent-border); border-radius: var(--agentic-control-radius); color: var(--agentic-intent-text); background: var(--agentic-intent-bg); font: 500 var(--agentic-theme-text-xs, .75rem)/var(--agentic-theme-text-xs-line, 1rem) var(--agentic-font-sans); white-space: nowrap; }
.agentic-status > .agentic-icon { inline-size: var(--agentic-icon-size-compact); block-size: var(--agentic-icon-size-compact); }
/* A status tag and a notice read these three inputs, so one intent looks the same in both. */
${intentInputs("neutral", "")}
${["primary", "success", "info", "example", "warning", "danger"].map(id => intentInputs(id, `[data-intent="${id}"]`)).join("\n")}
/* Work in progress. Always beside the words that say what is happening. */
.agentic-busy { display: inline-flex; align-items: center; gap: var(--agentic-control-padding-inline); min-inline-size: 0; }
:is(.agentic-busy, .agentic-action[aria-busy="true"])::before {
  content: ""; box-sizing: border-box; flex: none; inline-size: var(--agentic-icon-size-default); block-size: var(--agentic-icon-size-default);
  border: var(--agentic-control-focus-width) solid currentColor; border-block-start-color: transparent; border-radius: 50%;
  animation: agentic-busy var(--agentic-motion-busy-duration) linear infinite;
}
@keyframes agentic-busy { to { rotate: 1turn; } }
@media (forced-colors: active) { :is(.agentic-busy, .agentic-action[aria-busy="true"])::before { border-block-start-color: Canvas; } }
@media (prefers-reduced-motion: reduce) { :is(.agentic-busy, .agentic-action[aria-busy="true"])::before { animation: none; } }
/* Words and form values that are never drawn. Size rules for fields must not bring them back. */
.agentic-visually-hidden {
  position: absolute !important; inline-size: 1px !important; block-size: 1px !important; min-inline-size: 0 !important; min-block-size: 0 !important;
  margin: -1px !important; padding: 0 !important; border: 0 !important; overflow: hidden !important; clip-path: inset(50%) !important; white-space: nowrap !important;
}
@container agentic-ktv (width < ${profile.tokens.find(token => token.key === "layout.ktv.stack-breakpoint").value}) {
  .agentic-ktv-row { grid-template-columns: var(--agentic-ktv-columns-narrow); }
  .agentic-ktv-row > :last-child { grid-column: 1 / -1; }
}
${field} {
  box-sizing: border-box; min-inline-size: 0; max-inline-size: 100%;
  block-size: var(--agentic-control-height); min-block-size: var(--agentic-control-height);
  padding-block: 0; padding-inline: var(--agentic-control-padding-inline); border: var(--agentic-panel-control-border, var(--agentic-control-border)); border-radius: var(--agentic-control-radius);
  font-family: var(--agentic-font-sans); font-size: var(--agentic-font-size-body); line-height: var(--agentic-line-height-body);
}
/* Defaults for hosts without a reset. No specificity, so any host rule wins. */
:where(${field}) { color: var(--agentic-panel-foreground); background-color: var(--agentic-panel-background); }
:where(input, textarea)::placeholder { color: var(--agentic-text-subtle); opacity: 1; }
:where(input) { accent-color: var(--agentic-action-solid); }
/* A refused value. The doubled attribute outranks the focus rule, so the outline stays while someone corrects it. */
:is(${field})[aria-invalid="true"][aria-invalid="true"] { border-color: var(--agentic-theme-danger); outline-color: var(--agentic-theme-danger); }
.agentic-slider { inline-size: 100%; min-inline-size: 0; min-block-size: var(--agentic-control-height); margin: 0; padding: 0; cursor: pointer; }
.agentic-slider:focus-visible { outline: var(--agentic-control-focus-width) solid var(--agentic-control-focus); outline-offset: var(--agentic-control-focus-offset); border-radius: var(--agentic-control-radius); }
.agentic-slider:disabled { opacity: .5; cursor: not-allowed; }
[data-agentic-inline-editing] { position: relative; }
[data-agentic-inline-editing] > input.agentic-inline-editor {
  box-sizing: border-box; position: absolute; inset: var(--agentic-control-focus-width);
  inline-size: calc(100% - 2 * var(--agentic-control-focus-width)); block-size: calc(100% - 2 * var(--agentic-control-focus-width));
  min-inline-size: 0; min-block-size: 0; margin: 0; padding: 0 var(--agentic-control-padding-inline);
  border: 0; border-radius: 0; background: var(--agentic-panel-background); color: var(--agentic-panel-foreground);
  font: inherit; text-align: start;
}
[data-agentic-inline-editing] > input.agentic-inline-editor:focus {
  outline: var(--agentic-control-focus-width) solid var(--agentic-control-focus);
  outline-offset: calc(-1 * var(--agentic-control-focus-width));
}
textarea.agentic-form-control, :is(.agentic-form-controls, .agentic-field) :where(textarea) {
  block-size: auto; padding-block: var(--agentic-control-padding-block); resize: vertical;
}
.agentic-form-control:disabled, .agentic-form-control[aria-disabled="true"], ${nativeField}:disabled {
  opacity: .5; cursor: not-allowed;
}
select:not([multiple]):not([size]:not([size="1"])) {
  color: var(--agentic-base-text-primary, var(--agentic-panel-foreground));
  background-color: var(--agentic-base-surface, var(--agentic-panel-background));
  color-scheme: inherit;
}
select:not([multiple]):not([size]:not([size="1"])) option {
  color: var(--agentic-base-text-primary, var(--agentic-panel-foreground));
  background-color: var(--agentic-base-surface, var(--agentic-panel-background));
}
.agentic-menu {
  box-sizing: border-box; margin: 0; padding: var(--agentic-menu-padding); list-style: none;
  display: flex; flex-direction: column; gap: var(--agentic-menu-gap); min-inline-size: 0;
  color: var(--agentic-base-text-primary, var(--agentic-panel-foreground));
  background: var(--agentic-base-surface, var(--agentic-panel-background));
  border: var(--agentic-panel-control-border, var(--agentic-control-border));
  border-radius: var(--agentic-control-radius); box-shadow: var(--agentic-overlay-shadow);
  font: var(--agentic-font-size-body)/var(--agentic-line-height-body) var(--agentic-font-sans);
  max-block-size: calc(100dvh - var(--agentic-menu-edge-gap) - var(--agentic-menu-edge-gap));
  overflow: auto; overscroll-behavior: contain;
}
.agentic-menu > li, .agentic-menu-items > li { list-style: none; min-inline-size: 0; }
.agentic-menu-items { list-style: none; margin: 0; padding: 0; min-inline-size: 0; }
.agentic-menu-items:not([hidden]) { display: flex; flex-direction: column; gap: var(--agentic-menu-gap); }
.agentic-menu-section-children { padding-inline-start: calc(2 * var(--agentic-menu-padding)); }
.agentic-menu-option {
  box-sizing: border-box; display: flex; align-items: center; gap: var(--agentic-control-padding-inline);
  inline-size: 100%; block-size: auto; min-block-size: var(--agentic-control-height);
  padding-block: 0; text-align: start; cursor: pointer;
  border: var(--agentic-control-border-width) solid transparent; color: inherit; background: transparent;
}
.agentic-menu-option:is(:hover, :focus-visible) { background: var(--agentic-control-hover-background); }
${selectedMenuOption} {
  color: var(--agentic-control-selected-foreground); background: var(--agentic-control-selected-background);
}
.agentic-control-edge, .agentic-menu button[aria-pressed] {
  border-style: solid; border-width: var(--agentic-control-border-width);
}
${selectedMenuOption},
.agentic-menu button[aria-pressed="true"],
.agentic-control-edge:is([aria-current="page"], .agentic-control-selected),
${focusedControl} {
  border-color: var(--agentic-control-active-border-color);
}
${focusedControl} {
  outline: var(--agentic-control-border-width) solid var(--agentic-control-active-border-color);
  outline-offset: calc(-1 * var(--agentic-control-border-width)); box-shadow: none;
}
.agentic-menu-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-inline-size: 0; }
.agentic-menu-section-description {
  display: inline-flex; align-items: center; flex: none;
  padding-inline: var(--agentic-control-padding-block); border: var(--agentic-panel-control-border, var(--agentic-control-border));
  border-radius: var(--agentic-control-radius); color: var(--agentic-base-text-secondary, GrayText);
  font-size: var(--agentic-theme-text-xs, .75rem); line-height: var(--agentic-line-height-body);
}
.agentic-menu-mark { inline-size: var(--agentic-icon-size-default); flex: 0 0 auto; text-align: center; }
.agentic-select-source { display: none !important; }
.agentic-select-trigger { background: var(--agentic-base-surface, var(--agentic-panel-background)); color: var(--agentic-base-text-primary, var(--agentic-panel-foreground)); color-scheme: inherit; display: inline-flex; align-items: center; gap: var(--agentic-control-padding-inline); inline-size: 100%; text-align: start; }
.agentic-menu-popup { position: fixed; z-index: var(--agentic-menu-layer); }
${dashboardLayoutCss(profile)}
@media (pointer: coarse), (max-width: 768px) {
  :root, :host { --agentic-row-height: var(--agentic-row-height-touch); --agentic-control-height: var(--agentic-control-height-touch); }
}
`;

}

export function validateIconLibrary(source) {
  const library = JSON.parse(source);
  exactKeys(library, ["schema", "version", "owner", "source", "viewBox", "panelControls", "canvasTools", "webAppActions", "icons"], "icon library");
  if (library.schema !== "agentic-design-system/icon-library/v1" || library.version !== "1.8.0"
    || library.owner !== "github.com/huijoohwee/agentic-design-system" || library.viewBox !== "0 0 24 24") fail("icon identity");
  exactKeys(library.source, ["package", "version", "license", "licenseSha256"], "icon source");
  if (library.source.package !== "lucide-react" || library.source.version !== "0.562.0"
    || library.source.license !== "ISC AND MIT" || !/^[a-f0-9]{64}$/u.test(library.source.licenseSha256)) fail("icon rights");
  if (!library.icons || typeof library.icons !== "object" || Array.isArray(library.icons)
    || Object.keys(library.icons).length < 1 || Object.keys(library.icons).length > 128) fail("icon inventory");
  const geometries = new Set();
  for (const [name, nodes] of Object.entries(library.icons)) {
    if (!/^[A-Z][A-Za-z0-9]{0,47}$/u.test(name) || !Array.isArray(nodes) || !nodes.length || nodes.length > 32) fail("icon name/nodes");
    const geometry = JSON.stringify(nodes);
    if (geometries.has(geometry)) fail(`duplicate icon artwork: ${name}`);
    geometries.add(geometry);
    for (const node of nodes) {
      if (!Array.isArray(node) || node.length !== 2 || !["path", "line", "polyline", "polygon", "circle", "ellipse", "rect"].includes(node[0])) fail("icon node");
      if (!node[1] || typeof node[1] !== "object" || Array.isArray(node[1]) || !Object.keys(node[1]).length) fail("icon attributes");
      for (const [key, value] of Object.entries(node[1])) {
        if (!["d", "points", "x", "y", "x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "width", "height", "fill"].includes(key)
          || typeof value !== "string" || !value.length || value.length > 2048
          || !(key === "fill" ? /^(?:none|currentColor)$/u : key === "d" ? /^[MmLlHhVvCcSsQqTtAaZz0-9., +eE-]+$/u : /^[0-9., +eE-]+$/u).test(value)) fail(`unsafe icon attribute: ${name}.${key}`);
      }
    }
  }
  const panelControls = {
    search: { icon: "Search", label: "Search" }, pin: { icon: "Pin", label: "Pin" },
    apply: { icon: "Check", label: "Apply" }, reset: { icon: "RotateCcw", label: "Reset" },
    minimize: { icon: "Minimize2", label: "Minimize panel" }, restore: { icon: "Maximize2", label: "Restore panel" },
    close: { icon: "X", label: "Close" },
  };
  exactKeys(library.panelControls, Object.keys(panelControls), "panel controls");
  for (const [role, definition] of Object.entries(panelControls)) {
    exactKeys(library.panelControls[role], ["icon", "label"], `panel control ${role}`);
    if (JSON.stringify(library.panelControls[role]) !== JSON.stringify(definition)
      || !Object.hasOwn(library.icons, definition.icon)) fail(`panel control ownership: ${role}`);
  }
  exactKeys(library.canvasTools, ["select", "pan", "node", "edge", "subgraph"], "canvas tool roles");
  const shortcuts = new Set();
  for (const [role, tool] of Object.entries(library.canvasTools)) {
    exactKeys(tool, ["icon", "label", "hotkey"], `canvas tool ${role}`);
    if (!Object.hasOwn(library.icons, tool.icon) || !tool.label?.trim()
      || !/^[A-Z]$/u.test(tool.hotkey) || shortcuts.has(tool.hotkey)) fail(`invalid canvas tool: ${role}`);
    shortcuts.add(tool.hotkey);
  }
  const webAppActions = {
    share: { icon: "Share2", label: "Share" }, export: { icon: "Download", label: "Export" },
    openFile: { icon: "FileInput", label: "Open file" },
  };
  exactKeys(library.webAppActions, Object.keys(webAppActions), "web app actions");
  for (const [role, definition] of Object.entries(webAppActions)) {
    exactKeys(library.webAppActions[role], ["icon", "label"], `web app action ${role}`);
    if (JSON.stringify(library.webAppActions[role]) !== JSON.stringify(definition)
      || !Object.hasOwn(library.icons, definition.icon)) fail(`web app action ownership: ${role}`);
  }
  return library;
}

async function main() {
  validateIconLibrary(await readFile(resolve(root, "site/icons.json"), "utf8"));
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some(arg => !["--validate", "--check", "--write"].includes(arg))) fail("usage: node scripts/shared-ui-profile.mjs [--validate|--check|--write]");
  const bytes = await readFile(profilePath);
  const profile = validateSharedUiProfile(bytes.toString("utf8"));
  if (args[0] === "--validate") {
    console.log(`Shared UI profile valid: ${profile.tokens.length} canonical shared UI tokens.`);
    return;
  }
  const catalog = JSON.parse(await readFile(resolve(root, "site/catalog.json"), "utf8"));
  const ref = catalog.registry?.profiles?.find(item => item.id === profile.id);
  if (!ref || `sha256:${digest(bytes)}` !== ref.digest) fail("catalog source pin");
  const css = renderSharedUiCss(profile, ref.revision, digest(bytes));
  if (args[0] === "--check") {
    if (await readFile(typographyPath, "utf8") !== renderTypographyCss(profile)) fail("typography projection drift");
    const output = await readFile(outputPath, "utf8");
    if (output !== css || `sha256:${digest(Buffer.from(output))}` !== ref.projection?.digest) fail("generated projection drift");
    console.log(`Shared UI projection valid: ${profile.tokens.length} pinned shared UI tokens.`);
    return;
  }
  if (args[0] === "--write") {
    await writeFile(typographyPath, renderTypographyCss(profile), "utf8");
    await writeFile(outputPath, css, "utf8");
    console.log(`Shared UI projection written: ${profile.tokens.length} tokens; sha256:${digest(Buffer.from(css))}`);
    return;
  }
  process.stdout.write(css);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
}
