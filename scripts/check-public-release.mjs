import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderTypographyCss, validateIconLibrary } from "./design-system-icon-profile.mjs";
import { checkDesignRegistry } from "./design-registry.mjs";
import { prepareLocalDevHtml } from "./dev-csp.mjs";
import { contentSecurityPolicyHeaderName, validateContentSecurityPolicy } from 'agentic-os/content-security-policy';

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
execFileSync(process.execPath, ['--test', 'scripts/*.test.mjs'], { cwd: root, stdio: 'inherit' });
const expectedFiles = [
  "site/action.js", "site/action.css", "site/action.d.ts", "packages/react-panels/src/ActionButton.tsx", "scripts/action.test.mjs",
  "site/field.js", "site/field.css", "site/field.d.ts", "packages/react-field/src/index.tsx", "scripts/field.test.mjs",
  "site/feedback.js", "site/feedback.css", "site/feedback.d.ts", "packages/react-feedback/src/index.tsx", "scripts/feedback.test.mjs",
  "site/component-catalog.js", "scripts/component-catalog.test.mjs", "scripts/test-page.mjs",
  "site/widget-card.js", "site/widget-card.d.ts", "site/widget-card.css",
  "packages/react-widget-card/src/index.tsx", "scripts/widget-card.test.mjs",
  "site/dialog.js", "site/dialog.d.ts", "site/dialog-shell.js", "site/dialog-shell.d.ts", "site/command-menu.js", "site/command-menu.d.ts", "scripts/command-surfaces.test.mjs",
  "site/command-ribbon.js", "site/command-ribbon.d.ts", "site/command-ribbon.css", "site/zoom-control.js", "site/zoom-control.d.ts",
  "site/worksheet.js", "site/worksheet.d.ts", "site/worksheet.css",
  "site/document-review.js", "site/document-review.d.ts", "site/document-review.css", "packages/react-viewer/src/review-bar.tsx", "scripts/document-review.test.mjs",
  "site/slide-deck.js", "site/slide-deck.d.ts", "site/slide-deck.css", "packages/react-viewer/src/slide-bar.tsx", "scripts/slide-deck.test.mjs",
  "site/usage-notes.js", "site/usage-notes.css", "site/usage-notes.d.ts",
  "packages/react-usage-notes/src/index.tsx", "scripts/usage-notes.test.mjs",
  "site/source-explorer.js", "site/source-explorer.d.ts", "site/source-explorer.css", "scripts/source-explorer.test.mjs",
  "site/annotation-targets.js", "site/annotation-targets.d.ts",
  "site/dashboard-range.mjs", "site/dashboard-range.css", "site/dashboard-range.d.mts",
  "site/dashboard.mjs", "site/dashboard.d.mts", "packages/react-dashboard/src/index.ts", "scripts/dashboard-renderer.test.mjs",
  "site/transit-control.mjs", "site/transit-control.d.mts", "site/transit-control.css", "scripts/transit-control.test.mjs",
  "site/calendar.mjs", "site/calendar.d.mts", "site/calendar.css", "site/popover-surface.css", "scripts/calendar.test.mjs",
  "site/dropdown-menu.js", "site/dropdown-menu.d.ts", "site/native-select.js", "site/native-select.d.ts",
  "packages/react-dropdown/src/index.tsx", "scripts/dropdown.test.mjs",
  "site/panels.css", "site/skills-commands.js", "site/skills-commands.d.ts", "site/skills-commands.css",
  "site/floating-panel.js", "site/inline-editor.js", "site/inline-editor.d.ts",
  "site/viewer-surface.js", "site/viewer-surface.d.ts", "site/viewer-surface.css", "packages/react-viewer/src/document-blocks.tsx", "packages/react-viewer/src/index.tsx", "scripts/viewer-surface.test.mjs",
  "site/markdown.js", "site/markdown.d.ts", "site/markdown-parser.js", "site/markdown-parser.d.ts", "site/color.js", "site/color.d.ts", "site/rich-text.css", "packages/react-rich-text/src/index.tsx", "scripts/markdown.test.mjs",
  "site/document-outline.js", "site/document-outline.d.ts", "scripts/document-outline.test.mjs",
  ".agentic-os.json", ".mcp.json", ".claude-plugin/plugin.json",
  ".agentic-os/autonomous-merge",
  ".github/workflows/integration.yml",
  ".gitignore",
  "guides/floating-panel-contract.md",
  "LICENSE",
  "README.md",
  "package-lock.json",
  "package.json",
  "packages/react-panels/src/CanvasToolIcon.tsx",
  "packages/react-panels/src/DialogShell.tsx",
  "packages/react-panels/src/DesignIcon.tsx",
  "packages/react-panels/src/DisclosureChevron.tsx",
  "packages/react-panels/src/FloatingPanelCloseButton.tsx",
  "packages/react-panels/src/FloatingPanelShell.tsx",
  "packages/react-panels/src/FloatingPanelTabs.tsx",
  "packages/react-panels/src/PanelControlButton.tsx",
  "packages/react-panels/src/PanelControlGroup.tsx",
  "packages/react-panels/src/PanelMenuItem.tsx",
  "packages/react-panels/src/TreeControls.tsx",
  "packages/react-panels/src/design-system-runtime.d.ts",
  "packages/react-panels/src/index.ts",
  "packages/react-ktv/src/index.tsx",
  "packages/react-hover/src/index.tsx",
  "prd-tad-adr-mvp-gtm-agentic-design-system.md",
  "scripts/base-profile.mjs",
  "scripts/check-annotation-targets-browser.mjs",
  "scripts/check-public-release.mjs",
  "scripts/commerce-profile.mjs",
  "scripts/commerce-profile.test.mjs",
  "scripts/dashboard-layout-css.mjs", "scripts/dashboard-layout-service.mjs", "scripts/dashboard-layout-service.test.mjs",
  "scripts/design-registry.mjs",
  "scripts/design-system-icon-profile.mjs", "site/inline-chip.css",
  "scripts/dev-csp.mjs", "scripts/dev.mjs",
  "scripts/graph-profile.mjs",
  "scripts/panel-controls.test.mjs",
  "scripts/panel-menu-item.test.mjs",
  "scripts/react-panel-adapter.test.mjs",
  "scripts/key-type-value.test.mjs",
  "scripts/hover.test.mjs",
  "scripts/readable-tokens.test.mjs",
  "site/THIRD-PARTY-NOTICES.txt",
  "site/app.js", "site/theme.js", "site/token-catalog.js", "site/registry-previews.js", "scripts/single-owner.test.mjs",
  "site/catalog.json",
  "site/catalog.schema.json",
  "site/favicon.svg",
  "site/floating-panel.css", "site/toolbar.css", "site/toolbar-icons.js", "site/dashboard-columns.js",
  "site/index.html",
  "site/floating-panel-contract.d.ts",
  "site/icons.json",
  "site/ui-intent-palette.json",
  "site/map-panel.js", "site/map-panel.d.ts", "site/map-panel.css",
  "site/bottom-sheet.js", "site/bottom-sheet.d.ts", "scripts/bottom-sheet.test.mjs",
  "site/collection-layout.js", "site/collection-layout.d.ts", "site/collection-layout.css", "scripts/media-grid.test.mjs",
  "site/panel-section.js", "site/panel-section.d.ts", "site/panel-section.css",
  "packages/react-panels/src/PanelSection.tsx", "scripts/panel-section.test.mjs", "scripts/map-panel.test.mjs",
  "site/key-type-value.js", "site/key-type-value.d.ts",
  "site/hover.js", "site/hover.d.ts", "site/hover-text.js", "site/hover-text.d.ts", "site/hover.css",
  "site/registry.css",
  "site/graph-theme.css",
  "scripts/graph-profile-export.test.mjs",
  "site/registry-query.js",
  "site/sw.js",
  "site/tokens/base-profile.json",
  "site/tokens/commerce-profile.json",
  "site/tokens/graph-profile.json",
  "site/tokens/shared-ui-profile.json",
  "site/vendor/base-profile.css",
  "site/vendor/commerce-theme.css",
  "site/vendor/graph-profile.css",
  "site/vendor/shared-ui-profile.css",
  "site/vendor/typography.css",
  "site/dialog-shell.css",
].sort();
const prohibitedPaths = [
  "registry",
  "registry/owner-ledger.json",
  "site/review-inventory.json",
  "site/vendor/agentic-base-browser-data-view.manifest.json",
];
const secretPatterns = [
  /\bAKIA[0-9A-Z]{16}\b/u,
  /\bgh[pousr]_[A-Za-z0-9_]{30,}\b/u,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b/u,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u,
];

