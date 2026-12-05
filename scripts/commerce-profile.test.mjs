import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  REQUIRED_X402_ICON_ROLES,
  REQUIRED_X402_TOKEN_KEYS,
  renderCommerceCss,
  validateCommerceProfile,
} from "./commerce-profile.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

test("Commerce profile defines shared x402 challenge, mandate, settlement-pending and receipt tokens", async () => {
  const bytes = await readFile(resolve(root, "site/tokens/commerce-profile.json"));
  const profile = validateCommerceProfile(bytes.toString("utf8"));
  assert.equal(profile.version, "0.3.0");
  for (const role of REQUIRED_X402_ICON_ROLES) {
    assert.ok(profile.iconRoles.includes(role), `expected icon role ${role}`);
  }
  const byKey = new Map(profile.tokens.map(token => [token.key, token]));
  for (const key of REQUIRED_X402_TOKEN_KEYS) {
    assert.ok(byKey.has(key), `expected token ${key}`);
  }
  assert.equal(byKey.get("outline.x402-pending").style, "dashed");

  const css = await readFile(resolve(root, "site/vendor/commerce-theme.css"), "utf8");
  for (const state of ["challenge", "mandate", "pending", "receipt"]) {
    assert.match(css, new RegExp(`--commerce-x402-${state}: #[0-9a-f]{6};`, "iu"));
    assert.match(css, new RegExp(`--commerce-x402-${state}-rgb: \\d+ \\d+ \\d+;`, "u"));
    assert.match(css, new RegExp(`--commerce-x402-${state}-border: #[0-9a-f]{6};`, "iu"));
    assert.match(css, new RegExp(`--commerce-x402-${state}-soft: #[0-9a-f]{6};`, "iu"));
    assert.match(css, new RegExp(`--commerce-x402-${state}-outline: 1px (?:solid|dashed) var\\(--commerce-x402-${state}-border\\);`, "u"));
  }

  const profileDigest = createHash("sha256").update(bytes).digest("hex");
  const revision = "a".repeat(40);
  const rendered = renderCommerceCss(profile, revision, profileDigest);
  assert.ok(rendered.startsWith(`/* Generated from agentic-design-system ${revision}; profile sha256 ${profileDigest}. Do not edit. */\n`));
});

test("Commerce profile validator fails closed on missing x402 tokens, missing icon roles or unsafe CSS grammar", async () => {
  const raw = JSON.parse(await readFile(resolve(root, "site/tokens/commerce-profile.json"), "utf8"));
  for (const missingKey of ["color.x402-challenge", "color.x402-mandate", "color.x402-pending", "color.x402-receipt", "outline.x402-receipt"]) {
    const candidate = structuredClone(raw);
    candidate.tokens = candidate.tokens.filter(token => token.key !== missingKey && token.colorKey !== missingKey);
    assert.throws(() => validateCommerceProfile(JSON.stringify(candidate)), /missing x402 token/u);
  }
  const missingRole = structuredClone(raw);
  missingRole.iconRoles = missingRole.iconRoles.filter(role => role !== "commerce.icon.x402-mandate");
  assert.throws(() => validateCommerceProfile(JSON.stringify(missingRole)), /missing x402 icon role/u);

  const badColor = structuredClone(raw);
  badColor.tokens.find(token => token.key === "color.x402-challenge").value = "rgb(0,0,0); color:red";
  assert.throws(() => validateCommerceProfile(JSON.stringify(badColor)), /color value/u);
});
