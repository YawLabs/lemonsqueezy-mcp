# lemonsqueezy-mcp

LemonSqueezy MCP server — manage your store, subscriptions, customers, and licenses from AI assistants.

## Architecture

- `src/index.ts` — Entry point. Registers all tools with McpServer, handles version subcommand. Must stay free of top-level await (the `oam compile` binary build emits CJS).
- `src/api.ts` — LemonSqueezy API client. Bearer token auth, JSON:API format, 30s timeout. Also exports `licenseRequest` for the License API (different auth), plus the shared `buildQuery` / `buildInvoiceQuery` / cross-store-note helpers used by the tool modules.
- `src/wrapper.ts` — Sits between the SDK's registered handler and each tool handler. Runs the guardrails in a load-bearing order, then logs and audits. `createToolHandler` is the only production caller path.
- `src/guardrails.ts` — Store allowlist, refund cap, destructive + per-authority-class rate limits. All opt-in via env.
- `src/tools/*.ts` — Tool definitions as exported arrays. Each file covers one API resource domain.

## Build

- **Bundler:** esbuild (`build.mjs`) — single `dist/index.js` with zero runtime deps
- **Type checking:** tsc (separate pass before esbuild)
- **Linter:** Biome
- **Tests:** Node.js built-in test runner (`node --test`)
- **TypeScript:** Strict mode, ES2022 target, Node16 module resolution

## Key patterns

- Tools are arrays of `{ name, description, authorityClass, annotations, inputSchema, handler }` objects
- All tool names prefixed with `ls_`
- Zod schemas for input validation with `.describe()` for each field
- Every tool has MCP annotations: `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`
- JSON:API query params built via `buildQuery({ include, filter, page })`
- Version injected at build time via esbuild `define`
- Optional per-tool hooks on the wrapper: `isDestructive(input)` (per-call destructive verdict), `requiredFilters` (store-allowlist scoping for list-by-parent tools), and `preflight(input)` (input guardrail that must reject *before* the rate limiters — the refund cap uses it)
- A list tool with neither a `storeId` field nor `requiredFilters` is completely ungated by the store allowlist. `tools.test.ts` fails on any new one; the two known cases must disclose it via `crossStoreUngatedNote()`
- Update tools reject an ID-only PATCH locally rather than paying a round-trip for an upstream 422, throwing `ToolInputError` so the wrapper logs it as `validation_error` (client mistake) rather than `exception` (something faulted) or `guardrail_block` (operator policy)
- `redact.ts` guards cycles with an ancestor path *plus* a memo of completed subtrees — the ancestor set alone is O(paths), which is exponential on a shared-reference DAG
- `redact.ts` masks license keys: a key matching the anchored `LICENSE_KEY_RE` (`licenseKey` / `license_key` / `license-key`, any case — never `licenseKeyId`, `license_key_id` or `licenseKeyInstanceId`) becomes `[REDACTED:last4=XXXX]` when its value is a string of 16+ characters, and `[REDACTED]` otherwise (fails closed). It is the single choke point for audited `inputs` in every sink (stderr, the audit ring, the `lemonsqueezy://audit-log` resource) and for `api.ts`'s unrecognized-error-body fallback. The `error` field never passes through it: `api.ts` only accepts a *string* upstream message (`extractErrorMessage`) and redacts the body otherwise, so keep that string check if you touch the error path. Tests derive the expected mask from the exported `maskLicenseKey`, not a hard-coded string. A tool that takes a raw license key must never become destructive (audited) without this mask
- The four predicate tools (`ls_update_customer`, `ls_update_subscription`, `ls_update_license_key`, `ls_update_webhook`) declare static `destructiveHint: true`: MCP clients see only the static annotation, and MCP defines `false` as "only additive updates". `isDestructiveCall` never reads the hint when a predicate exists, so the server-side destructive limiter and audit log stay per call. `tools.test.ts` pins the `destructiveHint: true` set (13), the predicate set (4), the `readOnlyHint: false` set and the full 64-tool class map as SEMVER.md surface — changing one is a SEMVER decision plus a README update, not a test fixup

## Runtime

