---
title: "Agentic Design System — Shared Ownership and Singleton Tokens"
doc_type: "PRD-TAD-ADR-MVP-GTM"
version: "0.9.40"
revision: "0.9.40"
date: "2026-10-29"
updated_date: "2027-01-02"
lang: "en-US"
frontmatter_contract: "required"
owner: "Design-system product function"
continuity_id: "DESIGN-TOKEN-ADOPTION-001"
prd_revision: "0.9.40"
tad_revision: "0.9.40"
adr_revision: "0.9.40"
mvp_revision: "0.9.40"
gtm_revision: "0.9.40"
local_rung: "dev-proven"
delivered_rung: "undocumented"
lane: "authoring"
universal_scope: false
guideline_revision: "3.5.0"
guideline_sha256: "4c7b9cfce239e0fba3b1ef560aba81e634dbea7d18213a2d1c7d7261736d8541"
template_revision: "1.5.0"
template_sha256: "862369425974a704529164c02973a7ccb98b94d9a4eea73e347c8b4b57aa7966"
guideline_owner_commit: "99ea1f49211361528256045719b54f1634eee41a"
guideline_reference: "https://github.com/huijoohwee/agentic-gateway/blob/cdb000925729a729732206a32de36e6bc7db011c/references/README.md#guidelineprd-tad-adr-mvp-gtm"
template_source: "https://github.com/huijoohwee/huijoohwee.github.io/blob/82835ac37d524643faa6b9703cb077ea9474ab15/guidelines/prd-tad-adr-mvp-gtm-templates.md"
parent: "https://github.com/huijoohwee/huijoohwee.github.io/blob/d6b6112cc63e4b610ff21ba93db233f548d91510/docs/documents/prd-tad-adr-mvp-gtm-agentic-design-system.md"
parent_version: "0.2.0"
worktree_id: "device-0232231d4a19--heading-scale"
agent_id: "claude"
source_revision: "836cd4b2c4234ba4992c42d7fff93bebb18220c4"
lifecycle_status: "proposed"
load_policy: "on-demand"
runtime_readiness_policy: "fail-closed"
---

# Agentic Design System — Shared Ownership and Singleton Tokens