function fail(message) {
  throw new Error(message);
}

function verifyContentSecurityPolicy(indexHtml) {
  const headerName = contentSecurityPolicyHeaderName('enforce');
  const escapedHeaderName = headerName.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const meta = [...indexHtml.matchAll(new RegExp(`<meta\\s+http-equiv="${escapedHeaderName}"\\s+content="([^"]+)"\\s*>`, 'giu'))];
  if (meta.length !== 1) fail(`Static HTML must declare exactly one ${headerName}`);
  let policy;
  try { policy = validateContentSecurityPolicy(meta[0][1]); } catch {
    fail('Static CSP contains an empty, malformed, or duplicate directive');
  }
  const directives = new Map();
  for (const raw of policy.split(';')) {
    const [name, ...sources] = raw.trim().split(/\s+/u);
    const normalized = name?.toLowerCase();
    if (!normalized || !sources.length) fail('Static CSP contains an empty directive');
    directives.set(normalized, sources);
  }
  const inlineStyleHashes = [...indexHtml.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/giu)]
    .map(([, css]) => {
      const digest = createHash('sha256').update(css).digest('base64');
      return `'sha256-${digest}'`;
    });
  const hashes = [...new Set(inlineStyleHashes)];
  const required = new Map([
    ['default-src', ["'self'"]], ['connect-src', ["'self'"]], ['script-src', ["'self'"]],
    ['worker-src', ["'self'"]], ['style-src', ["'self'", ...hashes]],
    ['object-src', ["'none'"]], ['base-uri', ["'none'"]], ['form-action', ["'none'"]],
  ]);
  if (directives.size !== required.size) fail('Static CSP contains an unapproved or missing directive');
  for (const [name, sources] of required) {
    const actual = directives.get(name);
    if (!actual || JSON.stringify([...actual].sort()) !== JSON.stringify([...sources].sort())) {
      fail(`Static CSP directive drifted: ${name}`);
    }
  }
  if (/<[^>]+\sstyle\s*=/iu.test(indexHtml)) fail('Inline style attributes are not allowed');
}