The published `bin` (`bin/lemonsqueezy-mcp.mjs`) prefers the newest usable oam and falls back to Node, which it runs in-process, so `npx` keeps working for anyone without oam (oam is not on npm). The server itself needs neither: [oam.js](https://oamjs.org) runs it unmodified (verified against 0.9.0 — full handshake, all 64 tools, resource, fetch, identical guardrail errors; handshake and all 64 tools re-verified on the published 0.22.0 through the launcher, sandboxed and not).

**Minimum oam is 0.22.0**, enforced by `OAM_MIN` in `bin/lemonsqueezy-mcp.mjs`. It is a floor, not a claim that 0.22.0 is the latest oam: raise it once a newer oam has been re-verified here (handshake and all 64 tools through the launcher). The launcher asks every oam binary it can see for its version and uses the newest at or above the floor, never the first one found. An oam host below the floor never serves: it hands off, with piped stdio, to the newest usable oam or to Node on `PATH`. Releases before 0.9.0 ran `execFile` arguments through a shell, which is reachable here via `LEMONSQUEEZY_API_KEY_COMMAND`. `LEMONSQUEEZY_MCP_RUNTIME=oam` makes "no usable oam" a hard error; `=node` always means Node. `LEMONSQUEEZY_MCP_SANDBOX=1` (or `true`, any case, trimmed; any other non-empty value stays off with a stderr warning) opts into `--permission` (net limited to the API host, fs denied, child denied unless the key-command feature is configured) and always spawns a fresh oam, even on a supported oam host. `src/launcher.test.ts` evaluates the real `runtimePlan` and `pickNewest` source for the decision, and runs the real bin for the wiring it covers: the newest-oam choice, piped vs inherited stdio, the below-floor handoffs, `OAM_BIN` notes and the failed-spawn fallbacks. A behaviour outside those cases is not pinned just because it is described here.

The cold-start figures previously quoted here (196ms Node vs 424ms `oam run`) are **withdrawn, not restated**: they were taken with the methodology that npmjs-mcp later documented as wrong — timing a binary out of a cargo `target/` directory while it was being rebuilt. Interleaved runs against an *installed* oam put it ahead of Node on the sibling servers. Nothing has been re-measured for this repo, so treat runtime choice here as untimed rather than as a decided cost.

**Keep `src/` runtime-agnostic.** No `oam:`-prefixed imports, tests stay on `node:test`. The moment an oam-only API lands in source, "falls back to Node" stops being true. oam is used at BUILD time only: `npm run check:oam` (tsgo typecheck, faster than `tsc`) and `npm run build:binary:oam` (`oam compile` via `scripts/build-binary-oam.mjs`, ~57 MB). Both write nothing into the npm package.

## Release process

Releases run **locally** from a clean checkout of `main` via `./release.sh <version>`, which does steps 1-8 on the workstation -- lint, test, build, bump, commit, tag, push, npm publish, GitHub release, MCP Registry publish, verify. A workstation publish carries no provenance (`--provenance` is only passed in CI mode). Requires an npm AUTOMATION token in `~/.npmrc` and `gh auth login`, once per machine, `MCP_REGISTRY_TOKEN` set to a classic PAT (`ghp_`) with `read:org` owned by a YawLabs org Owner (no `gh auth token` fallback: the MCP Registry refuses its `gho_` token; pre-flight checks this before anything ships), plus `jq` on PATH (and `curl` + `tar` for step 7's first-use `mcp-publisher` download) and org-admin rights (the rulesets require a PR for `main` and restrict `v*` tag creation; only org admins bypass them). Never `npm login --auth-type=web`: it overwrites the automation token with a 2FA-bound session and the next publish EOTPs. Idempotent; safe to re-run after partial failures.

There is **no GitHub Actions release workflow** in this repo: `.github/` holds only `CODEOWNERS`. CI-on-tag-push (the YawLabs default -- a tag-triggered release workflow runs `release.sh` in CI mode, authenticating to npm via the org-level `NPM_TOKEN` secret) is the intended end state but is not wired up here today; until it is, `release.sh` is the only path.

There is also no push- or PR-triggered CI, no Dependabot, and no nightly integration run — every workflow and the Dependabot config were removed (`823d558`). Lint, typecheck, and tests must pass locally before commit. `npm run test:integration` is on demand only; it needs `LEMONSQUEEZY_TEST_API_KEY` + `LEMONSQUEEZY_TEST_STORE_ID` (and exits 1 when either is unset, rather than skipping every suite and passing) and writes throwaway `ci-test-` resources to a real store.

**Run `npm run test:integration` before cutting a release whenever `src/api.ts` or a tool handler changed.** The unit suite mocks `globalThis.fetch`, so it cannot see upstream schema drift — and `api.ts` sits under every single tool call, meaning a regression there is invisible locally and total in production. Write the `## [Unreleased]` entry in `CHANGELOG.md` by hand too: `release.sh` promotes it to `## [X.Y.Z]` and uses that section as the GitHub release body. When `[Unreleased]` is empty it writes the section from raw commit subjects instead (with a warning), and it fails the release if the section is still missing.