**Join:** `DESIGN-TOKEN-ADOPTION-001@0.9.39` supersedes `0.9.38` in this existing joined artifact. This increment lets plain `h1` to `h6` follow the Markdown scale. See [Headings follow Markdown](#headings-follow-markdown--0939). Earlier source and delivery observations below remain historical evidence, not activation or release approval.

## Shared FloatingPanel radius

Shared-ui v0.10.1 owns one floating overlay radius, `overlay.floating.radius` (8px). The portable shell consumes that token directly; it no longer inherits Graph's legacy `--island-radius` or the control radius. This preserves the current FloatingPanel appearance while removing theme leakage. Commerce's 14px `radius.panel` continues to describe authored surface cards; the shared floating overlay is a distinct component role. The Design System owns the shared panel shell contract and React/native adapter implementations. Base, Graph, Commerce, and Canvas are consumers: they supply content, view state, placement callbacks, and product actions. The current React adapter source in Base is migration residue and must be removed after the Design System API is integrated; consumers import the Design System package directly with no forwarding or re-export layer. Native adapter delivery remains an explicit source gap. Consumer projections bind exact profile, shell, and adapter revisions. Rollback restores the prior source and consumer pins together. The earlier radius-only change added no API, runtime dependency, network request, data migration, or production activation.

## Shared panel adapter ownership — 2026-11-15

`agentic-design-system` is the sole source owner for shared panel tokens, semantic control roles, icon glyphs, accessible names, hover/focus/disabled/selected states, panel chrome, shape and size defaults, responsive placement rules, keyboard behavior, React/native adapter APIs, and shared minimize/restore/pin/close mechanics. This candidate adds the React source at `packages/react-panels`, exported as `agentic-design-system/react/panels`; React is an optional peer so static and non-React consumers gain no runtime dependency.

Base remains the canonical owner of its data-view components. For shared panels, product consumers, including Base itself, import the exact pinned Design System adapter directly. The clean cutover removes Base-owned panel adapters and entry points; consumers do not keep forwarding or re-export layers. They must not render a second shell, map semantic roles, define control visibility, override shared presentation, or implement panel lifecycle behavior. Graph, Commerce, Canvas, and Base remain responsible for product content, feature availability, view state, and callbacks. Consumer adoption and exact pin updates are separate lanes; this source change does not claim they have integrated.

**Change boundary:** the central registry implementation is integrated at `bc1921bbcf56e1abb11fef2593917e5459d58df1` through PR #6. Its predecessor code originated at `a1c56f8ba3c3b8892897fcdbf6d61ed09784b6b7`. This local successor pins AOS at `2bf74425791761c3253e8112a181ed496c1cdf91` as a dev-only dependency, the protected merge commit for PR #649, and records the current audit. The selected Commerce workflow ID is `workflow-commerce-token-plan-20261030-v5`, sequence 3, boundary `end`, manifest digest `370e305e7121cabcb8622db98c438249cecb00934958d072a865c926039c8364`. It binds plan 0.1.4 at Commerce commit `3e764ac4078aff85c5f60ef33eefde6be61ca8bf`, planning digest `706975e57af56068bb9720b67995a2f6803acc99bc2453a79711af8cb28f5aad`, member archive `07a8f61cb189dd0fb65e6725ef3b3cb6245ec427b2dd47542706fba39f95b72d`, and passed checks receipt `cc1dc035ab816b08bb825c03e26da79732ad6c5e01d9bd0531c9410ecf7ef45a`. `releaseTargets` contains the exact member ID; deployment and runtime references point to the immutable plan-backed no-deploy evidence `6c630b7a9d5d4422cd1196748241eac8eb414603c281e0ae79b39734d7c556a0`. The current importer classifies those references as queued production steps, leaving closure incomplete and authority false. This is not deployment/runtime evidence, and the separate AOS delivery-disposition row is deferred until protected source integration. Six lifecycle phases remain missing. The user granted public reuse of four exact Graph artifacts on 2026-10-29; that does not authorize other Graph sources or future revisions. No consumer migration, public release, or deployment is claimed.

**0.9.17 bounded successor:** the user selected Agentic Design System as the canonical owner of two shared interface glyph dimensions: `shared-ui:icon.size.compact` (`--agentic-icon-size-compact: 0.75rem`) and `shared-ui:icon.size.default` (`--agentic-icon-size-default: 1rem`). Their value source is a single Design System profile; generated CSS files in Base, Graph, and Commerce are pinned projections with no duplicate literal values or runtime network fetch. Product owners retain icon artwork, hit-area sizing, component APIs, and behavior. Adoption is limited to the Base compact glyph slot, Graph compact/default glyph classes, and Commerce navigation/action glyphs where current computed sizes match these two roles; unrelated icon sizes remain native. Each consumer lane records the central profile/projection digests, replaces its prior editable size declaration, and retains an exact predecessor for rollback. The central profile stays a candidate and records consumer pins only after the corresponding committed consumer bytes exist. No deployment or public catalog release is in this scope.

## Codebase grounding record

Facts below were read from each exact `main` commit object, not inferred from another repository's working tree. File digests bind the inspected bytes; they are not permission or adoption receipts.

| Repository and revision | Exact source | Current owner and boundary | Evidence / consequence |
|---|---|---|---|
| `agentic-os` · `7b61883346a68db615317fe6e24c497be5a93bd7` | `guides/SYSTEM-PROMPT-RUNTIME.md` · SHA-256 `edfab6a19768c47508e7a6110d59216af9752821787129387826f4a2f1fc294f` | Runtime policy, lane admission, and release governance. It is not a visual-token source. | Keep governance and receipts with this owner; do not add product token values here. |
| `agentic-commerce-os` · `6ce3bc918717b97a738ac831dfb4fb3319a02fb6` | `public/local-first/workspace-shell.css` · SHA-256 `2e0b86c0efa040618b8cbfab9d130a751ab85e7d937f94762b8d523a5920f100`; `public/local-first/index.html` · SHA-256 `bff3aefecb745a23388b6a4cc85dd5ea285e84b8fb68dc18fe4619dcbe3d6429` | Commerce owns shell behavior, product state, and view-specific implementation. | Preserve the existing product owner and migrate only through a Commerce-scoped lane. |
| `agentic-graph` · `bed770d91a9b3f1b663eee9637a472bf19b36361` | Granted only: `grph-shared/src/ui/kgTokens.ts` · SHA-256 `4a8e7e57e011f986cc86d94f5d77d43cea26660627677cd5c0f4ab7fd25bc30e`; `grph-shared/src/ui/typography.ts` · SHA-256 `82d83deb9cba2ae5549069780e028849ee7365d46d97dff2574cdd1a00df8047`; `grph-shared/src/ui/fontStacks.js` · SHA-256 `27fe9d5fb35e866c662a28551162a3451604aea43b93ecaf7ba457cb8c356916`; generated `canvas/src/styles/kgTokens.generated.css` · SHA-256 `b676d411f7f1683a9b208b2a74f03a921d7e77a32a6f2b4a4274a41c6441dee8` | Graph remains owner of its source and runtime behavior. The user's 2026-10-29 grant allows only these exact values and generated CSS in this central MIT repository. | The central profile pins four exact files. Graph PR #1849 records the same grant; refreshed head `84e656bbccb5ab5c5bf4a2150696a939ae9d4af3` is open against current `main` at `cce8615b603d069933548cd52de3fb494193ad03`. Its `docs-contract` and refreshed Integration Gate checks passed on this exact head; the PR remains open. The repository-wide private classification remains unchanged; no other Graph files or future revisions are granted. |
| `agentic-base` · `a5d0f2d87d8c6871e9639f8224f5eaee056c5b6e` | `packages/views-react/src/browser/browserDataView.css` · SHA-256 `f00b3f4c88dfa81946fdc1577aa01ff49ea3e6f996f32607bc715a5d93079b69` | Base owns the source and component behavior. | A 9-key profile and generated local CSS projection are central candidates. Base remains the native consumer and source owner until its own adoption and rollback lane completes. |
| `agentic-design-system` · protected `main` at `bc1921bbcf56e1abb11fef2593917e5459d58df1` | `site/tokens/commerce-profile.json`, `site/tokens/base-profile.json`, `site/tokens/graph-profile.json`; deterministic profile modules and generated local CSS projections | This repository owns the draft catalog, profile contract, local projections, and discovery UI. | Commerce has 36 keys, Base 9, and Graph 69; all 114 candidate keys and CSS variables are unique in this registry. Candidate inclusion is not consumer adoption or a claim of cross-repository parity. |

The audited source revisions are the exact immutable Git objects listed above. Graph grant source was read at `bed770d91a9b3f1b663eee9637a472bf19b36361`; current `origin/main` is `cce8615b603d069933548cd52de3fb494193ad03`, and all four granted artifact digests were rechecked unchanged and remain pinned in the profile and owner-side PR. The validator checks the central Commerce, Base, and Graph profiles, license/permission evidence, generated local CSS, Commerce's consumer pin, and site-local declarations. It does not fetch moving refs or scan every declaration in all consumer repositories. Neither the source map nor these checks establish whole-repository parity or consumer migration.

The existing joined plan `DESIGN-TOKEN-ADOPTION-001@0.5.0` is the immediate predecessor; it supersedes `0.4.0`, `0.3.0`, and `0.2.0` and is not a parallel active plan. Its historical lineage is linked by the pinned `parent` above. The current plan's owner is this repository. A consumer plan or README may link here but may not restate token rules or create another authoritative registry.

## PRD

### Customer, pain, and evidence

**P1 — observed, not yet measured:** contributors lose time locating the owning token or style source across repositories. Repeated values and consumer overrides can drift, but time loss, defect rate, buyer impact, and willingness to pay have not been measured. Repository inspection confirms multiple native owners and generated files; it does not establish the number of duplicates or a customer outcome.

| Role | Job | Evidence state |
|---|---|---|
| Product contributor | Find one owner, key, and revision before changing a UI surface. | Intended user; interviews not run. |
| Source maintainer | Keep owned values consistent with the central registry and generated pin. | Owners observed; migration authority and rights remain to be verified. |
| Reviewer | See duplicate, override, rights, and compatibility gaps before release. | Existing checks cover only parts of this contract. |
| Buyer | Reduce recurring integration and review effort. | Buyer and willingness to pay are unknown. |

### Journey and scope

| Stage | User action | Desired result | Failure prevented |
|---|---|---|---|
| Need | Change a visual or interaction surface. | Resolve the canonical key and owning repository. | Copying a nearby value or choosing a stale variant. |
| Discover | Search the local catalog with plain text, `@owner`, or `#scope`. | One owner, source revision, digest, status, and consumer pin. | Duplicate records and mutable `latest` references. |
| Verify | Inspect source, rights, compatibility, and checks. | Pass, explicit gap, or blocked state. | Treating a screenshot, link, or generated file as source authority. |
| Adopt | Pin the owner and consume a deterministic local projection. | No runtime fetch and no second editable value. | Consumer override, duplicate stylesheet, or hidden cascade. |
| Maintain | Update the owner and regenerate consumers. | One reviewed successor with an exact predecessor. | Silent drift and competing registries. |

**Must:** one central owner registry; unique canonical keys; one editable design-system source per rights-cleared key and mode; exact source revision and digest; explicit rights and migration state; deterministic read-only projections; consumer pins and rollback targets; a fail-closed duplicate/override check; static, local, mobile, and offline discovery. The target state is that Commerce, Graph, and Base hold generated projections or contract-only adapters, not independent editable values. Rights-blocked inputs remain marked blocked and are not claimed centralized. The registry also records Agentic OS policy ownership; Agentic OS is not assigned visual tokens.

**Should:** local search by owner, concern, token key, and repository; copyable exact pins; drift status. **Could:** an opt-in preview from authorized sources. **Won't:** a second token source, consumer-authored overrides for registered keys, runtime network dependency, model calls, telemetry, account system, paid plan/add-on/overage, copied private components/assets, or a public rights claim inferred from repository visibility.

### Acceptance criteria

| VCC | Given / when / then | Named check | Constraint |
|---|---|---|---|
| DS-01 | A registry entry is loaded; it resolves to one canonical key, one owner, one source path, one immutable revision, and one digest or it is blocked. | `design-owner-registry-check` | Unknown ownership never defaults to a fallback source. |
| DS-02 | Two entries or declarations claim the same key or CSS variable; validation fails with both locations. | `design-singleton-enforcement-check` | Identical duplicate values also fail; no silent deduplication. |
| DS-03 | A consumer projection is generated from a pinned source; repeated generation is byte-stable and stale or hand-edited output fails. | `design-generated-output-check` | Generated outputs are read-only projections, never owners. |
| DS-04 | A consumer declares a different value for a registered key; the build rejects the override, including cascade-based overrides in the token layer. | `design-singleton-enforcement-check` | A new semantic key needs an owner and recorded decision; it cannot shadow an existing key. |
| DS-05 | A source has unknown or restricted reuse rights; it is visible as a blocked owner reference and no source value or asset is copied or publicly released. | `design-license-boundary-check` | Repository visibility is not a license. |
| DS-06 | The static catalog is opened on a clean 320px browser, then after cache priming without network; search and navigation remain usable. | `design-site-browser-check` | Local assets only; no CDN, remote font, telemetry, or runtime model call. |
| DS-07 | A reviewer checks keyboard, visible focus, contrast, 200% zoom, reduced motion, and narrow touch layouts; each has evidence or a named gap. | `design-accessibility-evidence-check` | A visual snapshot alone cannot pass behavior. |
| DS-08 | A consumer pin is rolled back; its prior exact revision and digest restore without deleting source history. | `design-rollback-check` | Rollback remains a consumer-owned operation with a separate receipt. |
| DS-09 | A contributor runs `npm run dev`; the local UI loads at the printed loopback URL and its network log shows no external requests. | `design-site-browser-check` | Dependency-free local server; no production deploy. |
| DS-10 | A machine client and read-only MCP/WebMCP transports read the same static registry as the browser; `/` sections, `#scope`, and `@owner` resolve to that record. | `design-catalog-contract-check` | No parallel registry or paid service; all transports join the same capability identity and handler. |
| DS-11 | Base, Graph, and Commerce render eligible compact/default glyphs from the pinned shared-ui profile projection. | `shared-icon-projection-check` and live local browser inspection | Profile values exist once in the Design System source; consumer outputs contain only pinned projection bytes and preserve native hit areas and rollback pins. |

The static JSON contract and `site/registry-query.js` are the shared headless source. Local stdio MCP is implemented with newline-delimited JSON-RPC; the browser registers the same read-only capability names, input schemas, and handler through feature-detected `document.modelContext.registerTool()`. The checker exercises initialization, listing, calls, failures, schema parity, and a real child-process stdio exchange. A browser without `document.modelContext` retains static search; native WebMCP execution remains capability-gated and could not be exercised in the current browser.

### Outcomes and economics

| Measure | Baseline | Target |
|---|---|---|
| Resolve owner, revision, and status | Unknown; time five contributor tasks before baseline. | Median ≤5 minutes in a five-task pilot; report misses and correction loops. |
| Duplicate registered keys or token-layer overrides | Cross-repository inventory incomplete. | Zero unresolved duplicates or overrides in the declared candidate; do not claim whole-repository parity until every consumer is scanned. |
| Consumer pin coverage | Exact coverage not measured. | Every declared consumer points to one source revision and digest, or has an explicit blocked state. |
| Incremental spend / model use | Not attributable to this plan. | $0 spend and 0 product model calls/tokens. Unknown costs block an effect. |
| Time-to-value / savings | Unmeasured. | Report elapsed time and corrections; no savings claim before a comparable baseline. |

The first-dollar path to validate is a voluntary one-time US$1 sponsorship with no feature gate or recurring charge. No payment flow, outreach, paid plan, add-on, or overage is in the MVP; no collected revenue is claimed. Product and registry remain FOSS/free. Hosting allocation and labor cost remain unknown until measured.

### Market, offer, and alternatives

Initial segment hypothesis: small product teams maintaining browser interfaces across several repositories. The reachable buyer count, sales cycle, repeat demand, and price are unknown. The free/manual alternative is repository search and owner documentation; the FOSS alternative is a local schema and duplicate check. The MVP improves that workflow without a hosted service. Do not publish a monetary market estimate or forecast until segment fit and collected-price evidence exist.

## TAD

### Ownership and interfaces

| Concern | Authoritative owner | Consumer contract |
|---|---|---|
| Lifecycle policy, source admission, and release evidence | Agentic OS | Consumers reference its current policy; product design data stays out of this repository. |
| Shared design semantics, canonical keys, owner map, rights state, versioning | Agentic Design System | One record per candidate key and mode; immutable owner revision and digest. |
| Shared compact/default interface glyph dimensions | Agentic Design System | Base, Graph, and Commerce map native compact/default glyph roles to the pinned offline projection; each consumer retains an exact predecessor pin. |
| Shared panel shell, semantic controls, and React/native adapters | Agentic Design System | Consumers import the exact pinned adapter directly and provide product content and callbacks; Base owns no panel adapter path. |
| Commerce theme values | Agentic Design System candidate profile; Commerce remains the live consumer owner | Existing Commerce CSS digest is pinned; Commerce behavior and migration remain Commerce-owned. |
| Graph theme values | Graph source; this repository holds a candidate snapshot of the four exactly granted artifacts | Graph's native runtime remains unchanged; the central projection has no Graph consumer pin or adoption receipt. |
| Base data-view values and component behavior | Base source; this repository holds a candidate profile of its licensed values | Base's native runtime remains unchanged; the central projection has no Base consumer pin or adoption receipt. |
| Browser behavior, data state, and product content | Each product repository | Keep native component APIs and state; consume design tokens through one adapter. |
| Generated CSS and local indexes | Generator bound to the central registry and exact source pins | Read-only output with reproducible digest; edits fail validation. |

**Registry record:** stable key; semantic scope; mode set; one owner repository/path; immutable revision; source digest; rights state; migration state; generated consumer paths and digests; compatibility; rollback pin; named checks. A key may have explicit mode values in one record, but no alternate file or cascade override. Product-specific concerns use new, non-overlapping keys and cannot redefine a shared key. An unresolved owner or rights state blocks publication and adoption.

### Data and invocation flow

```mermaid
flowchart LR
  owners[Native owner sources] --> registry[Central key and owner registry]
  registry --> checks[Unique key, rights, revision, and digest checks]
  checks --> projections[Deterministic local candidate projections]
  projections --> pins[Owner-reviewed consumer pins after adoption]
  pins --> consumers[Commerce, Graph, and Base consumers]
  registry --> catalog[Static searchable catalog]
  catalog --> contributor[Browser or headless client]
```

The catalog reads local JSON. Future adopted consumers will pin static generated files and will not fetch the registry at runtime; the current central candidate does not change Graph or Base consumers. User-facing search supports plain text, `@owner`, and `#scope`; `/` resolves local section navigation. Read-only stdio MCP and feature-detected WebMCP expose the same capability names, schemas, and handler from `site/registry-query.js`. Discovery remains local and zero-token; a gateway may federate existing owner tools but this repository must not add a parallel registry or authority path.

### Quality, security, and operation

The site must reflow at 320, 360, 768, and 1280 CSS px without page-level horizontal overflow. Interactive targets are at least 44 CSS px; text contrast is at least 4.5:1 (large text 3:1), and control/focus contrast is at least 3:1. Current candidate verification covers 320, 360, 640, 768, and 1280 CSS px for page overflow and ten visible control targets. Keyboard search/focus, reduced-motion emulation, browser-computed text/control contrast, and a manual browser UI 200% zoom check have been completed. A repeatable accessibility gate and manual contrast review remain open. Evidence and limits are listed in the implementation audit below.

Threats are duplicate keys, poisoned or stale owner metadata, digest drift, cascade overrides, rights leakage, incompatible projection, and a false rollback. Validate bounded JSON, render text safely, reject unknown fields, keep private/restricted content out of the public payload, and preserve a verified predecessor. The site has no user accounts, remote data service, analytics, or model calls.

**Budgets:** $0 incremental external spend; no paid dependency or model token; ≤25 changed paths across the plan's first implementation slice; ≤100 kB incremental shipped bytes; ≤3 new runtime modules; each file under 600 lines; one owner registry, one validator, one generator path. Stop at a cap and revise the plan before widening scope. External waits are blockers with an owner and recheck condition, not an ETA.

### Protected integration profile

The repository profile must select `protected-integration:pull-request` whenever release uses AOS `land` and `promote plan|apply`. The local `land` command must project the exact same-repository PR for the published head and protected base; the promotion plan must bind that PR, head, base, selected Integration Gate run, and squash method. The public-release check requires the capability and a valid profile digest. Do not select strict-base, merge-queue, or merge-method protection unless the live provider observation proves that policy. The profile change grants no merge authority.

On 2026-10-30, after the user's explicit authorization, repository branch protection for `main` was updated to require pull-request integration with zero required approvals. The pre-existing strict `Integration Gate` status check and admin enforcement were preserved and verified by GitHub API readback. This satisfies the provider-side PR rule selected by the AOS profile; it does not create, approve, or merge a pull request. PR #5 remains open pending separate disposition.

## ADR-01 — Central registry, native source owners, generated consumers

**Status:** proposed. **Decision:** make this repository the sole registry and, after rights-cleared migration, the sole editable value owner for adopted visual tokens across the product repositories. A migration records the current source as provenance, moves the value into the central source, and removes the old editable definition in the same owner-reviewed adoption. Generated consumer files are projections only. No product can override a registered key. If source rights or owner approval blocks transfer, keep one native source, mark the key blocked, and do not claim the centralization is complete.

**Alternatives:** leave four unindexed registries (retains discovery and drift pain); copy all values into the public catalog immediately (rights and exposure not established); impose one global palette without a mapped semantic owner (collapses product meaning). The chosen path centralizes governance now and migrates values only when owner and rights evidence permit it.

**Consequences:** duplicate definitions fail closed; product adapters may remain only as contract-only shims; a consumer migration is incomplete until the prior editable value is removed and generated pin is verified. Restricted values stay native and are represented only by a non-sensitive blocked reference.

## MVP

**Bounded implementation slice:** add the central ownership/key contract, source map for four repositories, three pinned candidate profiles, fail-closed global key and local declaration checks, deterministic Base/Graph CSS projections, local ownership/search UI, shared read-only MCP/WebMCP contract, a zero-runtime-dependency `npm run dev` loopback server, and the AOS protected pull-request profile binding. The repository has one exact SHA-pinned AOS dev dependency for managed hooks and lane operations; it is excluded from the browser bundle and production dependency closure. The catalog and profiles stay draft. Consumer migrations remain owner-scoped and are not part of this slice.

| VCC set | Evidence | Local rung | Delivered rung |
|---|---|---|---|
| DS-01–DS-10 | The bounded central candidate and local invocation slice is implemented. DS-01, DS-03, DS-05, DS-06, and DS-09 pass within their declared local boundaries; DS-02 and DS-04 remain partial after a focused consumer CSS scan found duplicate declarations and overrides; DS-07 and DS-10 retain the evidence gaps below; DS-08 has no consumer rollback receipt. | dev-proven | undocumented |

### Implementation completion audit · 2026-10-30

Historical audit. Release 0.9.34 below supersedes its statements about hosting ownership and missing deployment evidence.

Audit surface: active authoring lane agent/device-0232231d4a19/design-system-pr-policy-active; source commit 1688c1e8249acc5eebc627775552abc8938ec2f1 was based on prior protected head 178990d7ac70dd5569287a54dc95195c48d9741e; current protected origin/main is bc1921bbcf56e1abb11fef2593917e5459d58df1; selected-source transplant candidate 1e9323a54c9b6bf9df86772adaa080b77c8ad63a is parented directly on current protected main. The candidate changes exactly four paths from protected main: package.json, package-lock.json, this plan, and site/index.html. The first squash-equivalent alignment attempt refused because the cached predecessor pointed to ancestor 1cb8b0ca97cef16bcea0b4ed8bb6404e7b0d704d rather than exact handoff ref 178990d7ac70dd5569287a54dc95195c48d9741e. After AOS PR #649 merged cache-ancestry recovery at 2bf74425791761c3253e8112a181ed496c1cdf91, native readmit accepted the verified ancestor relation and preserved lane bytes. Native selected-source transplant applied only the four paths to current protected base, producing 1e9323a; its receipt reports providerAuthority:false and cleanupAuthority:false. The lane is still unpublished and has no PR binding. PR #647 merged the recovery plan at 77b4a99; PR #649 merged after test and budgets passed on source head 6709c626f2eed0a160cb21b8d870acc045180e5e. The dev-only AOS dependency pins the #649 merge commit. Checks below ran on the exact transplanted candidate before this plan-only revision. Local checks do not establish consumer adoption or delivery.

| VCC | Status | Evidence Reference | Remaining limit |
|---|---|---|---|
| DS-01 | Pass within declared candidate registry | `npm run check:design-system` validates four source owners and three revision/digest-pinned candidate profiles (Commerce 36, Base 9, Graph 69). The exact source objects and the four granted Graph file digests were independently verified. | The checker does not fetch external moving refs or validate all source declarations and consumers; owner freshness and cross-repository parity remain separate work. |
| DS-02 | Partial; consumer duplicate declarations found | The central checker validates 114 unique candidate keys/CSS variables and rejects duplicate/override fixtures. A focused PostCSS scan of exact owner CSS found all 69 Graph variables declared in both Commerce `graph-ui-tokens.css` and `graph-data-view.css`; values agree at matching CSS contexts. Base source and `dist` each declare nine variables with identical bytes, which is a generated projection. | Commerce still carries two Graph token declaration sets; the checker does not yet run the cross-repository scan or cover all HTML/JS/TS declarations. |
| DS-03 | Pass for central projections and the existing Commerce pin | `design-generated-output-check` confirms the Base and Graph generated CSS projections match their profile digests and Commerce CSS matches its consumer pin. | Graph and Base have no central consumer pins or adoption receipts; source-owner regeneration and consumer rollback are not demonstrated. |
| DS-04 | Partial; consumer overrides found | The central checker rejects conflicting fixture declarations. The focused scan found ten same-context root value conflicts across eight Graph variables between `canvas/src/index.css` and `canvas/src/styles/kgTokens.generated.css`. Commerce `public/agentic-design-system/index.html` also overrides `--agentic-base-border` on `#inventory-table-mount` with `color-mix(in srgb, CanvasText 17%, Canvas)` instead of the Base profile value `#e5e7eb`. | No consumer migration is applied; all HTML/JS/TS cascade paths and browser-computed consumer cascades remain outside this focused scan. |
| DS-05 | Pass for declared rights boundaries | `design-license-boundary-check` verifies the central/Base and Commerce MIT evidence plus the exact four-file Graph grant. The Graph repository's default private classification remains in force outside those four files. Graph PR #1849 remains open at refreshed head `84e656bbccb5ab5c5bf4a2150696a939ae9d4af3` against current `main` `cce8615b603d069933548cd52de3fb494193ad03`; `docs-contract` and the refreshed Integration Gate passed on the exact head; PR #1849 remains open. | No other Graph source or future revision is cleared. Owner-record integration is still pending. |
| DS-06 | Pass for the local static candidate | At `http://127.0.0.1:4173/`, widths 320, 360, 640, 768, and 1280 CSS px had matching document/body widths; visible controls remained at least 44 CSS px high. Keyboard search for `#shared-data-view` returned one owner, one profile, and nine keys. Mobile and desktop Lighthouse each passed all 54 audits, including zero cumulative layout shift on desktop and 0.005 CLS on mobile. An offline reload after cache priming served all seven owner/profile cards from service-worker cache r7; resource origins remained loopback-only. | This is browser-session evidence, not a repeatable automated browser gate. Offline proof covers only the primed local cache and does not prove deployed behavior. |
| DS-07 | Partial; manual 200% browser zoom passes | At actual Chrome UI zoom 200%, the page changed from a 1280px CSS viewport / DPR 2 to 640px / DPR 4 (`visualViewport.scale` remained 1), with no horizontal overflow. Search returned one Graph owner, one profile, and 69 keys; the `#accessibility` section navigation worked. Search was 48px tall and navigation targets were 44px tall. Keyboard search and focus visibility passed. Browser-computed contrast across visible text had a minimum of 5.77:1; the focus ring measured 7.47:1 against the page and 8.04:1 against the search surface; the search border measured 3.10:1 against white. With `prefers-reduced-motion: reduce`, the query matched and input animation/transition durations resolved to 0.00001 seconds. | This zoom and computed color/reduced-motion evidence is browser-session evidence. A repeatable CI accessibility gate and manual contrast review remain open. |
| DS-08 | Not implemented | No consumer rollback or rollback receipt exists in this lane. | Requires an owner-scoped consumer pin rollback and verification of its exact predecessor revision/digest. |
| DS-09 | Pass | `npm run dev` printed `http://127.0.0.1:4173/`; the page and local profile/catalog/script/favicon resources returned HTTP 200. Resource origins remained loopback-only. The server binds only `127.0.0.1`, uses a strict file allowlist, and has zero declared runtime dependencies. | No production deployment is implied. |
| DS-10 | Partial; shared read-only contract passes | `npm run check:design-system` verifies browser query fixtures, WebMCP stub registration, equal MCP/WebMCP names and schemas, and a real stdio MCP initialize/list/call exchange. The live browser correctly reports that WebMCP is unavailable and keeps search active. | Native WebMCP execution could not be tested because this browser exposes no `document.modelContext`; verify on a supporting browser before claiming native browser-tool execution. |

Focused consumer token scan · 2026-10-30: PostCSS parsed registered CSS custom properties from the central candidate and exact owner `origin/main` objects. Central lane at protected base `bc1921bbcf56e1abb11fef2593917e5459d58df1`: 145 declaration nodes across 78/114 registered variables, with no same-context value conflicts. Agentic OS `origin/main` `6b4757b067750311b6e1d195c7ef092a75685db1`: 0 registered visual variables. Commerce `origin/main` `6ce3bc918717b97a738ac831dfb4fb3319a02fb6`: 368 declarations across 114/114 variables; 69 Graph variables appear in both `public/local-first/graph-ui-tokens.css` and `public/local-first/graph-data-view.css`; the inline Base border override is recorded in DS-04. Graph main at scan revision `fac919f3cc872fce1d5f8427f0d016a824d47207`: 217 declarations across 69/114 variables and ten same-context conflicts in eight variables, listed in DS-04. Main has since advanced to `cce8615b603d069933548cd52de3fb494193ad03`; the exact four granted artifact digests were rechecked and still match. The four user-granted Graph artifacts remain byte-identical to their pinned digests. Base `origin/main` `a5d0f2d87d8c6871e9639f8224f5eaee056c5b6e`: nine variables appear in both source and `dist`; both files hash to `f00b3f4c88dfa81946fdc1577aa01ff49ea3e6f996f32607bc715a5d93079b69`. This targeted scan covers the registered variables in identified stylesheet sources and the Commerce inline `<style>` block; it does not scan every HTML, JavaScript, or TypeScript declaration, and it is not yet a CI gate.

Current local evidence: npm run check:design-system, node scripts/check-public-release.mjs, and the AOS doctor pass on candidate 1e9323a; public-release policy covers 27 files. GitHub readback confirms protected main requires pull requests and strict Integration Gate, enforces the rule for admins, and requires zero approvals. PR #6 merged the registry and PR capability at bc1921bbcf56e1abb11fef2593917e5459d58df1 after its gate passed on head 178990d7ac70dd5569287a54dc95195c48d9741e. A read-only search across the five scoped repositories found no forbidden package/source references. The central AOS lane remains active and unpublished. Exact source commit 1688c1e was transplanted from base 178990d onto protected bc1921, producing candidate 1e9323a with exactly four changed paths and no provider or cleanup authority. PR #647 merged its recovery plan at 77b4a99; PR #649 merged at 2bf74425791761c3253e8112a181ed496c1cdf91 after required test and budgets checks passed on head 6709c626f2eed0a160cb21b8d870acc045180e5e; the central dev-only AOS dependency pins that merge commit. AOS workflow root sequence 32, digest cc0cde6663fdc6200330bb4b114776ea9249d0c4feeeb0c9966356d640dabe32, now binds this lane member as its release target; releaseEvidence remains empty, so production deployment and runtime proof are pending. GitHub repository metadata lists the live product homepage as [https://airvio.co/agentic-design-system/](https://airvio.co/agentic-design-system/), and a read-only HTTP request returned 200. GitHub Pages is disabled, with no GitHub deployment records or environments; the configured external host and deploy owner are not identified. Because the candidate changes site/index.html and package manifests, it is mixed-scope and cannot use the docs-only no-deploy disposition. No owner-bound delivery disposition was found, so this workflow does not authorize deployment or END ADLC closeout. The separate selected Commerce workflow remains sequence 3/end at digest 370e305e7121cabcb8622db98c438249cecb00934958d072a865c926039c8364; it binds the exact 0.1.4 plan, passed checks receipt cc1dc035ab816b08bb825c03e26da79732ad6c5e01d9bd0531c9410ecf7ef45a, and owner-role no-deploy evidence digest 6c630b7a9d5d4422cd1196748241eac8eb414603c281e0ae79b39734d7c556a0. Its target is the exact Commerce lane member. workflow recommend confirms sourceMatches:true, 2/11 steps completed, closure incomplete, and authority false; six lifecycle phases remain missing and deployment/runtime references remain queued. That no-deploy decision is not deployment evidence; protected source integration and the committed AOS delivery-disposition row remain pending. Commerce checks passed all three selected stages in 142.6 seconds, with 125.6 seconds waited-process CPU and 597,065,728 bytes maximum single-process RSS; token and spend cost are unknown. Commerce plan lane remains unpublished and unintegrated; PR #174 remains open at its prior plan head. PR #5 remains open at its old candidate head and conflicts with current main; PR #6 already integrated the registry. No production audit or deployment was run.

Fresh live UI evidence: the candidate worktree served at `http://127.0.0.1:4173/`. The `@graph` search returned one owner, one profile, and 69 matching candidate keys. At a 390×844 mobile viewport the document had no horizontal overflow; all requested resources came from loopback and Chrome reported no console warnings or errors. Mobile Lighthouse snapshot passed all 35 audits with 100 accessibility, best-practices, SEO, and agentic-browsing scores. `npm run check:design-system` and `node scripts/check-public-release.mjs` passed at this lane. Separately, the protected-main copy at `http://127.0.0.1:50893/` (whose app assets matched this lane before the accessibility copy edit) was checked at actual Chrome UI zoom 200%: the CSS viewport narrowed to 640px, the page did not overflow, Graph search still returned its one owner/profile and 69 keys, and `#accessibility` navigation worked. The site contains 86,776 bytes across 13 files; the largest changed file is 563 lines. The repo has one SHA-pinned dev-only AOS tooling dependency and zero browser/runtime dependencies. Incremental external spend and product model calls are $0 and 0. No production audit or deployment was run.

**Audit result:** the central registry/UI implementation is integrated on protected `main` and remains `dev-proven`; the joined product is not `runtime-ready`. Three central candidate profiles are present and exact source rights are recorded, but Base and Graph remain native consumers and Commerce has no completed migration. The focused scan confirms duplicated Commerce Graph declarations, a Commerce Base border override, and Graph same-context root conflicts; broad cross-repository scanning and consumer rollback remain absent; native WebMCP execution, manual contrast review beyond computed values, a repeatable accessibility gate, and the five-task user pilot remain incomplete. No whole-repository parity, savings, buyer demand, public catalog release, or deployment is claimed.

**Demo:** search a canonical key → inspect its one owner, revision, rights, and consumer pins → show a duplicate or override as blocked → follow the local predecessor pin. Target ≤3 minutes; timed pilot not run.

### Roadmap

| Phase | Rank / reuse | Exit | Stop and recovery |
|---|---|---|---|
| A · registry baseline | P1, unvalidated; reuse the existing static catalog and exact owner-source pins. | Four owner references and rights states grounded; Commerce, Base, and exact-grant Graph candidates verified. | Keep every profile draft until its consumer lane and owner receipt are complete. |
| B · central contract and UI | Reuse existing local assets, schema, and search; zero paid dependencies. | Local search, 114-key singleton fixtures, read-only MCP, WebMCP adapter, offline UI, and strict public-file check are implemented; DS-02/04, DS-07, and native WebMCP evidence remain partial. | Keep the catalog draft; do not claim all-repository singleton coverage without owner-scoped consumer checks. |
| C · consumer projections | Reuse each native generator and owner workflow. | Requires an owner-scoped plan/lane per consumer, pinned generated output, removal of the old editable value, and DS-03/04/08 evidence. | Graph grant covers only the four exact profile artifacts; owner-record PR #1849 remains open. Commerce/Base/Graph adoption requires separate migration and rollback evidence. |
| D · accessibility and value | Reuse browser and accessibility evidence; run five contributor tasks. | Repeatable accessibility checks, manual contrast review beyond computed values, and measured lookup/correction baseline. | Report gaps; do not claim parity or savings. |

**Next bounded action:** integrate the owner plan successors, then use owner-scoped code lanes to remove Commerce’s duplicate Graph declaration sets and Base border override, and resolve Graph’s root conflicts after PR #1239 has an explicit disposition. Add fail-closed consumer checks, then migrate only rights-cleared keys with predecessor pins and rollback receipts. **Owner:** each consumer repository owner. **Prerequisites:** a fresh START-bound plan/mission and scoped adoption receipt per consumer; Graph values are centrally permitted only for the four exact source artifacts. **Estimate:** no ETA until those owner decisions and lane receipts exist. **Caps per lane:** ≤25 paths, ≤100 kB shipped delta, ≤1 new runtime module, <600 lines/module, $0 spend, 0 model tokens. **Completion check:** each consumer independently rejects duplicate/override fixtures and proves generated output, predecessor rollback, and protected integration. **Recheck trigger:** consumer owner grants a scoped lane; native WebMCP test reopens when the browser exposes `document.modelContext`.

### ADLC boundary

Historical as of 2026-10-30. The hosting owner is now identified: `agentic-commerce-os` releases this route. See release 0.9.34 below.

This is an authoring-lane implementation audit, not an Integration Receipt or deployment receipt. PR #6 integrated the central registry and protected-pull-request capability on main at bc1921bbcf56e1abb11fef2593917e5459d58df1; its Integration Gate passed on head 178990d7ac70dd5569287a54dc95195c48d9741e. GitHub protection readback confirms required pull requests, strict Integration Gate, admin enforcement, and zero required approvals. PR #5 remains open at old head a1c56f8ba3c3b8892897fcdbf6d61ed09784b6b7 and conflicts with current protected main; its registry content is already represented by merged PR #6. The active AOS-pinned audit candidate is 1e9323a, based directly on protected main and limited to the four exact selected paths; native transplant completed after PR #649 repaired predecessor-cache ancestry. It remains unpublished and has no PR binding. AOS workflow root sequence 32 binds the exact lane member as the production release target, but deployment/runtime evidence and an owner-bound delivery disposition are absent. GitHub repository metadata identifies a live homepage and the route returned HTTP 200; GitHub Pages is disabled, with no GitHub deployment record/environment and no identified external-host deploy owner. Candidate paths include package and HTML changes, so the docs-only no-deploy exemption does not apply. Do not treat source publication as deployment or END ADLC closeout. PR #647 merged the recovery plan at 77b4a99a8bce0d88e8bafc384d676bc593117518; source PR #649 merged at 2bf74425791761c3253e8112a181ed496c1cdf91 after test and budgets passed at 6709c626f2eed0a160cb21b8d870acc045180e5e; the central dev-only AOS dependency pins that merge. No consumer migration, public release, or deployment is claimed. PR #5 remains open pending separate disposition. Deployment, runtime readback, rollback, and cleanup receipts remain separate.

## GTM

| Rank | Segment / offer hypothesis | Evidence and next check |
|---|---|---|
| 1 | Teams with repeated multi-repository token drift; free/FOSS local registry and adoption checks. | Unvalidated. Time five tasks and interview maintainers only under separate outreach authority. |
| 2 | Voluntary one-time US$1 sponsorship with no feature restriction. | Hypothesis only; no payment request or collection in this scope. |
| 3 | Hosted catalog or recurring support tier. | Excluded until repeated use, cost, rights, and willingness to pay are measured; no paid plan/add-on/overage in this MVP. |

No revenue, market size, ROI, or time savings are claimed. Revenue and buyer evidence are separate from source integration and browser acceptance.

## C01–C16 coverage

**Join:** `DESIGN-TOKEN-ADOPTION-001@0.9.17` · **Owner:** Design-system product function · **As of:** 2026-11-03. **0:** four existing product/governance owners are grounded at exact revisions; shared icon sizing now has one Design System owner candidate; drift pain and willingness to pay are not measured. **1:** resolve one key to one owner and pin in ≤5 minutes in a five-task pilot; observation not run.

| Domain | Disposition | Evidence / gap | Owner and next check |
|---|---|---|---|
| C01 Purpose, customer, pain | covered | P1 discovery/drift hypothesis; interviews absent. | Product · time five tasks before baseline. |
| C02 Market, timing | covered | Segment and buyer count unknown. | Product · source fit before sizing. |
| C03 Offer, alternatives | covered | Free/manual and FOSS alternatives identified; WTP unknown. | GTM · test after repeated use. |
| C04 Product, experience | covered | Local responsive/offline/search/section evidence recorded; shared MCP/WebMCP contract passes; native WebMCP support, repeatable accessibility checks, and manual contrast review remain open. | UX · close DS-07/10. |
| C05 Architecture, data | covered | Four owners grounded; the focused scan identifies duplicate Commerce Graph declarations, one Commerce Base token override, and ten Graph same-context conflicts. Base/Graph consumers have no central pins. | Architecture · DS-01/03/04. |
| C06 Quality, security, AI | covered | Commerce/Base MIT evidence, exact Graph file grant, local/offline evidence, and $0/no-model boundary are recorded; Graph's broader source classification remains private. | Security · DS-05/06. |
| C07 Decisions, tradeoffs | covered | Central governance, native owners, generated consumers selected. | Architecture · review ADR-01 after inventory. |
| C08 Smallest validated slice | covered | Registry, partial singleton checks, local UI, and loopback dev server are dev-proven. | Product · close DS-01–DS-04/10. |
| C09 Acquisition, retention | covered | Five-task discovery; no channel or repeat-use evidence. | GTM · observe pilot. |
| C10 Operations | covered | Commerce pin and local/offline checks exist; no consumer rollback receipt or protected release evidence exists. | Operations · DS-03/08. |
| C11 Organization, obligations | covered | Native owner and rights gates recorded; legal review open. | Product · resolve before public release. |
| C12 Financial viability | covered | $0 spend target; labor/hosting allocation unknown. | Finance · record actual cost only. |
| C13 Capital, milestones | covered | No funding or recurring offer; optional $1 sponsorship untested. | Product · no collection in MVP. |
| C14 ADLC execution | covered | PR #6 integrated the registry and protected PR capability at bc1921bbcf56e1abb11fef2593917e5459d58df1; strict Integration Gate is active on main. PR #5 remains open and conflicts with main, while its central registry code is already integrated. The current local AOS-pin/audit successor is 1e9323a on protected main with the exact selected four-path delta; PR #649 repaired predecessor-cache ancestry and its merge commit 2bf7442 is pinned as a dev dependency. The candidate remains unpublished because its mixed-scope workflow has no owner-bound delivery disposition; its configured homepage is live but external hosting ownership is unidentified, and no deployment/no-deploy authority is inferred. PR #647 merged the recovery plan at 77b4a99; PR #649 required test and budgets passed on head 6709c626f2eed0a160cb21b8d870acc045180e5e. Commerce #174 remains open at its prior plan head; Base #18 remains open and green at older head 20322380f90e9ade3de36fb3b0c23ded821b81d2; the newer Base lane agent/device-0232231d4a19/design-system-token-adoption-040 is published at 6897f9aa3ccab5df822efd068044a322ff7d6b7d; npm run check passed on its clean tree, but it has no PR because its AOS profile lacks protected-integration:pull-request. Graph PR #1849 is open at refreshed head 84e656bbccb5ab5c5bf4a2150696a939ae9d4af3 on current base cce8615b603d069933548cd52de3fb494193ad03; docs-contract and Integration Gate passed on that exact head. Graph END ADLC is still blocked because the mounted/local lane and PR head are 84e656b, while its cached published record binds 513d08f; provider-refresh refuses the merge because its first parent is 65eac6c, not the cached head, so no cache/ref repair was applied. AOS PR #648 remains open at 798f3c9e84d086e19f9cd847897eab88bf23e486 on base 77b4a99a8bce0d88e8bafc384d676bc593117518; it is now behind protected main at 2bf74425791761c3253e8112a181ed496c1cdf91 after PR #649. Its test and budgets checks are green on the exact head but predate the new base; it remains unmerged and unauthorized for update or merge. Consumer migrations and rollback receipts are absent. The focused CSS scan found Commerce duplicate Graph declarations, a Commerce Base override, and Graph same-context conflicts; Graph PR #1239 remains conflicting over token sources. No deployment authority is inferred. | ADLC owner · bind the external hosting owner and delivery disposition for the central candidate, then complete owner-scoped consumer migrations and rollback evidence. |
| C15 Audience projections | deferred | No validated buyer or financial inputs. | Product · revisit after pilot and WTP evidence. |
| C16 Learning, next increment | covered | Five-task baseline remains unmeasured; next increment is cross-source conformance and owner-scoped migrations. | Product · record pilot and same-plan successor after evidence. |

**Coverage:** 16/16 dispositioned; 15/15 applicable covered; 1 deferred; 0 not applicable. Revisit at baseline, MVP acceptance, and audience handoff; unknowns remain gaps.

## Evidence and references

- PRD/TAD/ADR/MVP/GTM guidelines 3.5.0 · SHA-256 `4c7b9cfce239e0fba3b1ef560aba81e634dbea7d18213a2d1c7d7261736d8541`. Version 3.6.0 is published; this plan has not been reviewed against it.
- Core templates 1.5.0 · SHA-256 `862369425974a704529164c02973a7ccb98b94d9a4eea73e347c8b4b57aa7966`.
- MCP transport contract · [official specification, 2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · local stdio uses newline-delimited JSON-RPC; no HTTP service is needed for this slice.
- WebMCP contract · [Web Machine Learning Community Group draft](https://github.com/webmachinelearning/webmcp/blob/main/index.bs) and [Chrome for Developers guidance](https://developer.chrome.com/docs/ai/webmcp/) · progressive enhancement and API support remain browser-dependent.
- Predecessor plans `DESIGN-TOKEN-ADOPTION-001@0.3.0` and `@0.2.0` · exact path and revision in `parent`.
- Local implementation audit and evidence are recorded in the MVP section above; predecessor source SHA is `a1c56f8ba3c3b8892897fcdbf6d61ed09784b6b7` and the original protected base is `9dd6c3a98621aaebdf2a36187d3aa9272c27fbee`.
- Source commits, paths, and file digests in the Codebase Grounding Record; all are inspection evidence only.

## Shared row and toolbar geometry — 2026-11-06

The existing shared-ui profile v0.2.0 owns one responsive row metric: 38px on desktop and 54px for coarse pointers or widths up to 768px, matching the existing Graph compact toolbar surface. Base owns table cell/header geometry; Graph toolbar and table consumers use the same generated variables and Base metric adapter; Commerce consumes the exact offline artifact. Density inputs remain compatible and do not define competing heights. No renderer, service, dependency or separate token inventory is added. Consumers pin the exact source/projection and retain prior artifacts for rollback. Source/local integration only; production activation is not selected. Acceptance requires desktop/touch toolbar-header-row equality, sticky ancestor alignment, pivot, menus, editing and native consumer checks.

## Shared body typography and KTV alignment — 2026-11-07

Shared-ui v0.3.1 extends the existing singleton profile with the Graph toolbar body role (14px/20px), existing sans/mono stacks, and the existing responsive three-column key/type/value tracks. Base owns panel/table CSS consumption; Graph retains its shared React KTV renderer and generated headless font metadata; Commerce consumes the same pinned offline artifacts. The role uses 0.875rem/1.25rem to preserve 200% user text scaling. Body/help/field content uses this role; semantic headings and source-code fonts retain their purpose. Row heights remain 38px/54px. No font download, package, alternate renderer or network service is added. Candidate acceptance requires exact profile digests, native checks, live desktop/narrow field alignment and panel-tab inspection. Source/local delivery only; no production activation or whole-repository parity is inferred.

## Container-aware KTV sizing

The existing shared UI profile owns KTV track sizing, its container-width breakpoint and the default field-panel width. Native consumers reuse its generated offline CSS and the Graph headless row/container owner. Below the declared row breakpoint, Key and Type share the first line and Value spans the next; viewport width does not select competing track values. Long keys retain their complete text in the existing hover/focus help. Data, actions, bounds and body typography remain with their current owners. Consumer pins advance together with exact predecessor rollback; scoped Dev verification does not claim whole-product or production parity.

## Shared dropdown and textbox geometry

Shared-ui v0.5.0 extends the existing singleton profile with control height (28px desktop / 48px touch), 8px inline padding, 6px radius and focus geometry. The generated utility and opt-in native field scope apply the same 14px/20px body role; hidden, file, selection, range and color inputs keep their own semantics. Textareas retain multiline resizing. Existing product themes own colors; Base owns the shared keyboard menu and native/React adapters. Base, Graph and Commerce pin the exact generated offline projection; no second control implementation, new dependency or hosted token fetch is introduced. Validate registry/CSP/unique-token checks, native consumer checks and canonical desktop/mobile control measurements. Source merge and local Dev evidence do not claim Production activation; recovery restores exact predecessor source/pins without touching origin data.

## Shared opened dropdown menus

The shared-ui v0.6.0 profile adds menu minimum width, viewport edge gap, surface padding and option gap. Its generated surface/option/hover/selected/focus CSS is the single presentation owner. Every menu surface caps its block size to the dynamic viewport minus the shared edge gaps and scrolls longer choices. Base owns the headless menu lifecycle, keyboard/typeahead, native form adapter and React adapter; Graph toolbar/field menus and Commerce consume it with exact offline pins. Preserve product labels, values, callbacks, validation, reset, grouped/disabled options, host overlays and data. Remove copied menu behavior and native popup variants from the adopted surfaces. Verify opened desktop/mobile menus and native consumer checks. Shared CSS is capped at 8000 bytes; no runtime network, dependency, storage migration or Production activation is introduced.

### Single editable token-value source — 2026-11-07

Shared UI validation binds the closed key/type inventory and safe CSS grammar; defaults are authored only in the profile JSON. Changing a valid value requires one owner edit and regenerated immutable consumer pins, without a parallel validator value table. The Base profile projection also targets shadow hosts so the shared browser adapter can inherit its nine canonical roles instead of redeclaring them. Consumer schemas, state, user-entered colors and effect authorization remain with their native owners. No new application JS module or Production effect is selected.

Graph adoption uses 137 centrally authored shared/root roles, including theme, responsive aliases and reduced motion. Graph retains behavior and metadata APIs; its pinned JSON/CSS projections contain no editable defaults. Eight exact token-source hashes retain attribution. Base registered defaults likewise originate here. Consumers must reject projection drift and local registered declarations; rollback restores pins and assets together.

Profile source links bind exact Design System commits containing the registered JSON, separately from the retained Graph/Base origin evidence. Validation compares all three product profile byte streams with those central Git objects; the browser displays a resolvable central source rather than an origin repository that never contained the profile file.

### Shared KTV/icon ownership (0.9.27)

The existing shared profile also projects the KTV row/cell layout, typography and responsive tracks. A central, validated SVG library owns 61 reusable Lucide 0.562.0 glyphs with retained ISC/MIT notices, exact digest and offline catalog preview. Base owns one framework/native rendering utility; Graph retains product semantic aliases and help metadata as adapters. Consumers pin this owner rather than duplicate artwork or CSS. Unsafe SVG attributes, duplicate artwork and stale projection bytes fail. Rollback restores producer pins and generated assets together; no user state is migrated. Source/local verification remains separate from Production.

## Central typed rows — reference implementation (0.9.29)

**PRD:** Users need to discover and edit typed facts consistently in existing panels and the Commerce SME editor. One Key–Type–Value row must expose its key, accessible type and existing value control on desktop, narrow containers and offline browsers. Current buyer demand and willingness to pay for this consistency improvement are unmeasured.

**TAD:** Design System owns one immutable cell descriptor in `site/key-type-value.js`, a native DOM adapter at `agentic-design-system/ktv`, and a thin React adapter at `agentic-design-system/react/ktv`. Both reuse the existing shared-ui CSS, tracks, typography and responsive breakpoint. Products supply content, field metadata, controls, events and state. The native adapter moves existing controls without cloning, rebinding or storing them; invalid or cross-document cells fail before mutation. React remains an optional peer and is never loaded by native forms.

**ADR:** Move Base’s semantic KTV renderer to Design System; Graph retains only data, help, selection and typed-control bindings. Remove Base’s KTV implementation and exports; forbid forwarding Base APIs, local KTV grids, copied markup or geometry overrides. Commerce consumes an exact immutable native projection checked by its existing release verifier. Canvas OS consumes the Graph UI and documents the same owner; it creates no separate renderer. Owner source integrates before consumer pins advance.

**MVP and acceptance:** KTV-01 native controls retain identity, events, labels and values; KTV-02 invalid rows fail atomically; KTV-03 React and native share the descriptor without a reverse product dependency; KTV-04 all consumers pin the integrated owner and remove replaced implementations; KTV-05 desktop/narrow/zoom/offline live UI preserves product calculations, evidence and baseline protections. `npm run check:design-system` proves KTV-01–03 locally; consumer type/build, conformance and browser checks must supply separate evidence for KTV-04–05. Current consumer migration and live acceptance remain pending at this owner checkpoint.

**GTM and budgets:** Reduce field-entry friction using existing native products before adding any offer or paid service; the first-dollar impact remains unknown. Implementation target is 60 active minutes; refreshed ceiling 40 authored files / 150 KB added plus deterministic projections below 500 KB each, at most three new runtime modules, zero third-party dependencies and zero provider effects. Existing exact shared-owner Git dependencies may advance. This is an on-demand form import; always-load instruction bytes do not increase.

**Delivery and recovery:** Protected source integration, canonical sync, local browser evidence and Production activation are distinct. No deploy is selected. Rollback restores the exact prior producer and consumer pins, projections and adapters together; no user facts are migrated. Keep the existing event, validation, currency, permission and privacy semantics. Recheck each consumer after the protected owner revision becomes available, then record its exact checks and remaining gaps in the existing consumer adoption record.

### Native row normalization — reference implementation

Local Commerce verification exposed browser default definition-list margins that Graph’s CSS reset already removed. The shared row rule now explicitly owns zero outer margin so native and React rows use the same profile without consumer resets. No track, field value, font, control, behavior or dependency changes. The existing generator and public projection checks bind the regenerated CSS digest. Consumer pins advance together after protected source integration; this is scoped local consistency, not Production or whole-product parity.


## Shared hover ownership — 0.9.30

**PRD:** Contributors currently maintain Graph tooltip/title lifecycles and key/value help builders alongside independent chart hover visuals. A contributor must be able to hover or focus a field and receive one readable, bounded help surface across Graph, Base, Commerce and the Canvas-hosted Graph UI. Preserve labels, values, product callbacks, graph content, pin/resize behavior, offline use and keyboard dismissal. Buyer pain and willingness to pay remain unmeasured; this is the existing free developer workflow, with no new commercial claim.

**TAD:** `site/hover-text.js` owns the action/outcome and Default/Min/Max/Interval grammar, semantic text roles and pure placement functions. `site/hover.js` owns the native DOM lifecycle, dynamic title delegation, focus associations, viewport constraints and disposal. `packages/react-hover` only binds refs, product props and React portal content to that native owner. `site/hover.css` consumes the shared-ui profile's hover palette, typography, edge gaps, widths and layer. The legacy Graph palette contains references to these values, not a second editable palette. There is no reverse product dependency, runtime network request, storage migration or new framework dependency for native clients.

**ADR:** Remove Graph's generic Tooltip, title delegate, placement utilities and reusable text builders after consumers import the exact integrated Design System API directly. Product constants, graph data/schema resolution, content and view-state callbacks remain with their products. Base chart tooltips and native consumer field help reuse this owner. Canvas reuses its embedded Graph runtime and records the same central owner; it does not introduce a renderer. Generated offline assets are immutable projections, never authored forks. The user's 2026-11-17 instruction grants this scoped migration from Graph `e64cf69dc1196fc6f50806784fe21013e7dc6801`: Tooltip, NativeTitleTooltip, tooltipUtils, and only the generic builders preceding the product constants in config-copy/tooltips. Existing token source grants remain separately bounded.

**MVP / VCCs:**

| ID | End state | Check and evidence |
|---|---|---|
| HOVER-01 | Native and React use one lifecycle and grammar without importing a product. | `node --test scripts/hover.test.mjs`, consumer typechecks and native/React interaction checks. |
| HOVER-02 | Every theme uses the central inverse palette; local hover palette forks are absent. | Registry/projection checks, consumer conformance and light/dark computed-style observations. |
| HOVER-03 | Focus/hover exposes one accessible description; Escape, dynamic title edits and disposal retain authored attributes. | Existing Graph title-delegation tests plus live native/React checks. |
| HOVER-04 | Long help stays inside desktop/narrow/zoomed viewports and remains available offline. | Geometry edge tests and bounded live viewport/offline verification. |
| HOVER-05 | All four consumers use the exact integrated owner; replaced code and entry points are removed. | Dependency pins, generated input hashes, required consumer CI and source searches. |

Owner checks and consumer observations establish only their stated scope. Local browser verification is not whole-product parity, provider proof or Production delivery. At this authoring checkpoint, 21 owner tests, strict React bridge typing and the public registry/projection check pass. The native preview passes desktop focus/hover/Escape, 320px dark-mode containment, accessible-label preservation and offline reload. Consumer pins and React/product acceptance remain pending.

**GTM / execution:** Discover the shared API through the existing catalog's hover keys and live field-help preview; activation is one correct local integration, not an inferred purchase. Integrate the owner first, then Base, Graph, Commerce and Canvas in dependency order. Keep source/CI/live evidence separate. Caps: three new shared runtime modules, each under 600 lines and 500 KB; 160 KB authored diff and 140 affected paths across the migration, with generated browser chunks under 500 KB. External waits require exact conditions and rechecks rather than an ETA. Rollback restores the prior exact owner and consumer pins plus their generated assets together; it never clears browser data or restores a forwarding/duplicate hover implementation. No deployment is selected by this increment.

## One independent value per KTV row — 0.9.31

**PRD:** The marked Commerce amount range exposes two independent endpoint values in one row. Each endpoint must have its own visible key, type and editable value while preserving unknown values, labels, bounds and calculations. WTP remains unmeasured; fixing the existing owner is the nearest-built usability slice.

**TAD/ADR:** Extend the existing native and React KTV entrypoints with row-group composition. Each descriptor has a unique stable ID and one value node; both adapters reuse the existing row and shared CSS. Native groups validate all rows before moving nodes. React maps stable IDs to keys. Product labels, state and callbacks stay product-owned. Same-value slider/input controls may share a value cell. Do not add consumer renderers or grid overrides.

**MVP/VCC:** KTV-06 one independently editable value per row, including minimum/maximum; KTV-07 stable control IDs, values, labels and events survive composition; KTV-08 invalid groups fail before moving any node; KTV-09 four consumers use the exact integrated owner with desktop, narrow and offline proof. Named checks: owner key-type-value tests, public-release validation, consumer native checks and live UI. Local acceptance remains pending at authoring; Production is not selected.

**GTM/bounds:** Existing planning and settings users can distinguish and edit each amount endpoint. No paid feature, service or dependency; $0 spend, 45-minute first pass, 60 KB authored changes, 100 paths excluding immutable generated projections, no new runtime module, 500,000-byte browser chunk cap. Revisit on failing conformance or observed UI drift. Rollback restores exact prior owner/consumer pins together; user data formats and field IDs are unchanged.

## Shared Markdown and palette — 0.9.32

**PRD:** One owner must supply heading, bold, italic, strike, code, link, list, quote, slash/variable intent, indentation, underline, superscript/subscript, math, highlight, comment, clear formatting and color palette controls across existing workspaces. User instruction on 2026-11-17 authorizes centralizing Graph's reusable implementation. No new paid offer or demand claim is made.

**TAD/ADR:** Design System owns semantic command/syntax records, selection transforms, engine configuration, native controls and thin React bindings. Hosts inject their existing parser/plugins and retain product document state, command execution, sanitization and overlay geometry. React mounts the same native toolbar/palette. Exact pins and immutable projections replace generic consumer implementations. No reverse product dependency, provider effect or runtime network.

**MVP/GTM:** Transform, parser and color contracts have named owner tests in `scripts/markdown.test.mjs`; public-release and registry checks remain required. Consumer cutover and live desktop/mobile evidence must be recorded after integration; this source alone does not prove them. Four authored runtime modules, 150 KB authored cap, 45-minute implementation bound; CI waits are separate. Consumers roll back by reverting exact pins. Development evidence remains separate from production delivery.

## Map route list — 0.9.33

**PRD:** A person comparing nearby places needs each journey's time and distance, and needs to know whether it follows streets or is a straight-line estimate. The existing callout summarises only the active route.

**TAD/ADR:** `createMapRouteList` in `site/map-panel.js` renders host-supplied journeys as a keyboard-operable list with one optional selection. Each row requires visible basis text and an `estimated` flag. The host owns routing, wording, order, the drawn line and any show or hide control. It reuses map-panel tokens and the 48px touch target. No map engine, data source or dependency is added.

**MVP/VCC:** ROUTE-01 every row states its basis; ROUTE-02 selection toggles and survives an update only while its ID remains; ROUTE-03 invalid rows are refused without changing the list; ROUTE-04 the empty state is visible text. Owner tests are in `scripts/map-panel.test.mjs`. A 360px render in light and dark was checked locally. Consumer adoption and live acceptance are open.

**GTM:** Existing map users only. No new offer or demand claim. Rollback removes the export before any consumer pins it.

## Registry catalog and Production delivery — 0.9.34

**PRD:** A contributor needs to find a token, component or icon, see its light, dark and black values, and learn where it is used without opening the source. The earlier page listed owners and profiles but did not show token values by purpose.

**TAD:** The page is one searchable catalog with a section list beside one sheet each for colors, typography, spacing, corner radius, shadows, sizing, layout, layering, motion, borders, components, assets and token owners.

- `site/registry-query.js` owns the section routes. `site/token-catalog.js` sorts pinned tokens and stores no values. `site/component-catalog.js` names each component, its React bindings, and how it is found, imported and used. `site/registry-previews.js` mounts each native component once.
- Usage notes and named text styles are read from the loaded stylesheets, so the page keeps no written copy of where a token is used.
- `CORE_FILES` in `site/sw.js` is the only list of page files.
- The layout follows the [Agentic Design System artifact](https://claude.ai/artifact/NHGJxNs7BFVW7Q22gJbHWb). All 236 tokens present in both had identical values when compared on 2026-12-25. The page keeps the system font stacks, the blue selection role, and its own Borders and Token owners sections.

**ADR-02 — Production route owner.** `agentic-commerce-os` owns the build, deployment, verification and rollback of `airvio.co/agentic-design-system`. It uses a dedicated Pages project and edge Worker. The `huijoohwee` mirror does not serve this route, so do not add a `content/agentic-design-system` copy there. Rejected alternative: mirror the page as `agentic-graph` does. The Worker already owns the route, so a mirror would be an unused duplicate.

**Update order** (0.9.36 adds Base)**:** design system `main` → `agentic-os` owner catalog → `agentic-graph` pin → `agentic-commerce-os` pin, projections and Graph artifact → Design System Route Release. Commerce rejects a panel stylesheet that differs from Graph's. The final step needs a person to approve the `production` environment.

**MVP/VCC**

| VCC | Acceptance | Evidence · 2026-12-25 |
|---|---|---|
| CAT-01 | Every pinned token appears once in one section. | `scripts/single-owner.test.mjs`; 278 tokens. |
| CAT-02 | Every section, group, token, text style, preview and icon has a unique annotation target. | Browser check on desktop and phone; 440 targets. |
| CAT-03 | Each listed React name is a real export and appears once. | `scripts/single-owner.test.mjs`. |
| CAT-04 | A release contains every file the page loads. | Commerce release tool and `test/domain/design-system-release.test.mjs`; 62 files. |
| CAT-05 | A repeat visit gets an unchanged file without an error. | Commerce edge test, and release readback on Dev and Production. |

**Delivery receipt**

| Item | Value |
|---|---|
| Source | `b14ff0bf1b84e6cfbe8c483b18a4f4f785a91ef5` (#234, #235) |
| Release candidate | `agentic-commerce-os` `80b1c98156c1f58d53e3f336ec652a8092b1d35d` (#411, #412, #413) |
| Payload | 62 files, 530,140 bytes, SHA-256 `6c61c5b05cd1cffdeb1044b99e0b147be1e54a397125a78b3d721a2aa79092c8` |
| Release run | [51766942447](https://github.com/huijoohwee/agentic-commerce-os/actions/runs/51766942447), approved by the owner; Dev and Production readbacks passed |
| Deployment receipt | SHA-256 `58c1c8608088f29f0c5acfcee91a2d5ec2f9f4aaade2719967d0baf866b02822` |
| Production Worker version | `f28a4262-f757-4981-904c-211e73be3726`, active 2026-12-25T10:03:04Z |
| Live check | Three page loads: 278 tokens, 24 components, 76 icons, 440 targets, no failed requests |

The registry page is `production-verified` for this source and payload. The plan's `delivered_rung` stays `undocumented` because consumer migrations and the wider product outcomes above are not delivered.

**Incident:** the first release, [run 51758912535](https://github.com/huijoohwee/agentic-commerce-os/actions/runs/51758912535), passed its checks but left the live page unreliable from about 09:09 to 10:03 UTC. The edge route answered 502 when a browser rechecked a file it already held, because it treated a 304 as a redirect. The rule predates this release, and the rebuilt page exposed it by requesting some files twice in one load. #412 fixed the route and added a repeat-visit readback. #413 made that readback wait for a deploy to reach every server.

**Rollback:** the predecessor on this route is Worker version `7b6f451e-1c93-4ac6-9a66-7d14419107b3`, which has the 502 fault. Recover forward with a corrected release instead of restoring it.

**Consumer adoption:** `agentic-sheets` pins this source since 2026-12-25 ([agentic-sheets#99](https://github.com/huijoohwee/agentic-sheets/pull/99)). Its first attempts failed because pin promotion left the per-file digests in its receipt unchanged; [agentic-os#1060](https://github.com/huijoohwee/agentic-os/pull/1060) and [#1063](https://github.com/huijoohwee/agentic-os/pull/1063) fixed that. This is source adoption, not evidence of a Sheets deployment.

**Open gaps**

- In windows about 1,050px wide, see-through color values wrap mid-code.
- Offline use is checked in local Chrome only, not on the live site.
- DS-07 accessibility evidence, the five-task pilot and consumer rollback receipts remain open.

**GTM:** No new offer, price or demand claim. The live catalog is available for the five-task lookup pilot, which has not been run.

## Consumer pin promotion — 0.9.35

**PRD:** A maintainer changing a shared style needs every consumer to receive it without editing each repository by hand. Until 2026-12-25 promotion stopped whenever the design system pin moved in `agentic-commerce-os` or a vendored design file changed in `agentic-sheets`.

**TAD:** `agentic-os` owns promotion. Its pin workflow reads the owner catalog and opens one pull request per consumer, which merges itself once that repository's rules are met.

- Commerce writes its own shared UI receipt in `sync-source`. Promotion leaves that receipt alone, then checks it against the static release ([agentic-os#1058](https://github.com/huijoohwee/agentic-os/pull/1058)).
- Sheets lists a digest for each vendored file. Promotion advances each one after matching the old and new bytes to their owner ([#1060](https://github.com/huijoohwee/agentic-os/pull/1060)).
- The design consumer matrix registers each delivered stylesheet copy. An altered copy is still refused ([#1057](https://github.com/huijoohwee/agentic-os/pull/1057), [#1063](https://github.com/huijoohwee/agentic-os/pull/1063)).

**MVP/VCC**

| VCC | Acceptance | Evidence · 2026-12-25 |
|---|---|---|
| PROMO-01 | A design pin advance prepares a Sheets update with matching digests. | [agentic-sheets#99](https://github.com/huijoohwee/agentic-sheets/pull/99) merged by the workflow; 15 vendored files match their owner. |
| PROMO-02 | A design pin advance prepares a Commerce update. | Replay on Commerce data from before the manual update. A live design pin advance has not run yet. |
| PROMO-03 | A file whose bytes cannot be proven stops the update. | `scripts/sheets-design-receipts.test.mjs` in `agentic-os`. |
| PROMO-04 | Registered consumers finish one promotion run without an error. | [Run 51784244031](https://github.com/huijoohwee/agentic-os/actions/runs/51784244031). |

**Adoption state · 2026-12-25:** `agentic-graph`, `agentic-commerce-os`, `agentic-sheets` and `agentic-base` pin `b14ff0b` on `main`. Source adoption is not a release of those products.

**Still manual in Commerce:** refresh the Graph artifact when a shared panel style changes, and add files that are new to the registry page to the release list.

**Open gaps**

- The Commerce app at `airvio.co/agentic-commerce-os` was last released on 2026-11-29. Five stylesheets merged in [agentic-commerce-os#411](https://github.com/huijoohwee/agentic-commerce-os/pull/411) are therefore not live there: `floating-panel.css`, `graph-data-view.css`, `panel-section.css`, `planning-explorer.css` and `skills-commands.css`. The registry page itself is live.
- The Commerce delivery ledger has no row yet for the 0.9.34 registry release (#412, #413).
- The gaps listed under 0.9.34 remain open.

**GTM:** No new offer, price or demand claim. Rollback of a consumer update is a revert of its promotion pull request. The next promotion run proposes the current pins again, so correct the source first.

## Shared parts and a smaller token set — 0.9.36

**PRD:** Products still built their own buttons, fields, notices, menus and dialogs, and long row labels were cut off with no sign that text was missing. A contributor needs one part for each job, and a person reading a panel needs the whole label.

**TAD:** Counts compare the 0.9.34 release with source `ad5cbc2`.

| Part of the catalog | 0.9.34 | Now |
|---|---:|---:|
| Tokens | 278 | 302 |
| Components | 24 | 47 |
| Icons | 76 | 127 |
| Annotation targets | 440 | 557 |

- **Actions, fields, switches and feedback** ([#310](https://github.com/huijoohwee/agentic-design-system/pull/310)): each has a native module and a React binding.
- **One widget card** ([#313](https://github.com/huijoohwee/agentic-design-system/pull/313), [#315](https://github.com/huijoohwee/agentic-design-system/pull/315)): canvas widgets, probe questions and media panels use it.
- **Command ribbon, menu, dialog, zoom control and worksheet marks** ([#316](https://github.com/huijoohwee/agentic-design-system/pull/316)): a guard test fails if a second file opens a modal dialog, draws a resize edge or replaces the context menu.
- **Review bar and document page** ([#318](https://github.com/huijoohwee/agentic-design-system/pull/318)).
- **Tables, pictures and evidence:** frozen panes and column resize ([#283](https://github.com/huijoohwee/agentic-design-system/pull/283)), a media grid ([#288](https://github.com/huijoohwee/agentic-design-system/pull/288)), and dashboard metric, figure, table and note kinds ([#294](https://github.com/huijoohwee/agentic-design-system/pull/294)).
- **Readable color roles** ([#261](https://github.com/huijoohwee/agentic-design-system/pull/261)): the release check fails on a second value for a token.

`site/component-catalog.js` holds the guidance for each component. It is not repeated here.

**ADR-03 — Remove a token instead of keeping an alias.** [#317](https://github.com/huijoohwee/agentic-design-system/pull/317) removed 25 shared tokens that were unused, were aliases, or were read by one file. Four duplicate colors keep their names and refer to one source. The panel width is now `--agentic-panel-width`; `--agentic-ktv-panel-width` and `--agentic-floating-panel-radius` are gone. Rejected alternative: keep the old names as aliases, which leaves two names for one value. Consequence: a consumer must replace a removed name when it moves its pin. Focus outlines, primary buttons and danger text are slightly more vivid, and tooltip corners are 6px instead of 4px.

**Update order:** design system `main` → `agentic-os` owner catalog → `agentic-base` pin and profile copy → `agentic-graph` pins for the design system and Base together → `agentic-commerce-os` pin, projections and Graph artifact → Design System Route Release. This replaces the order in 0.9.34. Graph's data view build refuses a shared profile that differs from the copy in Base, so Graph cannot move alone.

**MVP/VCC**

| VCC | Acceptance | Evidence · 2027-01-01 |
|---|---|---|
| PART-01 | Each component appears once, with guidance and a live preview. | `scripts/single-owner.test.mjs`; 47 components. |
| PART-02 | A second modal dialog, resize edge or context menu fails the release check. | `scripts/single-owner.test.mjs` and `scripts/command-surfaces.test.mjs`. |
| PART-03 | A long row label wraps and stays readable. | [#317](https://github.com/huijoohwee/agentic-design-system/pull/317) owner tests; the Help panel in Graph was checked in a browser for [agentic-graph#2609](https://github.com/huijoohwee/agentic-graph/pull/2609). |
| PART-04 | Graph, Base and the design system share one profile copy. | [agentic-base#262](https://github.com/huijoohwee/agentic-base/pull/262) and [agentic-graph#2607](https://github.com/huijoohwee/agentic-graph/pull/2607) merged with `ad5cbc2`. |

**Adoption state · 2027-01-01**

| Repository | Version on `main` |
|---|---|
| `agentic-graph`, `agentic-base`, `agentic-sheets` | `ad5cbc2` (current) |
| `agentic-commerce-os` | `4ec051a`, before the token removal |
| `agentic-canvas-os`, `agentic-gateway` | `215f188`, before the widget card |

Source adoption is not a release of those products.

**Closed since 0.9.35:** Commerce now records the 0.9.34 registry release in its delivery ledger ([agentic-commerce-os#418](https://github.com/huijoohwee/agentic-commerce-os/pull/418), [agentic-commerce-os#419](https://github.com/huijoohwee/agentic-commerce-os/pull/419)).

**Open gaps**

- `airvio.co/agentic-design-system` still serves the 2026-12-25 release, so nothing in this increment is live there.
- The Commerce app was last released on 2026-11-29. The five stylesheets named in 0.9.35 are live there in their November versions, not the merged ones.
- The Commerce pin moved through authored pull requests. PROMO-02 still has no live run of the promotion workflow.
- In windows about 1,050px wide, see-through color values still wrap mid-code.
- DS-07 accessibility evidence, the five-task pilot and consumer rollback receipts remain open.

**GTM:** No new offer, price or demand claim. To roll back a consumer, restore its previous design system and Base pins together.

## Shared parts that design skills can find — 0.9.37

**PRD:** An agent that follows a general design skill searches before it builds. The registry compared the whole phrase with each field, so `focus ring`, `primary color` and `panel radius` found nothing, although each has a token. The agent then had reason to add a second one. The registry was also reachable only by a command run in this folder.

**TAD:**

- **Search** tries the exact phrase first. Only when nothing holds it does it look for records that hold every word, so each common name still leads to one component. A token also answers to its section and that section's other names, such as `border radius`.
- **Sections** list their contents. `design_registry_get` with `section:/colors` returns each token with its light, dark and black value, resolved as the page shows them. `section:/components` returns every component. An audit needs one call for each section.
- **Entry points:** `.mcp.json` and `.claude-plugin/plugin.json` start the same read-only server. Its instructions say what is fixed and what is free, so no design skill is copied, changed or named here.
- **Tokens:** `--divider-color`, `--divider-height`, `--island-bg-rgb`, `--island-border-color`, `--padding` and the three `--kg-workspace-header-*` spacings are gone. No source, page or built bundle in 17 repositories reads them. The Graph profile goes from 134 to 126 tokens and the registry from 302 to 294.

**ADR-04 — Put design guidance in the server, not in a skill.** A shared skill would be a second copy of what the registry already holds, and general design skills would not load it. Consequence: an agent gets the guidance only where the server is connected. Rejected alternative: a product design skill in `agentic-skills`.

**MVP/VCC**

| VCC | Acceptance | Evidence · 2027-01-01 |
|---|---|---|
| FIND-01 | Seven everyday phrases return the right token, and an unknown part returns nothing. | `scripts/component-catalog.test.mjs` |
| FIND-02 | The token sections together list every token once. | `scripts/component-catalog.test.mjs` |
| FIND-03 | The project and plugin entries start the same server from any folder. | `scripts/component-catalog.test.mjs` |
| FIND-04 | Every profile matches its pinned source commit and generated stylesheet. | `node scripts/design-registry.mjs check` |

**Closed in 0.9.38:** the second set of status colors noted here is gone.

**Adoption:** consumers keep their pinned copies and lose the eight tokens when they next move their pin. Nothing is deployed.

## One set of status colors — 0.9.38

**PRD:** Success, warning and neutral looked different in notifications than in other shared parts, because the intent palette held a second set of colors for them. The owner asked for one set.

**TAD:** `ui-intent-palette.json` 0.2.0 keeps only `lilac`, `pink` and `orange` under `statuses`. A consumer builds the other five from `intents`, joining `text`, `border` and `bg`:

| Status | Intent | Change people see |
|---|---|---|
| success | success | green becomes emerald |
| info | info | darker text, stronger border |
| warning | warning | yellow becomes amber |
| error | danger | lighter border, softer dark background |
| neutral | neutral | gray becomes slate |

**ADR-05 — The intent colors win.** They already match the shared `--agentic-intent-*` tokens. Rejected alternative: copy the intent classes into `statuses`, which leaves two places to edit.

**MVP/VCC:** `node scripts/design-registry.mjs check` refuses any other `statuses` entry.

**Adoption:** `agentic-graph` reads all five in `themeTokens.ts`. It must build them from `intents` in the same change that moves its palette pin; until then it shows the old colors.

## Headings follow Markdown — 0.9.39

**PRD:** The heading sizes reached only headings with one class. In Graph a plain `h1` or `h2` was 14px and regular while `h3` and `h4` were 16px, so the order was upside down, and about 40 headings repeated the same utility classes.

**TAD:** The tag gives the level and the nearest `data-agentic-heading-scale` gives the sizes: `document`, `presentation` or `interface`. Each level has one size rule in `panel-section.css`. Slides move every level up one step, so twelve slide variables, six slide rules and the second JavaScript size list are gone.

**ADR-06 — A region opts in.** Version updates can merge by themselves, so a default for plain headings would change apps without review. Consequence: each app sets the attribute when it adopts the scale. Rejected alternative: style every heading at once.

**Kept:** the section, collection and dialog title classes also set layout and trimming, so they are not duplicates. The older name `agentic-floating-panel-title` was removed in 0.9.40, after Commerce stopped using it.

**MVP/VCC**

| VCC | Acceptance | Evidence |
|---|---|---|
| HEAD-01 | Each level has one size rule, and slides are one step larger. | `scripts/panel-section.test.mjs` |
| HEAD-02 | Headings that apps already use keep their size, line height and weight. | Browser comparison with the previous stylesheet |

**Adoption:** Graph first, then Commerce, Base and Sheets. Nothing changes in them until they set the attribute.

Shared-skill disposition: no-change — the heading scale belongs to this system and changes no portable procedure.

## Dashboard headings follow the region — 0.9.40

**TAD:** `data-dashboard-primitive="heading"` kept its 30px display size inside a region, so an interface screen still had one large title and Commerce added a rule to override it. Each level's size rule now also matches a dashboard heading inside a region. Outside a region nothing changes.

**MVP/VCC:** HEAD-03 — inside a region a dashboard heading takes the size for its level; `scripts/panel-section.test.mjs` checks each level.

**Adoption:** Commerce removes its override from `commerce-shell.css` after its version pin reaches this release.