async function assertFloatingPanelOwnerContract(indexHtml) {
  const triggerIdCount = [...indexHtml.matchAll(/\bid="floating-panel-preview-trigger"/gu)].length;
  const panelIdCount = [...indexHtml.matchAll(/\bid="panel-preview"/gu)].length;
  const triggerUsesSharedIcon = /<button\b(?=[^>]*\bid="floating-panel-preview-trigger")(?=[^>]*\bdata-icon-only)(?=[^>]*\baria-label="FloatingPanel")[^>]*>\s*<svg\b[^>]*data-agentic-design-icon="SlidersHorizontal"[^>]*><\/svg>\s*<\/button>/u.test(indexHtml);
  const tabKeys = [...indexHtml.matchAll(/data-panel-tab="([^"]+)"/gu)].map(([, key]) => key);
  const panelRuntime = await readFile(resolve(root, 'site/floating-panel.js'), 'utf8');
  if (triggerIdCount !== 1 || panelIdCount !== 1 || !triggerUsesSharedIcon
    || tabKeys.join(',') !== 'agent-tools,console,setup-guide' || /role="tablist"/u.test(indexHtml)
    || !panelRuntime.includes('updatePanelControlGroup(controls, { actions: { close } })')) {
    fail("FloatingPanel preview must supply its three tab contents to the shared native shell and controls");
  }

  const controlRuntime = await readFile(resolve(root, "site/toolbar-icons.js"), "utf8");
  const appRuntime = await readFile(resolve(root, "site/app.js"), "utf8");
  if (!controlRuntime.includes("export function applyPanelControl(button, control)")
    || !controlRuntime.includes("export function createPanelControlButton(control")
    || !controlRuntime.includes("export function hydratePanelControls(root")
    || !controlRuntime.includes("export function updatePanelControlButton(button, control")
    || !controlRuntime.includes("export function resolvePanelControlRoles({ actions = {}, minimized = false }")
    || !controlRuntime.includes("export function updatePanelControlGroup(group, {")
    || !controlRuntime.includes('const roles = Object.keys(definitions)')
    || !controlRuntime.includes('return roles.filter(control =>')
    || !controlRuntime.includes("if (typeof actions[control] !== 'function') return false")
    || !controlRuntime.includes("cache.get(currentRoles[index]) !== child")
    || !controlRuntime.includes("const PANEL_CONTROL_GROUP_CLASS = 'agentic-panel-control-group'")
    || !controlRuntime.includes("cannot override its canonical")
    || !controlRuntime.includes("cannot replace its existing semantic role")
    || !controlRuntime.includes("cannot apply consumer visual overrides")
    || !controlRuntime.includes("cannot contain consumer controls")
    || !appRuntime.includes("hydratePanelControls(document)")
    || !appRuntime.includes("mountFloatingPanel(document.querySelector(")
    || /aria-label="Close FloatingPanel"|title="Close FloatingPanel"/u.test(indexHtml)) {
    fail("Panel controls must get their icon and accessible name from one semantic role, without consumer overrides");
  }

  const panelCss = await readFile(resolve(root, "site/floating-panel.css"), "utf8");
  const sharedUiCss = await readFile(resolve(root, "site/vendor/shared-ui-profile.css"), "utf8");
  const typography = renderTypographyCss(JSON.parse(await readFile(resolve(root, "site/tokens/shared-ui-profile.json"), "utf8")));
  if (await readFile(resolve(root, "site/vendor/typography.css"), "utf8") !== typography ||
      sharedUiCss.split(typography).length !== 2) fail("Typography must match its single generated owner");
  if (!sharedUiCss.includes("--agentic-control-hover-background: light-dark(#fffbeb, rgb(251 191 36 / 0.16));")
    || !sharedUiCss.includes("--agentic-icon-size-default: 1rem;")
    || !sharedUiCss.includes("inline-size: var(--agentic-icon-size-default); block-size: var(--agentic-icon-size-default);")
    || !panelCss.includes("background: var(--agentic-control-hover-background);")
    || !panelCss.includes(".agentic-base-floating-panel .agentic-base-floating-panel-close:hover { background: var(--agentic-control-hover-background); }")
    || panelCss.includes("--kg-panel-action-bg-hover")
    || !panelCss.includes("box-shadow: none; transform: none; filter: none;")
    || !panelCss.includes(":is(.agentic-floating-panel-tab, .agentic-base-floating-panel-close):has(> .agentic-icon:only-child)")
    || /(?:inline-size|block-size|width|height):\s*(?:12|14|16|18|20|24|28|38|48)px\b/u.test(panelCss)) {
    fail("FloatingPanel icons and square close/tab controls must use the central icon and control tokens");
  }
  const toolbarCss = await readFile(resolve(root, "site/toolbar.css"), "utf8");
  if (!toolbarCss.includes(".agentic-toolbar-item:hover { background: var(--agentic-control-hover-background); }")
    || !toolbarCss.includes("border: var(--agentic-panel-border);")
    || !toolbarCss.includes("border-radius: var(--agentic-panel-radius);")
    || !toolbarCss.includes("box-shadow: var(--agentic-toolbar-shadow);")
    || !panelCss.includes("box-shadow: var(--agentic-toolbar-shadow);")
    || !panelCss.includes("min-block-size: var(--agentic-toolbar-height)")
    || sharedUiCss.includes("--agentic-panel-shadow:")
    || /--(?:agentic-base-hover|kg-panel-bg-hover|kg-panel-action-bg-hover)/u.test(sharedUiCss)) {
    fail("Shared controls must use one canonical hover-background token");
  }

  const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
  const reactPanels = await readFile(resolve(root, 'packages/react-panels/src/index.ts'), 'utf8');
  if (!reactPanels.includes("export { DialogShell, DialogActionButton, DesignIcon } from './DialogShell'"))
    fail('React panels must publish the shared dialog shell and icon-text actions');
  const toolbarOwner = 'site/toolbar.css';
  if (manifest.exports['./toolbar.css'] !== './' + toolbarOwner) fail('Toolbar export must resolve to its source');
  for (const [entry, path] of Object.entries({
    './dropdown': './site/dropdown-menu.js',
    './dropdown/native': './site/native-select.js',
    './react/dropdown': './packages/react-dropdown/src/index.tsx',
  })) {
    if (manifest.exports[entry]?.import !== path) fail('Shared dropdown export must resolve to its source: ' + entry);
  }
  const styleLinks = [...indexHtml.matchAll(/<link\b[^>]*>/gu)].map(([tag]) => tag);
  for (const href of ['./toolbar.css', './vendor/shared-ui-profile.css'])
    if (styleLinks.filter(tag => tag.includes('rel="stylesheet"') && tag.includes('href="' + href + '"')).length !== 1)
      fail('The registry must load exactly one stylesheet at ' + href);
  const panelImports = (await readFile(resolve(root, 'site/panels.css'), 'utf8')).split(/\r?\n/u);
  if (panelImports.filter(line => line.trim() === '@import "./toolbar.css";').length !== 1)
    fail('The complete panel stylesheet must import the same toolbar owner once');
  const ownedToolbar = /\.agentic-toolbar(?:-(?:dock|item|overlay-layer|status))?(?![\w-])/u;
  for (const path of expectedFiles.filter(file => file.endsWith('.css') && file !== toolbarOwner)) {
    const css = (await readFile(resolve(root, path), 'utf8')).replace(/\/\*[\s\S]*?\*\//gu, '');
    if (ownedToolbar.test(css)) fail(path + ' redefines the shared toolbar outside its stylesheet');
  }
  const duplicatePanelRule = /\.(?:agentic-panel-(?:surface|header|body|main|bottom)(?:-[a-z0-9-]+)?|agentic-base-floating-panel(?:-[a-z0-9-]+)?|agentic-floating-panel-(?:tabs|tab|title|body|dock))\b/iu;
  for (const path of expectedFiles.filter(file => file.endsWith(".css") && file !== "site/floating-panel.css")) {
    const stylesheet = await readFile(resolve(root, path), "utf8");
    if (duplicatePanelRule.test(stylesheet)) fail(`${path} duplicates the central FloatingPanel stylesheet owner`);
  }
}

function assertCspFailClosedFixtures() {
  const policy = "default-src 'self'; connect-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
  verifyContentSecurityPolicy(`<meta http-equiv="Content-Security-Policy" content="${policy}">`);
  const mustReject = (html, label) => {
    try { verifyContentSecurityPolicy(html); } catch { return; }
    fail(`CSP fixture did not reject ${label}`);
  };
  mustReject(`<meta http-equiv="Content-Security-Policy" content="${policy}; default-src *">`, 'duplicate directives');
  mustReject(`<meta http-equiv="Content-Security-Policy" content="${policy}; img-src https://example.invalid">`, 'unapproved fetch sources');
  const unsafeStylePolicy = policy.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'");
  mustReject(`<meta http-equiv="Content-Security-Policy" content="${unsafeStylePolicy}">`, 'unsafe inline styles');
}

function assertLocalDevCspFixtures(indexHtml) {
  const match = indexHtml.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"\s*>/iu);
  if (!match) fail("Local Dev CSP fixture requires the production policy source");
  const dev = prepareLocalDevHtml("index.html", "text/html; charset=utf-8", Buffer.from(indexHtml));
  if (!dev || dev.reportOnlyPolicy !== `${match[1]}; style-src-elem 'self' 'unsafe-inline'`
    || dev.headerName !== contentSecurityPolicyHeaderName('report-only')
    || /<meta\s+http-equiv="Content-Security-Policy"/iu.test(dev.body.toString("utf8"))) {
    fail("Local Dev must derive one report-only annotation exception from the strict static CSP");
  }
  if (prepareLocalDevHtml("registry.css", "text/css; charset=utf-8", Buffer.from("body {}")) !== null
    || prepareLocalDevHtml("index.html", "text/css; charset=utf-8", Buffer.from(indexHtml)) !== null) {
    fail("Local annotation CSP exception must be limited to the local HTML response");
  }
  const mustReject = (html, label) => {
    try { prepareLocalDevHtml("index.html", "text/html; charset=utf-8", Buffer.from(html)); } catch { return; }
    fail(`Local Dev CSP accepted ${label}`);
  };
  mustReject(indexHtml.replace(match[1], `${match[1]}; style-src-elem 'self'`), "an overlapping style-src-elem directive");
  mustReject(indexHtml.replace(match[1], match[1].replace("style-src 'self'", "style-src 'self' 'unsafe-inline'")), "an unsafe production base policy");
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

async function listFiles(directory, prefix = "") {
  const rows = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (path === ".git") continue;
    if (!prefix && path === "node_modules") continue;
    if (entry.isSymbolicLink()) fail(`Symlink is not allowed in the public tree: ${path}`);
    if (entry.isDirectory()) rows.push(...await listFiles(resolve(directory, entry.name), path));
    else if (entry.isFile()) rows.push(path);
    else fail(`Special file is not allowed in the public tree: ${path}`);
  }
  return rows;
}

const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
  .split("\0").filter(Boolean).sort();
if (JSON.stringify(tracked) !== JSON.stringify(expectedFiles)) fail("Tracked files differ from the public allowlist");

for (const path of prohibitedPaths) {
  try {
    await stat(resolve(root, path));
    fail(`Prohibited internal path is present: ${path}`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const onDisk = (await listFiles(root)).sort();
if (JSON.stringify(onDisk) !== JSON.stringify(expectedFiles)) fail("Working tree files differ from the public allowlist");

for (const path of expectedFiles) {
  const bytes = await readFile(resolve(root, path));
  const text = bytes.toString("utf8");
  if (secretPatterns.some((pattern) => pattern.test(text))) fail(`Possible credential pattern in ${path}`);
}

const profile = JSON.parse(await readFile(resolve(root, ".agentic-os.json"), "utf8"));
const { profileDigest, ...profileContent } = profile;
const cleanupMode = profile.cleanup?.worktreeProjection;
const cleanupCapability = cleanupMode === "remove-clean"
  ? "remove-clean-worktree-cleanup-opt-in"
  : cleanupMode === "quarantine" ? "quarantine-worktree-cleanup-opt-in" : null;
if (profile.schema !== "agentic-os/repository-profile/v1"
  || profile.repository !== "github.com/huijoohwee/agentic-design-system"
  || profile.requiredChecks?.length !== 1 || profile.requiredChecks[0] !== "Integration Gate"
  || !profile.capabilities?.includes("protected-integration:pull-request")
  || !cleanupCapability || !profile.capabilities?.includes(cleanupCapability)
  || profile.capabilities?.includes(cleanupMode === "remove-clean"
    ? "quarantine-worktree-cleanup-opt-in" : "remove-clean-worktree-cleanup-opt-in")
  || profile.cleanup?.worktreeRegistration !== cleanupMode
  || createHash("sha256").update(stableJson(profileContent)).digest("hex") !== profileDigest) {
  fail("Repository release profile does not bind the public CI and worktree cleanup policy");
}

const catalog = JSON.parse(await readFile(resolve(root, "site/catalog.json"), "utf8"));
const registryHtml = await readFile(resolve(root, "site/index.html"), "utf8");
verifyContentSecurityPolicy(registryHtml);
assertLocalDevCspFixtures(registryHtml.toString("utf8"));
await assertFloatingPanelOwnerContract(registryHtml);
const registryCss = await readFile(resolve(root, "site/registry.css"), "utf8");
for (const asset of ["graph-profile", "commerce-theme", "shared-ui-profile"]) {
  if (!registryHtml.includes(`<link rel="stylesheet" href="./vendor/${asset}.css">`)) fail(`Registry must load its pinned ${asset} stylesheet`);
}
// Theme adapters may forward a product token to its matching shared input.
const registryLayout = registryCss.replace(/^  --agentic-theme-([a-z0-9-]+): var\(--kg-\1\);$/gmu, "");
if (/<style\b|\sstyle\s*=/iu.test(registryHtml) || /(?:^|[;{])\s*(?:--[\w-]+|grid-template-columns|border-radius)\s*:|\.agentic-(?:toolbar|base-floating-panel|floating-panel|dashboard|control|toggle|icon|form|panel|ktv)\b|#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/iu.test(registryLayout)) {
  fail("Registry styling must consume the generated palette and dashboard classes without overrides");
}
assertCspFailClosedFixtures();
if (catalog.$schema !== "./catalog.schema.json" || catalog.catalogId !== "agentic-design-system"
  || catalog.requestedPath !== "/agentic-design-system/" || !/^\d+\.\d+\.\d+$/u.test(catalog.schemaVersion)
  || !Array.isArray(catalog.records) || !catalog.release?.version
  || !["draft", "released", "deprecated"].includes(catalog.release.status)
  || catalog.release.status !== "released" && catalog.records.length > 0) {
  fail("Public catalog does not satisfy its release contract");
}

// Public records and the catalog guide must resolve to a single native owner.
const recordIds = new Set();
const canonicalKeys = new Set();
for (const record of catalog.records) {
  if (!record || typeof record.id !== "string" || !record.id.trim()
    || typeof record.canonicalKey !== "string" || !record.canonicalKey.trim()
    || recordIds.has(record.id) || canonicalKeys.has(record.canonicalKey)) {
    fail("Public catalog records must have unique IDs and canonical design-system keys");
  }
  recordIds.add(record.id);
  canonicalKeys.add(record.canonicalKey);
}
const readme = await readFile(resolve(root, "README.md"), "utf8");
const readmeContract = readme.match(/\[Native design consistency contract (\d+\.\d+\.\d+)\]\((https:\/\/github\.com\/huijoohwee\/huijoohwee\.github\.io\/blob\/[a-f0-9]{40}\/guidelines\/design-theme-contract\.md)\)/u);
const pageContract = registryHtml.match(/<a\s+href="(https:\/\/github\.com\/huijoohwee\/huijoohwee\.github\.io\/blob\/[a-f0-9]{40}\/guidelines\/design-theme-contract\.md)">Native design consistency contract (\d+\.\d+\.\d+)<\/a>/u);
const tokenCard = registryHtml.match(/<article\b[^>]*id="tokens"[\s\S]*?<\/article>/u)?.[0] ?? "";
const componentCard = registryHtml.match(/<article\b[^>]*id="components"[\s\S]*?<\/article>/u)?.[0] ?? "";
if (!readmeContract || !pageContract || readmeContract[1] !== pageContract[2]
  || readmeContract[2] !== pageContract[1]
  || !readme.includes("one native owner") || !readme.includes("Separate products may keep distinct palettes")
  || !readme.includes("without redefining or overriding")
  || !tokenCard.includes("one native token owner") || !tokenCard.includes("without redefining or overriding")
  || !componentCard.includes("native product owner") || !componentCard.includes("competing implementation")) {
  fail("Design catalog must route to one pinned native owner without a competing implementation");
}
for (const match of registryHtml.matchAll(/<(?:script|link|img|iframe|source|use)\b[^>]*>/giu)) {
  const resource = match[0].match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/iu)?.[1];
  if (resource && /^(?:https?:)?\/\//iu.test(resource)) {
    fail("Public design-system runtime assets must stay local and offline-capable");
  }
}

await checkDesignRegistry();

const notices = await readFile(resolve(root, "site/THIRD-PARTY-NOTICES.txt"), "utf8");
if (!notices.includes("MIT License\n")
  || !notices.includes("Commerce theme values\n---------------------\nSource: agentic-commerce-os@6ce3bc918717b97a738ac831dfb4fb3319a02fb6")
  || !notices.includes("Base shared data-view values\n---------------------------\nSource: agentic-base@a5d0f2d87d8c6871e9639f8224f5eaee056c5b6e")
  || !notices.includes("Graph token and typography values\n-------------------------------\nSource: agentic-graph@746dd7042a23c4b64492026d41a4c2819f477cb9")
  || !notices.includes("User instructions 2026-11-07: centralize design token values and generated projections from the eight listed Graph token sources")) {
  fail("Third-party license notices are incomplete");
}

console.log(`Public release checks passed for ${expectedFiles.length} files.`);

const iconBytes = await readFile(resolve(root, "site/icons.json"));
validateIconLibrary(iconBytes.toString("utf8"));
const iconManifest = JSON.parse(await readFile(resolve(root, "site/catalog.json"), "utf8")).iconLibrary;
if (iconManifest?.digest !== `sha256:${createHash("sha256").update(iconBytes).digest("hex")}`) fail("Central icon digest drift");
