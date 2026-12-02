import { previewRevisionHeaders } from 'agentic-os/dev-release';
import { createLayoutService } from './dashboard-layout-service.mjs';
import { homedir } from 'node:os';
import { constants } from "node:fs";
import { open, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { prepareLocalDevHtml } from "./dev-csp.mjs";

const revisionHeaders = previewRevisionHeaders(fileURLToPath(new URL('..', import.meta.url)));
const reviewInstance = process.env.AGENTIC_OS_REVIEW_INSTANCE;
const site = resolve(fileURLToPath(new URL("../site", import.meta.url)));
const host = "127.0.0.1";
const requestedHost = process.env.HOST;
if (requestedHost && requestedHost !== host) throw new Error("The design-system server only binds to 127.0.0.1");

const { values } = parseArgs({ options: { port: { type: 'string' } } });
const explicitPort = values.port ?? process.env.PORT;
const portText = explicitPort ?? "4180";
if (!/^(?:0|[1-9][0-9]{0,4})$/u.test(portText) || Number(portText) > 65535) {
  throw new Error("PORT must be an integer from 0 to 65535");
}

const files = new Set([
  "viewer-surface.js", "viewer-surface.css", "markdown.js", "markdown-parser.js", "color.js", "rich-text.css", "panel-section.js", "panel-section.css", "panels.css",
  "collection-layout.js", "collection-layout.css",
  "key-type-value.js", "hover.js", "hover-text.js", "hover.css", "icons.json", "index.html", "skills-commands.js", "skills-commands.css", "floating-panel.js", "floating-panel.css", "toolbar.css", "toolbar-icons.js", "dashboard-columns.js", "registry.css", "app.js", "registry-query.js", "sw.js", "favicon.svg", "catalog.json", "catalog.schema.json", "THIRD-PARTY-NOTICES.txt",
  "tokens/commerce-profile.json", "tokens/base-profile.json", "tokens/graph-profile.json", "tokens/shared-ui-profile.json",
  "ui-intent-palette.json", "vendor/commerce-theme.css", "vendor/base-profile.css", "vendor/graph-profile.css", "vendor/shared-ui-profile.css",
]);
// Serve browser entry points straight from the package's public export map.
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
for (const entry of Object.values(pkg.exports)) {
  const target = typeof entry === 'string' ? entry : entry.import ?? entry.default;
  if (target?.startsWith('./site/') && /\.(?:m?js|css|json)$/.test(target)) files.add(target.slice(7));
}
const types = new Map([
  [".mjs", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"], [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"], [".json", "application/json; charset=utf-8"],
  [".txt", "text/plain; charset=utf-8"], [".svg", "image/svg+xml"],
]);
async function readPublicFile(relativePath) {
  if (!files.has(relativePath)) return null;
  const path = resolve(site, relativePath);
  if (!path.startsWith(`${site}${sep}`)) return null;
  const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const info = await handle.stat();
    if (!info.isFile()) return null;
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}

const stateDir = resolve(process.env.DESIGN_LAYOUT_STATE_DIR || resolve(homedir(), '.local/state/agentic-design-system/dashboard'));
const layoutService = createLayoutService(stateDir, process.env.DESIGN_LAYOUT_ADMIN === '1');
const server = createServer(async (request, response) => {
  if (['/dashboard-layout','/dashboard-layout/session'].includes(request.url)) return layoutService(request,response);
  if (!["GET", "HEAD"].includes(request.method ?? "")) {
    response.writeHead(405, { Allow: "GET, HEAD", "Cache-Control": "no-store" }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", `http://${host}`).pathname);
  } catch {
    response.writeHead(400, { "Cache-Control": "no-store" }).end("Bad request");
    return;
  }
  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\//u, "");
  try {
    let body = await readPublicFile(relativePath);
    if (!body) {
      response.writeHead(404, { "Cache-Control": "no-store" }).end("Not found");
      return;
    }
    const headers = {
      ...revisionHeaders,
      ...(reviewInstance ? { "X-Agentic-Review-Instance": reviewInstance } : {}),
      "Content-Length": body.byteLength,
      "Content-Type": types.get(extname(relativePath)) ?? "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin",
    };
    const devHtml = prepareLocalDevHtml(relativePath, headers["Content-Type"], body);
    if (devHtml) {
      body = devHtml.body;
      headers["Content-Length"] = body.byteLength;
      headers[devHtml.headerName] = devHtml.reportOnlyPolicy;
    }
    response.writeHead(200, headers);
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    const status = error.code === "ENOENT" ? 404 : 500;
    response.writeHead(status, { "Cache-Control": "no-store" }).end(status === 404 ? "Not found" : "Local file read failed");
    if (status === 500) console.error(`Static read failed for ${relativePath}: ${error.message}`);
  }
});

server.once('error', error => {
  if (error.code === 'EADDRINUSE' && explicitPort === undefined) server.listen(0, host);
  else throw error;
});
server.once('listening', () => {
  const address = server.address();
  console.log(`Agentic Design System is live at http://${host}:${address.port}/`);
  console.log("Loopback only · static files · no external runtime requests");
});

server.listen(Number(portText), host);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close(() => process.exit(0)));
}
