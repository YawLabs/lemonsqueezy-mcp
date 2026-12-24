# Changelog

## [Unreleased]

## [1.1.9] — 2026-12-23

### Changed
- **The oam floor is now 0.29.0** (`OAM_MIN` in `bin/lemonsqueezy-mcp.mjs`), the latest oam release. 0.29.0 changes no runtime behavior: the v0.28.0..v0.29.0 diff is conformance-harness only (`xtask/` -- the #546 watchdog-probe distinction and two HTTP/2 GOAWAY cases), with every `crates/` runtime file byte-identical between the tags (measured on the local oam checkout: `git diff v0.28.0 v0.29.0 -- crates/` is empty), so nothing in the launcher calls anything new. Verified on the installed oam 0.29.0 (`oam --version` -> "oam 0.29.0") hosted as `oam run dist/index.js`: a full MCP handshake listing all 64 tools, typecheck clean, suite green. 0.28.0 and older are now below the floor and passed over.
- **The Yaw MCP floor is now 1.2.13** (`YAW_MCP_MIN` in `scripts/check-yaw-mcp-floor.mjs`, and the README's "Tested with" line). 1.2.13 still pins `@yawlabs/mcp-compliance` `0.21.5` exactly, so `YAW_MCP_COMPLIANCE_RANGE` is unchanged. 1.2.13's changes are the gateway's own oam floor moving to 0.29.0 plus re-measured 0.29.0 notes: nothing in the server-repo contract changes.

## [1.1.8] — 2026-12-21

### Changed
- **The oam floor moves from 0.27.0 to 0.28.0, so the `lemonsqueezy-mcp` launcher no longer runs the server on oam 0.27.x.** 0.28.0 is runtime and package-manager fixes: `process.execArgv` and `process._eval` for eval flags (and `child_process.fork()` stripping an inherited eval), `Hash#update` on detached or out-of-bounds views hashing as empty, a single read of `windowsVerbatimArguments`, layout-memo invalidation on a writing `fs.open`/`fs.openSync`, the code-cache sweep keeping its newest blob, an O(1) HTTP pool idle reaper, `oam update` skipping a missing optional peer, `oam install` pruning `extraneous` lockfile entries, and a missing `OAM_TRUST_FILE` reported as `OAM-PKG0007` -- with the hostable node-flag tables (`NODE_STYLE_FLAGS`, `SPACED_VALUE_FLAGS`) byte-identical to 0.27.0. Nothing here uses those surfaces, so no code changed. Verified on the installed oam 0.28.0 (aarch64-pc-windows-msvc, `oam --version` -> "oam 0.28.0"): `oam run dist/index.js` completes a full MCP handshake listing all 64 tools (the same 64 as on Node); through the launcher, with and without `LEMONSQUEEZY_MCP_SANDBOX=1` and through `oam run bin/lemonsqueezy-mcp.mjs`, the handshake, all 64 tools, an `ls_get_user` call and the `lemonsqueezy://audit-log` resource all answer; `oam check .` is clean. The `src/secret.ts` re-measure note (`promisify(execFile)` resolving with `{ stdout, stderr }`) was re-measured on 0.28.0 and still holds. An older oam is passed over as before: the server runs on a newer oam or on Node under `auto`, and `LEMONSQUEEZY_MCP_RUNTIME=oam` exits with an error. Launcher, README/CLAUDE claims, the `src/secret.ts` note and the launcher test fixtures moved to the new floor. Run `oam self-update`.
- **The Yaw MCP floor moves from 1.2.11 to 1.2.12** (`YAW_MCP_MIN`, the README's "Tested with Yaw MCP 1.2.12 or newer"). 1.2.12 still pins `@yawlabs/mcp-compliance` `0.21.5` exactly, so the devDependency and `YAW_MCP_COMPLIANCE_RANGE` are unchanged. 1.2.12 is the `yaw-mcp logs --follow` rotation-gap fix plus the gateway's own oam floor moving to 0.28.0: nothing in the server-repo contract changes and no server-side change was needed.
- **TypeScript stays on `^7.1.2`** (no `package.json` or `package-lock.json` change). Re-verified on TypeScript 7.1.2: `tsc --noEmit` is clean, `npm run lint:fix` applies no fixes, and the full `npm test` suite passes (1171 tests, 199 suites, 0 failed, 0 skipped). Dev tooling only; no published output change.

## [1.1.7] — 2026-12-21

### Changed
- **The oam floor moves from 0.25.0 to 0.27.0, so the `lemonsqueezy-mcp` launcher no longer runs the server on oam 0.25.0 through 0.26.x.** 0.27.0 is verified on the installed oam 0.27.0 (aarch64-pc-windows-msvc, `oam --version` -> "oam 0.27.0") hosted as `oam run dist/index.js`: full MCP handshake and all 64 tools listed (same names as on Node). oam 0.27.0 moves the hostable node-flag tables (`--enable-source-maps` / `--no-enable-source-maps`, `--process-timeout`), makes `process.execArgv` list flags in argv order, honors `child.unref()`/`ref()`, starts a POSIX `detached: true` child in a new session (`setsid`), honors `windowsVerbatimArguments` on non-shell Windows spawns, gates unreadable trust files as `OAM-PKG0007`, and caps the V8 bytecode cache (512 MiB default); `oam run`, `oam compile`, `oam check` and `oam self-update` are unchanged, and this server uses only those. `oam check .` is clean and writes nothing into the working directory. An older oam is passed over as before: the server runs on a newer oam or on Node under `auto`, and `LEMONSQUEEZY_MCP_RUNTIME=oam` exits with an error. Launcher, README/CLAUDE claims, the `src/secret.ts` re-measure note and the launcher test fixtures moved to the new floor. Run `oam self-update`.
- **TypeScript moves from ^7.0.2 to ^7.1.2.** `tsc --noEmit` is clean and the full `node --test` suite passes. Dev tooling only; no published output change.

### Internal
- The Yaw MCP floor moves from 1.2.10 to 1.2.11 (`YAW_MCP_MIN`, the README's "Tested with Yaw MCP 1.2.11 or newer"). 1.2.11 still pins `@yawlabs/mcp-compliance` `0.21.5` exactly, so the devDependency and `YAW_MCP_COMPLIANCE_RANGE` are unchanged. 1.2.11's changes are to the gateway's own oam launch surface (its oam floor moved to 0.27.0, `--pending-deprecation` and `--process-timeout` added to the hostable node flags, `--enable-source-maps` reclassified, and the Windows `npx` rewrite gated on the host oam version): nothing in the server-repo contract changes and no server-side change was needed. Tool annotations are unchanged: all 64 tools already carry `readOnlyHint`/`destructiveHint`/`idempotentHint`/`openWorldHint` as booleans, so the 1.2.8-1.2.10 `readOnly`/`confirmDestructive` policies refuse none of them and prompt for the same 13 writes.

## [1.1.6] — 2026-12-16

### Changed
- `release.sh` passes the token to `mcp-publisher login github` in the `MCP_GITHUB_TOKEN` environment variable instead of on the command line (`-token`), so the PAT no longer appears in the process list during the login. Both logins, the first one and the session refresh between publish retries, use it. Release tooling only.
- **The oam floor moves from 0.22.0 to 0.25.0, so the `lemonsqueezy-mcp` launcher no longer runs the server on oam 0.22.0 through 0.24.x.** 0.25.0 is verified through the launcher with `OAM_BIN` pointing at the installed oam 0.25.0 (windows-arm64) and `LEMONSQUEEZY_MCP_RUNTIME=oam`: the MCP handshake, all 64 tools (the same names as on Node), `ls_get_user` answering the missing-key error it gives on Node, and the `lemonsqueezy://audit-log` resource. Under `LEMONSQUEEZY_MCP_SANDBOX=1` the launcher spawned oam under `--permission` and the same 64 tools answered. oam 0.25.0 is a package-manager release: every change between 0.24.0 and 0.25.0 sits in `oam add` / `install` / `update`, the registry client, `.npmrc` handling and `oam_explain`; `oam run`, `oam compile`, `oam check` and `oam self-update` are unchanged, and this server uses only those. An older oam is passed over as before: the server runs on a newer oam or on Node under `auto`, and `LEMONSQUEEZY_MCP_RUNTIME=oam` exits with an error. Run `oam self-update`.
- **The Yaw MCP floor is 1.2.10** (was 1.1.18): `YAW_MCP_MIN`, the README's "Tested with Yaw MCP 1.2.10 or newer", and the `@yawlabs/mcp-compliance` devDependency, pinned exactly at `0.21.5` (the grader Yaw MCP 1.2.10 pins; it was `^0.20.4`). Yaw MCP 1.2.8's `readOnly` tool policy reads the annotations in `tools/list` and refuses any tool whose `readOnlyHint` is not exactly `true`: all 64 tools here carry `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint` as booleans (`tools.test.ts` fails on a missing one), so the policy refuses none of them, and the 13 writes with `destructiveHint: true` are the ones `confirmDestructive` prompts for. Invalid or missing arguments come back as `isError: true` tool results, not JSON-RPC errors. No server code change; the build grades A (100, 50/50, every required check passing) on mcp-compliance 0.21.5. Launcher, docs, test fixtures and release tooling only.

## [1.1.5] — 2026-11-29

### Fixed
- **Reading `lemonsqueezy://audit-log` before any destructive call returns a content item with non-empty text.** It returned `text: ""`, which clients that test the field for truthiness read as an item with neither text nor blob (`@yawlabs/mcp-compliance` failed `resources-read` on it). An empty buffer now returns a single newline, still `application/x-ndjson`: a reader that skips blank lines, as ndjson allows, sees zero records, and the MIME type stays the one SEMVER.md pins. A non-empty buffer is unchanged.

### Changed
- Tool descriptions no longer name other tools by their registered name, which `@yawlabs/mcp-compliance` flags as `security-tool-cross-reference`: `ls_update_customer` describes archiving as the same operation as the dedicated archive-customer tool, `ls_update_subscription` says cancellation is a separate cancel-subscription operation, and `ls_get_variant` / `ls_list_variants` point to the price records filtered by the variant ID. Same guidance, the price warning is kept word for word, and `tools.test.ts` now fails on any description that names another tool. The compliance grade moves from A (98) to A (100) on 0.21.4. Descriptions only.

## [1.1.4] — 2026-11-29

### Changed
- **The oam floor moves from 0.20.2 to 0.22.0, so the `lemonsqueezy-mcp` launcher no longer runs the server on oam 0.20.2 through 0.21.x.** 0.22.0 is verified through the launcher with `OAM_BIN` pointing at the installed oam 0.22.0 (windows-arm64) and `LEMONSQUEEZY_MCP_RUNTIME=oam`: the MCP handshake, all 64 tools (the same names as on Node), `ls_get_user` answering the missing-key error it gives on Node, and the `lemonsqueezy://audit-log` resource, with the server process confirmed as `oam.exe run .../dist/index.js`. Under `LEMONSQUEEZY_MCP_SANDBOX=1` the launcher spawned `oam.exe --permission --allow-net=api.lemonsqueezy.com:443 ... --allow-child-process run ...`, the same 64 tools answered, and a `cmd /c` key command returned a key that the API rejected on 443 with `Unauthenticated.`. An older oam is passed over as before: the server runs on a newer oam or on Node under `auto`, and `LEMONSQUEEZY_MCP_RUNTIME=oam` exits with an error. Run `oam self-update`.
- **The Yaw MCP floor is 1.1.18** (was 1.1.13): `YAW_MCP_MIN` and the README's "Tested with Yaw MCP 1.1.18 or newer". Yaw MCP 1.1.18 still grades with `@yawlabs/mcp-compliance` `^0.20.4`, so the devDependency is unchanged. Release tooling and docs only.
- The `include` examples on `ls_get_order` / `ls_list_orders`, `ls_get_subscription_invoice` / `ls_list_subscription_invoices` and `ls_get_customer` / `ls_list_customers` name the `affiliate` / `affiliates` relationships Lemon Squeezy added in July 2026. Descriptions only; `include` was already passed through as given.
- Development dependencies: @biomejs/biome 2.6.9 (`biome.json` migrated to its schema), @types/node 26.6.11, esbuild 0.28.2. None ships in the package.
- The release pre-flight checks the Yaw MCP floor: `scripts/check-yaw-mcp-floor.mjs` (`npm run check:yaw-mcp-floor`) fails on drift between `YAW_MCP_MIN` 1.1.13, the README's "Yaw MCP 1.1.13 or newer" and the `@yawlabs/mcp-compliance` devDependency (`^0.20.4`, the range Yaw MCP 1.1.13 pins), and warns without failing when a newer @yawlabs/mcp is published. Release tooling and docs only.

### Documentation
- README: a notice that Lemon Squeezy has closed new sign-ups and stops processing payments and shuts down on March 31, 2027, with Stripe Managed Payments as its successor where Stripe supports it.

### Fixed
- The key-command tests in `src/secret.test.ts` and `src/tools/handlers.test.ts` write their `require()` scripts as `.cjs`, so a `package.json` with `"type": "module"` somewhere above the temp directory no longer fails them with "require is not defined in ES module scope". Tests only.

## [1.1.3] — 2026-11-15

### Changed
- **The oam floor moves from 0.19.5 to 0.20.2, so the `lemonsqueezy-mcp` launcher no longer runs the server on oam 0.19.5 through 0.20.1.** 0.20.2 is verified through the launcher with `OAM_BIN` pointing at the installed oam 0.20.2 (windows-arm64) and `LEMONSQUEEZY_MCP_RUNTIME=oam`: the MCP handshake, all 64 tools (the same names as on Node), `ls_get_user` answering the missing-key error it gives on Node, and the `lemonsqueezy://audit-log` resource, with the server process confirmed as `oam.exe run .../dist/index.js`. Under `LEMONSQUEEZY_MCP_SANDBOX=1` the launcher spawned `oam.exe --permission --allow-net=api.lemonsqueezy.com:443 ...`, the same 64 tools answered, and a `cmd /c` key command returned a key that the API rejected on 443 with `Unauthenticated.`. An older oam is passed over as before: the server runs on a newer oam or on Node under `auto`, and `LEMONSQUEEZY_MCP_RUNTIME=oam` exits with an error. Run `oam self-update`.
- **The MCP SDK bundled into `dist` is 1.32.2** (was 1.32.1), the line Yaw MCP 1.1.13 pins.

## [1.1.2] — 2026-11-11

### Changed
- **The oam floor moves from 0.19.1 to 0.19.5, so the `lemonsqueezy-mcp` launcher no longer runs the server on oam 0.19.1 through 0.19.4.** 0.19.5 is verified through the launcher with `OAM_BIN` pointing at the installed oam 0.19.5 (windows-arm64) and `LEMONSQUEEZY_MCP_RUNTIME=oam`: the MCP handshake, all 64 tools (the same names as on Node), `ls_get_user` answering the missing-key error it gives on Node, and the `lemonsqueezy://audit-log` resource, with the server process confirmed as `oam.exe run .../dist/index.js`. Under `LEMONSQUEEZY_MCP_SANDBOX=1` the launcher spawned `oam.exe --permission --allow-net=api.lemonsqueezy.com:443 ...`, the same 64 tools answered, and a `cmd /c` key command returned a key that the API rejected on 443 with `Unauthenticated.`. An older oam is passed over as before: the server runs on a newer oam or on Node under `auto`, and `LEMONSQUEEZY_MCP_RUNTIME=oam` exits with an error. Run `oam self-update`.

### Security
- **zod 4.6.7 is bundled into `dist`, fixing GHSA-mrhx-c7xc-m3w5** (memory exhaustion while validating oversized constrained collections). zod validates every tool's input.
- **fast-uri 3.1.9 is bundled into `dist`** (through the MCP SDK's ajv), fixing GHSA advisories for scheme spoofing, host confusion and relative-reference normalization.
- Transitive dependencies that do not ship in the package are bumped in the lockfile to clear the remaining Dependabot alerts and `npm audit`: hono 4.13.18, @hono/node-server 2.1.7, undici 8.12.4, body-parser 2.4.0, qs 6.17.1, ip-address 10.7.6 (#70).

## [1.1.1] — 2026-10-30

### Changed
- **The oam floor moves from 0.18.0 to 0.19.1, so the `lemonsqueezy-mcp` launcher no longer runs the server on oam 0.18.x or 0.19.0.** 0.19.1 is verified through the launcher with `OAM_BIN` pointing at the installed oam 0.19.1 (windows-arm64) and `LEMONSQUEEZY_MCP_RUNTIME=oam`: the MCP handshake, all 64 tools, `ls_get_user` answering the missing-key error it gives on Node, and the `lemonsqueezy://audit-log` resource, with the server process confirmed as `oam.exe run .../dist/index.js`. Under `LEMONSQUEEZY_MCP_SANDBOX=1` the launcher spawned `oam.exe --permission --allow-net=api.lemonsqueezy.com:443 ...`, the same 64 tools answered, and a `cmd /c` key command returned a key that the API rejected on 443 with `Unauthenticated.`. An oam below 0.19.1 is passed over as before: the server runs on a newer oam or on Node under `auto`, and `LEMONSQUEEZY_MCP_RUNTIME=oam` exits with an error. Run `oam self-update`.
- **`LEMONSQUEEZY_MCP_SANDBOX` accepts `1` or `true` in any case, with surrounding whitespace ignored.** cmd.exe's `set LEMONSQUEEZY_MCP_SANDBOX=1 && ...` stores `"1 "`, which the strict `=== "1"` compare read as off, so the sandbox was dropped without a word. Any other non-empty value still leaves the sandbox off, and the launcher now says so on stderr. `LEMONSQUEEZY_MCP_RUNTIME` is trimmed as well as lower-cased, and `LEMONSQUEEZY_MCP_ALLOW_STALE_OAM` in `scripts/check-oam-floor.mjs` reads `1` / `true` the same way (anything else still fails a stale floor).

### Fixed
- **`scripts/check-oam-floor.mjs` runs from a junctioned or symlinked checkout.** It decided it was the main module by comparing `process.argv[1]` with its own `import.meta.url`, and Node realpaths the second but not the first, so from such a path the check never ran and the script exited 0 in silence. Both sides are now realpath'd, as in yaw-mcp's `scripts/verify-oam-floor.mjs`.
- **The key command no longer flashes a console window on Windows.** `LEMONSQUEEZY_API_KEY_COMMAND` is run with `windowsHide: true`, so a `cmd /c ...` or `powershell -File ...` command launched by a GUI MCP client with no console stays hidden. Node honours the option, and oam does from 0.19.1.

## [1.1.0] — 2026-10-09

### Fixed
- **`LEMONSQUEEZY_API_KEY_COMMAND` works on oam.** The key command was run through `util.promisify(execFile)`, which on Node resolves with `{ stdout, stderr }` and on oam 0.18.0 resolves with the stdout string alone, so on oam every key command failed with `Cannot read properties of undefined (reading 'trim')`. `src/secret.ts` now wraps execFile's callback form, which behaves the same on both. Node was never affected.
- **The sandbox no longer starves the key command of its environment.** From oam 0.18.0 a child started without an explicit environment gets only the variables `--allow-env` grants, and on Windows even `SYSTEMROOT`, `TEMP` and `USERPROFILE` are filtered the same way, so under `LEMONSQUEEZY_MCP_SANDBOX=1` a key command saw only `PATH` and the `LEMONSQUEEZY_*` variables: measured on oam 0.18.0, `powershell -NoProfile -Command ...` died with "Internal Windows PowerShell error". When `LEMONSQUEEZY_API_KEY_COMMAND` is set the grant now also names `APPDATA`, `HOME`, `HOMEDRIVE`, `HOMEPATH`, `LANG`, `LOCALAPPDATA`, `SYSTEMDRIVE`, `SYSTEMROOT`, `TEMP`, `TMP`, `TMPDIR`, `USERPROFILE` and `WINDIR`. Re-verified on oam 0.18.0 (windows-arm64) through the launcher with `LEMONSQUEEZY_MCP_SANDBOX=1 LEMONSQUEEZY_MCP_RUNTIME=oam`: `powershell`, `cmd /c` and `sh -c` key commands all returned a key and the API answered on 443. Without the key command the grant is unchanged.
- **A Node key command under the sandbox gets a warning instead of a mystery exit 9.** oam 0.18.0, like Node, appends the server's `--permission` / `--allow-*` flags to a child's `NODE_OPTIONS`, and Node 22 refuses `--allow-net` there, so `node get-key.js` failed every call with `node: --allow-net= is not allowed in NODE_OPTIONS`. The command is not rewritten; the launcher now says on stderr how to wrap it (`sh -c 'unset NODE_OPTIONS; exec node get-key.js'`, or `cmd /c "set NODE_OPTIONS=&& node get-key.js"` on Windows, both measured working), and the README documents it.
- **A Node handoff from an oam host drops inherited permission flags from `NODE_OPTIONS`.** When the launcher runs on oam and hands the server to Node (`LEMONSQUEEZY_MCP_RUNTIME=node`, or an oam below the floor), it removes `--permission` and `--allow-*` from an inherited `NODE_OPTIONS` and names them on stderr, since Node cannot apply oam's net and env grants and would exit 9 with them.
- **Network errors name their cause code.** A failed request used to surface as a bare `fetch failed`; it now reads `fetch failed (ECONNREFUSED)` (or whichever code the runtime put on `err.cause`), in the `network_error` log line and in the tool error. The runtime fetch's own connect, headers and body timeouts (`UND_ERR_CONNECT_TIMEOUT` and friends, which oam 0.18.0 and Node 22 both raise as `TypeError: fetch failed`) are now handled as timeouts: a POST such as a refund that hits the 10 s connect timeout returns `Request timed out after Ns` like any other timeout instead of throwing, and a GET retries as it would on an abort timeout. The `ls_sink_*` tools report such a timeout as `Sink request timed out (UND_ERR_CONNECT_TIMEOUT)` rather than `Sink unreachable: fetch failed`.
- With `LEMONSQUEEZY_MCP_RUNTIME=node` on a supported oam host and no Node on `PATH`, the error no longer starts with an empty reason, and suggests putting Node on `PATH` instead of `oam self-update`.

### Changed
- **The sandbox's network grant is port-scoped:** `api.lemonsqueezy.com:443`, and the sink's host on the port its URL names (or 80 / 443 by scheme; an IPv6 literal bracketed). From oam 0.18.0 a `host:port` entry admits `fetch` to that port, and the floor is 0.18.0, so the bare-host grant was broader than needed. Verified on oam 0.18.0: the API answered on 443, and `ls_sink_stats` reached a sink at `http://127.0.0.1:<port>`.
- **`LEMONSQUEEZY_MCP_RUNTIME=oam` names the remedy for what it actually found.** An oam older than 0.18.0 is sent to `oam self-update`, one that would not run to a check of the binary, a missing `OAM_BIN` to fix or unset it, and only "none found" to installing from oamjs.org -- and not even that on Linux off x64, where oam publishes no build. It used to say "Install or update from https://oamjs.org" whatever the cause.
- **Discovery honours `OAM_INSTALL_DIR`**, the oam installer's target directory, searching it before the default install locations, so an oam installed somewhere custom and not on `PATH` is found.

### Added
- **MCP `instructions`.** The server now sends a short routing note in its initialize result: which tools need the API key, the license key or the sink pair, the ID formats, what `LEMONSQUEEZY_ALLOWED_STORE_IDS` does and does not gate, and where destructive calls are audited. Plain ASCII and under 2000 bytes, the most Yaw MCP renders; `src/instructions.test.ts` pins both.
- **Release gates.** `release.sh` step 1 runs `scripts/check-oam-floor.mjs` (ported from aws-mcp): it fails when the oam floor is quoted differently anywhere in the launcher, README or launcher test, or is behind the latest oam release (`LEMONSQUEEZY_MCP_ALLOW_STALE_OAM=1` releases on the old floor deliberately; the drift half also runs in `npm test`). Step 2 now also runs `npm run check:compliance`, which grades the built server with `@yawlabs/mcp-compliance` (new devDependency, `^0.20.4`, the version line Yaw MCP grades with) and fails on a failed required check or a grade below `LEMONSQUEEZY_MCP_MIN_COMPLIANCE` (default `A`). Skipped checks and the suite's warnings print as `WARNING` lines; a suite that cannot run warns and does not block unless `LEMONSQUEEZY_MCP_COMPLIANCE_STRICT=1`. The current build grades A (98, every required check passing). Release tooling only.

### Documentation
- README: a Yaw MCP setup section with `yaw-mcp set lemonsqueezy env.LEMONSQUEEZY_API_KEY --secret`, and a note that Yaw MCP treats `LEMONSQUEEZY_API_KEY_COMMAND` as a credential (its name contains `KEY`), which is expected and harmless. The Sandboxing section covers the key command's environment, the `NODE_OPTIONS` wrapper and the port-scoped grant; the Releasing steps list the new gates.

## [1.0.2] — 2026-10-06

### Security
- **The bundled MCP SDK moves from 1.30.0 to 1.32.1** (GHSA-6qxp-vccf-f47h, high: the SDK's OAuth client could send credentials to an authorization server chosen by the MCP server; this server does not import that client, but the bundled SDK version changes). esbuild bundles the SDK into `dist/index.js`, so the dependency floor is now `^1.32.1`. Its `fast-uri`, also bundled through ajv, moves from 3.1.7 to 3.1.8 (GHSA-hrr3-gc8f-f4qj, moderate: inconsistent host case normalization via percent-encoded octets). Development-scope only: `proxy-addr` 2.0.8 (GHSA-jqcg-44mw-7w3h, critical) and `ip-address` 10.7.3 (GHSA-j6r3-76f7-8jcv, GHSA-h3mg-xc3c-68pw), which reach the tree through the SDK's Express transport but are not in the bundle. The existing `hono` override is unchanged. `npm audit` reports 0 vulnerabilities.

### Changed
- **The oam floor moves from 0.15.2 to 0.18.0, so the `lemonsqueezy-mcp` launcher no longer runs the server on an older oam.** This server is verified on one oam release at a time, and the floor keeps the launcher off anything older than that release. 0.18.0 is verified on the published aarch64-pc-windows-msvc binary, checksum matched against the release SHA256SUMS, through the launcher with `OAM_BIN` pointing at it: a full MCP handshake listing all 64 tools (the same 64 as on Node), `ls_sink_stats` and the `lemonsqueezy://audit-log` resource answering byte-for-byte as they do on Node, and the server process confirmed as that binary (`oam run .../dist/index.js` as the launcher's child; `process.versions.oam` reads 0.18.0). The opt-in sandbox was re-measured on it: with `LEMONSQUEEZY_MCP_SANDBOX=1 LEMONSQUEEZY_MCP_RUNTIME=oam` the launcher spawns `oam --permission --allow-net=api.lemonsqueezy.com --allow-env=... run`, the same 64 tools answer as they do on Node, and under the same flags a file read and a child process are refused with `ERR_ACCESS_DENIED` while a non-granted environment variable is absent from `process.env` rather than an error, as the README describes. **If the launcher finds only an oam from 0.15.2 to 0.17.x, it now falls back to Node under the default `LEMONSQUEEZY_MCP_RUNTIME=auto`, and exits with an error under `LEMONSQUEEZY_MCP_RUNTIME=oam`** -- it says so on stderr, naming the version it found and the floor (measured with oam 0.17.0: `is oam 0.17.0, older than 0.18.0; using Node instead.`). On Node every tool answers the same; what is lost is `LEMONSQUEEZY_MCP_SANDBOX=1`, which needs a fresh oam at the floor, so under `auto` the server then runs without `--permission`, and under `LEMONSQUEEZY_MCP_RUNTIME=oam` it does not start. A client that runs `oam run /path/to/lemonsqueezy-mcp/dist/index.js` directly bypasses the launcher and keeps the oam it names. Run `oam self-update`, or set `LEMONSQUEEZY_MCP_RUNTIME=node` to make the choice explicit.
- `release.sh` waits up to 600 s, not 300, for npm to serve a new version before the MCP Registry step, gives the post-publish `npx` smoke 60 attempts 10 s apart, not 30, and polls npm up to 120 times 5 s apart in its final check instead of reading once after 3 s. On 2026-09-29 the @yawlabs/fetch-mcp 0.8.2 release spent 295 s of its 300 s gate waiting for npm to serve the new version, and `npx` needed 313 s, 24 of its 30 attempts, to install @yawlabs/lemonsqueezy-mcp 1.0.1. Release tooling only; the server itself is unchanged.
- `release.sh` runs every mcp-publisher call to the MCP Registry, each login and each publish attempt, under coreutils `timeout` (`MCP_PUBLISH_TIMEOUT_S`, default 90 s) where one (or Homebrew's `gtimeout`) is on PATH -- without one the call runs unbounded, and a warning says so -- because mcp-publisher waits for the registry's answer with no limit of its own and a registry that never answered would have hung the release. A publish attempt that gets no answer is retried on the same 30, 60 and 90 s clock as the registry's own 429-504: one the limit stopped, which used to hang the step, and one whose connection failed or dropped (the client's `error sending request` or `error reading response`), which used to fail it at once. A login the limit stopped says the registry did not answer; one that failed any other way says how to read mcp-publisher's output (a 401 is the registry refusing the token exchange; a 429, a 5xx or a connection error is the registry or the network) instead of naming token scopes, which never fail a login: the registry reads the org role at login and refuses only at publish. A publish refused with a 403 says what the io.github.YawLabs namespace takes: a YawLabs org Owner whose token can read org roles. Release tooling only; the server itself is unchanged.

### Fixed
- `scripts/update-manifests.mjs` escapes every value it writes into a Ruby string in the Homebrew formula (CodeQL js/incomplete-sanitization). The `desc` line used to escape `"` but not `\`, so a description holding `\"` came out as `\\"`, an escaped backslash and then a closing quote, and it left `#{...}` alone, which Ruby runs as code when brew loads the formula. A new `rubyString()` escapes the backslash first, then `"`, a `#` that starts `#{`, `#@` or `#$` (a plain `#` stays as written, so `brew style` sees no redundant escape), CR and LF, and covers `desc`, `homepage`, `version`, `license`, the download URLs and hashes, and the command name; the formula's class name is checked as a Ruby constant instead. The script body runs only when the file is executed directly (compared by real path, so a junction or symlink still runs it), which lets `src/update-manifests.test.ts` import the helpers and round-trip hostile descriptions through a Ruby double-quoted string reader. For the real package.json the generated formula and Scoop manifest are byte-identical to before; the Scoop manifest was already built with `JSON.stringify`. Release tooling only; the server itself is unchanged.

## [1.0.1] — 2026-09-29

### Changed

- **`release.sh` reads npm's per-version document and retries the MCP Registry publish.** The "is this version on npm?" checks (the pre-flight token gate, step 5's already-published skip and the step 8 check) now ask `https://registry.npmjs.org/@yawlabs%2Flemonsqueezy-mcp/<version>` with `curl` instead of `npm view`, whose whole-package document Cloudflare's edge can serve stale for up to 5 minutes after a publish. The step 7 propagation wait already curled that URL; it now goes through the same check, so each request is capped at 20 s and only a 200 counts. Step 5 treats npm's E403 "cannot publish over the previously published versions" as already published rather than as a token error, so re-running straight after a failed later step no longer dies there. Step 7 makes up to 4 attempts at `mcp-publisher publish`, 30, 60 and 90 s apart, but only when the registry says it cannot see the version on npm yet, calls the failure transient, or answers HTTP 429, 502, 503 or 504 itself (with a fresh registry login before each retry); a duplicate version counts as done, and any other failure still stops at once.

### Documentation
- **The README's Add to Yaw MCP button now sits directly under the title, and the follow badge links to @YawLabs.** The one-click install button and its one-line caption moved above the one-paragraph description, so they are the first thing under the name on npm and GitHub, and the X badge at the bottom points at [@YawLabs](https://x.com/YawLabs) instead of @TokenLimitNews. npm shows the README from the published package, which is why it takes a release to carry this there; the package's code is unchanged from 1.0.0.

## [1.0.0] — 2026-09-18

**1.0.0 locks the public surface.** [SEMVER.md](./SEMVER.md) now spells out what that surface is: tool names and input fields, MCP annotations, the authority class names and each tool's class, which calls count as destructive, the documented env vars, the `lemonsqueezy://audit-log` resource, and the fields the server adds to responses. From here on its MAJOR / MINOR / PATCH rules apply strictly. `src/tools/tools.test.ts` pins the `destructiveHint: true` set, the `isDestructive`-predicate set, the `readOnlyHint: false` set and the full tool-to-class map, so a change to any of them fails `npm test` until it is made deliberately. The changes marked **Breaking** below were made now, before the lock, because each would need a major version afterwards. Tracked in #2.

### Changed

- **Breaking: `ls_deactivate_license` is now destructive (`destructiveHint: true`)** (#40). It revokes an instance's access on every call, whatever the input. `LEMONSQUEEZY_DESTRUCTIVE_RATE_LIMIT` now counts it (`0` blocks it). Its calls are tagged `audit: true`, logged at `LEMONSQUEEZY_LOG=audit` even when they succeed, and recorded in `lemonsqueezy://audit-log`, with the license key masked (see Security). MCP clients that gate destructive tools will now ask before calling it. It stays in class `key`. `ls_activate_license` (additive) and `ls_validate_license` (read-only) are unchanged.
- **Breaking: the four input-dependent update tools now declare `destructiveHint: true`**: `ls_update_customer`, `ls_update_subscription`, `ls_update_license_key` and `ls_update_webhook`. Each can archive, pause, switch plan, disable or rotate a secret, and MCP defines `false` as "only additive updates". They keep their `isDestructive` predicates, and the server still decides per call from those, so the destructive rate limit and the audit log behave exactly as before for these four. What changes is the static hint MCP clients see, so they may now prompt for confirmation on these tools.
- **Breaking: `ls_create_usage_record` moves from authority class `mutate` to `recurring`.** Usage reports feed the metered bill, and `mutate` is documented as non-money, while `recurring` already holds the seat-quantity sibling `ls_update_subscription_item`. `LEMONSQUEEZY_DISABLE_CLASSES` lists that include `recurring` now block usage reporting, and lists with only `mutate` no longer do. `recurring:N` budgets in `LEMONSQUEEZY_RATE_LIMIT_PER_CLASS` now count usage reports, so raise yours if an automated metering agent shares it.
- **`ls_update_subscription` counts more calls as destructive:** any `billingAnchor`, `invoiceImmediately: true`, or any `trialEndsAt` (a date or `null`), on top of the existing pause (`void` / `free`) and plan switch (`variantId`). LemonSqueezy charges immediately on `invoice_immediately`, and a new billing anchor bills a prorated amount, so these are not "billing-neutral" as the old description said. `pause: "resume"`, `cancelled: false`, `invoiceImmediately: false` and `disableProrations` stay non-destructive.
- **`ls_update_license_key` counts any `expiresAt` change as destructive**, as it already did for any `activationLimit` change: the server cannot tell a shortened expiry from an extended one without a fetch. `disabled: true` still counts; `disabled: false` alone does not.
- **The Docker image now builds on `node:22-alpine`** (was `node:20-alpine`, past end of life and below `engines.node >=22`). `Containerfile` is regenerated to match.
- **`npm run test:integration` exits 1 when `LEMONSQUEEZY_TEST_API_KEY` or `LEMONSQUEEZY_TEST_STORE_ID` is unset.** Before, it skipped every suite and exited 0, so a missing credential looked like a pass. `npm test` still skips the integration suites quietly.
- **`release.sh` checks `npm whoami` before it starts** whenever the workstation will publish, so a dead npm token stops the release before the `v*` tag is pushed instead of after. It also no longer describes a CI release workflow; this repo has none, and the workstation run is the only release path.

### Added

- `ls_update_license_key` accepts `activationLimit: null`, which LemonSqueezy documents as "unlimited". The old description said `0` meant unlimited, which is wrong; the field now says "Pass null for unlimited".

### Fixed

- **`ls_get_checkout` accepts real checkout IDs.** LemonSqueezy checkout IDs are UUIDs, the one management-API resource that does not use integer IDs, but `checkoutId` was validated as a positive-integer string, so every real checkout was rejected before the request was sent. A read-only probe against a live store caught it; the mocked unit suite could not. An integer `checkoutId` is now rejected locally, where before it passed validation and could only ever 404.

### Security

- **License keys are masked in audit and log output.** An input key named `licenseKey`, `license_key` or `license-key` (any case) is written as `[REDACTED:last4=XXXX]` when its value is a string of 16 or more characters, and as `[REDACTED]` otherwise. `licenseKeyId`, `license_key_id` and `licenseKeyInstanceId` are left alone. The License API authenticates with the key alone, so it is a bearer credential. This is what lets `ls_deactivate_license` be audited without writing live keys to stderr or the audit resource. Masking goes by key name only, so a key under an arbitrary field such as `customData` is not caught.
- **An upstream error body with no usable message is logged and returned redacted.** When a JSON error body carries no string `errors[0].detail`, `errors[0].title` or `error`, the whole body is surfaced through the same redactor as audited inputs, rather than raw. A License API error body can embed the caller's key under `license_key.key`. A non-string `error` / `detail` / `title` is no longer taken as the message either, so an object nesting the key cannot skip the redactor.

### Documentation

- README: the tool catalogue lists all 64 tools, adding the Affiliates section (#42). The release section documents `./release.sh` as the only path (steps 1-8, including the npx smoke test and the MCP Registry publish), with no provenance on a workstation publish and an explicit warning never to run `npm login --auth-type=web` (#43). The `LEMONSQUEEZY_DESTRUCTIVE_RATE_LIMIT` row now lists every destructive call. Also corrected: the retry behaviour, the `LEMONSQUEEZY_API_KEY_COMMAND` tokenizer (no shell), what `pii` actually covers (only the dedicated customer tools; read-class tools still return customer names and emails and accept `include=customer`), the License API tools' boundary (neither the store allowlist nor account separation reaches them), and the redaction rules.
- SEMVER.md is rewritten for 1.0: the covered surface, and MAJOR / MINOR / PATCH rules for annotations, authority classes, destructive coverage, redaction and the Node floor.
- CONTRIBUTING.md, `smithery.yaml` and CLAUDE.md are brought in line with the above.

### Build

- `.gitattributes` forces LF line endings, so a Windows checkout passes Biome and the release gate (#55). The `typeRoots` workaround for `oam check` is reverted, now that oam 0.15.3 fixes the check (#56). Neither changes runtime behaviour.

## [0.14.2] — 2026-09-14

### Security

- **The `@modelcontextprotocol/sdk` devDependency moves from `^1.29.0` to `^1.30.0`, and `npm audit` is clean again (it reported 6 findings, 2 high).** The SDK's transitive dependencies all move past their advisories: `fast-uri` 3.1.2 -> 3.1.7, `hono` 4.12.26 -> 4.13.7 (the existing `hono` override floor goes from `^4.12.14` to `^4.13.5`, the first patched version), `@hono/node-server` 1.19.13 -> 2.1.1, `ip-address` 10.2.0 -> 10.7.0, `qs` 6.15.2 -> 6.16.0 and `body-parser` 2.2.2 -> 2.3.0. Only `fast-uri` (via `ajv`) is bundled into the published `dist/index.js`, and the 0.14.1 bundle carried 3.1.2, inside the advised range; the others never reach the bundle, because the server uses only the SDK's stdio transport.

## [0.14.1] — 2026-09-14

### Changed

- npm and MCP Registry listing metadata: bugs URL, core keywords, and server.json title/repository/websiteUrl
- **`release.sh` writes a `## [x.y.z]` changelog entry for every release and takes the GitHub release notes from it.** `[Unreleased]` is promoted when it has content, with a fresh empty `[Unreleased]` heading left above the new section for the next change; when it is empty or absent, the section is generated from the commit subjects since the previous tag instead of being skipped. The Keep-a-Changelog link references at the bottom are moved along with it (`[Unreleased]` compares from the new tag and the version gets its own compare link), and the release fails when the entry is missing for any reason. Before this, a release with nothing under `[Unreleased]` got no entry at all -- 0.14.0 below is backfilled -- and its GitHub release page showed raw commit subjects.

## [0.14.0] — 2026-09-13

No runtime changes: nothing under `src/` changed and no dependency moved. This release is release tooling and docs. This entry was backfilled -- `[Unreleased]` was empty when 0.14.0 was cut, so its GitHub release notes fell back to bare commit subjects.

### Changed

- **`release.sh` waits for npm to serve the new version before publishing to the MCP Registry.** `npm publish` returns as soon as the registry accepts the tarball, but the version is not yet readable from npm's CDN-backed read path, and the MCP Registry validates a publish by reading it -- so a registry publish run straight after `npm publish` could fail with `version 'X' was not found (status: 404)` and the release needed a second invocation (ssh-mcp v0.15.3 failed that way, and aws-mcp did on three consecutive releases). Step 7 now polls the exact URL the registry's npm validator builds, `https://registry.npmjs.org/@yawlabs%2Flemonsqueezy-mcp/<version>` with the scope slash escaped the way Go's `url.PathEscape` does, using `curl` rather than `npm view`, whose 5-minute metadata cache can outlast the condition. A timeout warns rather than fails, so `mcp-publisher` still reports its own precise error; `SKIP_NPM_WAIT=1` bypasses the wait, `NPM_WAIT_TIMEOUT_S` retunes the 300s default, and a missing `curl` skips it with a warning (#50).
- **README:** the X follow badge moved from the top of the page to the bottom, so the description leads on npm and GitHub (#51).

## [0.13.5] — 2026-09-13

### Fixed

- **The launcher always uses the newest oam, and the minimum is now the latest release, 0.15.2.** It used to take the FIRST oam binary it found and only then check its version, so a stale copy in an earlier location hid a current one: with oam 0.9.0 in `~/.oam/bin` and 0.15.2 on `PATH`, it ran 0.9.0. Every oam binary it can see is now asked for its version, and the newest at or above 0.15.2 wins; a tie keeps search order, so the installed copy wins over `PATH`.
- **An oam host older than the floor no longer serves the server itself.** When a client ran `oam run bin/lemonsqueezy-mcp.mjs` with an old oam, the launcher spawned whatever discovery found, or, when that failed, served in-process on the old oam -- and below 0.9.0 oam passes `LEMONSQUEEZY_API_KEY_COMMAND`'s arguments through a shell. The spawn also inherited stdio, which an old oam does not honor, so the MCP handshake never answered (measured on a real oam 0.8.2 host, in aws-mcp's launcher). An old host now hands off with piped stdio to the newest usable oam, or to Node on `PATH`, or exits with an error when there is neither.
- **A missing `OAM_BIN` is now reported, and a bad one no longer stops discovery.** A path that does not exist used to fall back to Node without a word; it is now named on stderr, as an oam below the floor and a binary that will not run already were. In all three cases discovery now carries on instead of dropping straight to Node.
- **`LEMONSQUEEZY_MCP_RUNTIME=node` now always means Node.** Launched under `oam run`, it hands off to Node on `PATH` rather than staying on oam.
- **A failed oam spawn under `auto` now says so** on stderr before falling back, instead of falling back silently.
- Each `oam --version` probe is bounded at 5s, so a wedged binary on `PATH` cannot hang the launch.

`LEMONSQUEEZY_MCP_SANDBOX=1` keeps its rules: it still spawns a fresh oam, now the newest one, even on a supported oam host, and still serves without `--permission` under `auto` when no usable oam can be started (in-process on Node or on an oam host at the floor, handed off to Node from one below it). The sandbox flags are verified to be accepted by oam 0.15.2 with a real MCP handshake.

### Changed

- Docs only: the README documents `LEMONSQUEEZY_MCP_RUNTIME` and `OAM_BIN`, and no longer says Node is the packaged default -- the published command has preferred oam since 0.12.0 -- or quotes the 196ms / 424ms cold-start figures `CLAUDE.md` already withdrew.

## [0.13.4] — 2026-09-12

### Added

- **Price records now carry the price actually charged.** Lemon Squeezy returns a `unit_price` on every price record, and on a `volume` or `graduated` scheme it is vestigial -- the charged rate lives in `tiers[]`. In one store, three per-seat products all reported `unit_price: 2000` while billing $25, $100 and $200 per seat, and an agent reading the obvious field quoted all three as $20. `ls_get_price` and `ls_list_prices` now annotate every record with:
  - `effective_unit_price` -- cents charged per unit: the first tier's rate on tiered schemes, `unit_price / package_size` on `package`, and `unit_price` on `standard`. `unit_price_decimal` wins wherever it is set, so sub-cent and metered rates are not rounded. It is `null` when the record carries no usable price; a tiered record with no tiers is never backfilled from `unit_price`, since that is how the wrong number got quoted in the first place.
  - `effective_unit_price_note` -- where the number came from, including when the rate varies with quantity and any non-zero tier `fixed_fee` or enabled `setup_fee`, which are named but kept out of the per-unit figure.
  - `unit_price_is_not_charged: true` on tiered records, and `unit_price_is_per_package: true` on `package` pricing whose block is larger than one unit.

  Additive only: every raw field and the payload shape are untouched, and error bodies pass through unannotated.
- **The same annotation reaches price records embedded via `include=price`** on `ls_get_subscription_item` and `ls_list_subscription_items` -- the seat-based-billing path, where a raw `unit_price` is the most likely to be read as a per-seat rate. The subscription item itself is not annotated.

### Changed

- **Variant tools warn that `price` is not the charged amount.** A variant payload has nothing to derive a charged price from, so `ls_get_variant` and `ls_list_variants` now say so in their descriptions and point at `ls_list_prices`. `ls_list_prices` also documents that a variant can carry several price records, the current one being the newest by `created_at`.

### Fixed

- **The launcher no longer starts a second oam when it is already running on one.** A host that resolves this package's `bin` and launches `oam run bin/lemonsqueezy-mcp.mjs` -- Yaw MCP does, and so does oam's sidecar regression matrix -- got a nested runtime: the launcher discovered and spawned an oam without asking what it was already running on, so one server cost two runtime boots, measured on Windows as `oam.exe` with a nested `oam.exe` + `conhost.exe` underneath it. When `process.versions.oam` clears the same 0.9.0 floor a discovered binary has to, the server is now imported into the running process: no discovery, no `oam --version` probe, no second oam. `OAM_BIN` is not consulted on that path, since the host has already chosen which oam runs.

  Two cases still take the discovery path: `LEMONSQUEEZY_MCP_SANDBOX=1`, because `--permission` is a process-level flag only a freshly started oam can apply, and a host oam below the floor. That is a preference for a fresh oam, not a guarantee of one. If discovery then fails -- no binary found, one below the floor or unreadable, or a spawn that errors -- the existing fallback still serves the server in-process **without** `--permission` under the default `LEMONSQUEEZY_MCP_RUNTIME=auto`, as it did before this change. `LEMONSQUEEZY_MCP_RUNTIME=oam` is what turns that into a hard failure.
- **`npm run check:oam` type-checks again.** It failed before checking anything with `TS2688: Cannot find type definition file for 'node'`: `oam check` extends this tsconfig from oam's cache directory, and from there tsgo does not find `@types/node` when the project names only `types: ["node"]`. `tsconfig.json` now declares `typeRoots`, which resolves the lookup relative to the file. Stock `tsc` was never affected, and the built `dist/` is byte-identical with and without it.

## [0.13.3] — 2026-09-11

No runtime changes: nothing under `src/` changed and no dependency moved. This release is tooling, packaging metadata and docs. This entry was backfilled -- `[Unreleased]` was empty when 0.13.3 was cut, so its GitHub release notes fell back to bare commit subjects.

### Fixed

- **`npm run lint` checks the biome version the repo actually installs.** On Windows ARM64, `scripts/lint.mjs` runs the x64 build of biome under emulation, because some arm64 builds -- including 2.5.4, the one this repo installs -- exit 139 on a real check while still answering `--version` cleanly. It chose the version to provision from `biome.json`'s `$schema`, which pins what the config is validated against rather than the installed binary, and the two had drifted: `$schema` said 2.4.12 while the lockfile installs 2.5.4, so "lint clean" was a claim about a version this repo does not use. The version now comes from `package-lock.json`, falls back to the installed package, and fails with an actionable message when neither is present.

### Changed

- **`release.sh` promotes `[Unreleased]` to the released version and commits the result.** The script read CHANGELOG.md for release notes but never renamed the heading, so documented work accumulated under `[Unreleased]` while the shipped version went out without an entry of its own. It now renames the first `## [Unreleased]` heading to `## [X.Y.Z] <dash> <date>`, reusing whichever dash the file already uses, stages CHANGELOG.md in the version-bump commit, and fails the release when the version has no entry but `[Unreleased]` has content.
- **npm metadata.** `homepage` now points at https://yaw.sh/mcp-servers/lemonsqueezy-mcp/, and the description and keywords name what the server manages: stores, orders, subscriptions, license keys, refunds and webhooks.
- **README:** added a follow badge for @TokenLimitNews on X.

## [0.13.2] — 2026-08-23

### Fixed

- **The sandbox now grants `LEMONSQUEEZY_TEST_API_KEY`.** `src/secret.ts` reads it, but the `--allow-env` list omitted it, so under `LEMONSQUEEZY_MCP_SANDBOX=1` the variable was **absent** from `process.env` rather than denied -- oam withholds a non-granted variable instead of throwing. The test-mode branch simply took its false path: with both keys set the server silently used the **production** key, and with only the test key set `loadApiKey()` threw `LEMONSQUEEZY_API_KEY or LEMONSQUEEZY_API_KEY_COMMAND environment variable is required` while the key was in fact configured. That silent-misconfiguration shape is the exact hazard the launcher header cites as the reason the sandbox is opt-in rather than default.

  Scope was judged against the built bundle, not `src/`: `LEMONSQUEEZY_TEST_API_KEY` appears twice in `dist/index.js`, so it ships. `LEMONSQUEEZY_TEST_STORE_ID` appears zero times -- it is read only by `integration.test.ts` -- so it stays ungranted rather than widening the sandbox for a variable the server never reads.

### Added

- **`src/sandbox-env.test.ts` fails the build if the allow-list drifts from what the bundle reads.** The gap above existed because nothing compared the two. The test parses the launcher's `--allow-env` array and every `process.env.LEMONSQUEEZY_*` in `dist/index.js`, and asserts the first covers the second; both sides also assert non-empty, so a regex that stops matching after a refactor fails loudly instead of passing vacuously. Asserting against the built artifact rather than sources is deliberate -- that is what runs under the sandbox, and it naturally excludes test-only reads. The inverse direction (granted but never read) is reported as a note rather than asserted, since a grant may legitimately land ahead of the code that uses it.

## [0.13.1] — 2026-08-23

### Changed

- **The minimum oam version is now actually enforced.** `oamVersion()` and `atLeast()` were defined but never called, so `OAM_MIN` (`[0, 9, 0]`) was dead code and any oam on the box was spawned regardless of version — including the pre-0.9.0 releases the floor exists to exclude, where `child_process.execFile` ran its arguments through a shell.

  This server shells out on exactly one path, not on its main ones: `loadApiKey()` splits `LEMONSQUEEZY_API_KEY_COMMAND` with `parseCommand()` and hands the resulting argument vector to `execFileAsync(command, args, { timeout: 10s, maxBuffer: 64 KiB })`. On a pre-0.9.0 oam that carefully-split vector would have been re-split by a shell — so the bug the floor guards against is reachable for anyone who configures that variable, and inert for everyone else. The gate itself is not conditional on it: every user sitting on a pre-0.9.0 oam now gets a different runtime.

  An oam below the floor is refused under `LEMONSQUEEZY_MCP_RUNTIME=oam` and bypassed for Node under `auto`, in both cases naming what it found. The two ways of failing the gate are diagnosed apart: `oamVersion()` returns `null` both when the binary could not be run at all (not executable, wrong arch, a `.cmd`/`.bat` Node refuses, deleted between the stat and the probe) *and* when its `--version` output did not parse. Neither is "too old", so that user is told to check the binary rather than sent after `oam self-update`, the one cause it definitely is not.

  Cost, stated plainly: the version is read once, only when discovery found something, and it is the launcher's first subprocess — discovery itself remains stat-only. It is paid on every launch that finds an oam, including the ones that go on to fall back to Node.

### Fixed

- **The launcher no longer dies with a raw stack trace when `spawn` fails.** Node throws synchronously rather than emitting `error` for some unexecutable targets — notably a `.cmd`/`.bat` on Windows — and the `error` listener is registered *after* the `spawn` call, so it could never observe that throw. Both failure modes now route through one `launchFailed` handler.
- **Windows `PATH` discovery accepts `oam.exe` only**, instead of walking every `PATHEXT` entry and returning an `oam.cmd` Node cannot execute. Discovery has to agree with execution. A skipped shim is still **named** in the diagnostic, so a `.cmd`/`.bat` shim install no longer reports as "no oam binary was found" — a message that reads as "install oam", the one thing that will not help.
- **A failing in-process fallback no longer escapes as an unhandled rejection.** `void runInProcess()` discarded the promise, and an unhandled rejection is fatal under Node's default handling — so a missing `dist/index.js` replaced the launcher's own diagnostic with the raw stack trace this handling exists to prevent.
- **Diagnostics that precede `process.exit` are written synchronously.** stderr is async for TTYs and pipes on Windows, so the exit could truncate them. The `errSync` helper additionally loops over short writes (`writeSync` returns a byte count) and swallows the `EAGAIN` macOS raises on a non-blocking piped stderr, giving up quietly rather than crashing a stdio server over a failed diagnostic.
- **Removed a literal backspace byte (`U+0008`) from the discovery comment.** The backslashes in the documented `%LOCALAPPDATA%\oam\bin` install path had been consumed as escapes — one dropped outright, `\b` becoming a real control character — so the comment naming where the Windows installer puts oam rendered as a corrupted path.
- **Windows: the launcher no longer hard-kills the server on the first Ctrl-C.** There are no POSIX signals on Windows — `child.kill(sig)` ignores the name and calls `TerminateProcess`, an immediate hard kill (verified: a child with a `SIGTERM` handler never runs it and dies with `code=null`). The launcher forwarded anyway, on the stated assumption that this was a no-op there, so it aborted the graceful shutdown the console's own Ctrl-C had just started and skipped the server's `process.on("exit")` cleanup. The console already delivers the event to the whole process group, so on Windows the launcher now forwards nothing and the escalation timer is the only kill it issues.
- **A wedged server no longer leaves the launcher hanging.** Forwarding was gated on `child.killed`, which records only that `kill()` was *called* — never that the child is gone — so every signal after the first was swallowed and there was no escape hatch. Escalation is now armed by a timer on the first signal: one press is enough, and a child still alive after a 2s grace window is `SIGKILL`ed and the parent exits `128 + signal`. The timer is cleared when the child exits, so a clean shutdown inside the window still reports the child's own status. Driving it from a timer rather than a signal count also stops the ordinary supervisor sequence (`SIGINT` then `SIGTERM` milliseconds apart) from being misread as impatience and hard-killing a child that is already shutting down cleanly.
- **`npm test` and `npm run test:integration` are bounded by `--test-timeout=300000`, so a hung test cannot wedge a release.** `node:test` has no default per-test timeout, so a test awaiting an event that never arrives runs forever — and because `npm test` runs unattended inside `release.sh`, that produced a release that never returns rather than one that fails. Deliberately generous: measured files run ~7.5s worst case, so five minutes is roughly 40x headroom and cannot false-fail. Note the semantics — until Node 24 the flag is per-*file*, not per-test ([nodejs/node#57672](https://github.com/nodejs/node/issues/57672)), so the value has to clear the slowest file. Node already exits on the easy case (a pending promise with a drained event loop); what this covers is a hang holding a live handle, such as a child process that never messages back. Dev-side only, and the flag's own Node 20.11.0 floor is already well under the package's `engines: >=22`, so `engines` is untouched.
- **`release.sh` no longer recommends `npm login --auth-type=web` on an npm auth failure.** The advice made things worse: web login *overwrites* `~/.npmrc`, replacing the automation token with a 2FA-bound web session, so the next attempt `EOTP`s on a WebAuthn challenge instead of succeeding and any CI sharing that token starts failing too — a dead token turned into a harder auth problem. Hit for real while cutting `aws-mcp` v1.8.1. Both sites (the local-run prerequisite block and the non-OTP failure path in the retry loop) now walk the operator through minting a fresh Automation token and writing the registry + `_authToken` lines, and both carry an explicit warning against web login so the old advice is not rediscovered. The failure path also explains that npm answers an unauthorized PUT with **404**, not 401, so "could not be found or you do not have permission" here is almost always an authorization problem rather than a missing package — `npm whoami` tells the two apart. Message and comment text only; no behavior change.

### Security

- **`.npmrc` is gitignored, so a project-local npm token cannot be committed.** A project-local `.npmrc` is not something you have to create deliberately — `npm config set --location=project` writes one and some publish tooling drops one in — and it carries a live automation token. Untracked and unignored, a single `git add -A` would publish that token to a public repo. No such file exists here and git has never tracked one; this closes the hole before it opens.

## [0.13.0] — 2026-08-08

### Added

- **Opt-in `--permission` sandbox on the oam path.** `LEMONSQUEEZY_MCP_SANDBOX=1` — an exact `"1"` compare at `bin/lemonsqueezy-mcp.mjs:157` — makes the launcher prepend oam's process-level flags ahead of the `run` subcommand: `--permission`, `--allow-net=api.lemonsqueezy.com` (plus the hostname parsed out of `LEMONSQUEEZY_SINK_URL` when that is set — it is operator-configured, so it is learned rather than assumed, and a malformed URL adds nothing instead of guessing a host), `--allow-env=` ten of the eleven `LEMONSQUEEZY_*` variables the bundle reads plus `PATH`, and `--allow-child-process` **only** when `LEMONSQUEEZY_API_KEY_COMMAND` is configured. No filesystem grant is issued at all: `src/` opens no files at runtime, and the version read that would have (`createRequire("../package.json")` at `src/index.ts:45`) sits behind a `typeof __VERSION__ !== "undefined"` guard that the `__VERSION__` define in `build.mjs` constant-folds away. Flag ordering is load-bearing: `oam run --permission file.js` is rejected outright with `error: unexpected argument '--permission' found`, which is a good failure only because it is loud.

  It is opt-in rather than default because a wrong grant does not fail loudly: oam denies a non-granted environment variable by making it **absent** from `process.env` rather than throwing — `"NAME" in process.env` is `false`, verified against oam 0.11.0 — so an under-granted `LEMONSQUEEZY_API_KEY` reads as "not configured" instead of "denied". Nothing changes on the Node default or the in-process fallback; the flags are assembled only for the `spawn(oam, …)` path at `:220`.

  Two things to know before turning it on. **The allow-list is one variable short.** `LEMONSQUEEZY_TEST_API_KEY` is not granted, and `src/secret.ts:122` does read it. Under the sandbox the test branch never runs, so its `announceTestModeOnce()` banner never fires and the key silently falls through to the prod key — or, with only the test key set, `loadApiKey()` throws `LEMONSQUEEZY_API_KEY or LEMONSQUEEZY_API_KEY_COMMAND environment variable is required.` Both are exactly the silent-misconfiguration shape the opt-in is hedging against. **And nothing tests any of this.** `sandboxFlags()` has no coverage: no file under `src/` references it or `LEMONSQUEEZY_MCP_SANDBOX`, and this repo has no launcher test.

- **`src/release-metadata.test.ts` — three assertions that `server.json` and `package.json` cannot drift.** `server.json` is what the Official MCP Registry reads at publish time; it carries the version twice (top-level plus `packages[].version`) and `release.sh` bumps it separately from `package.json`, so an edit that updates one and not the other ships a desynced registry entry — visible to users, invisible to the release. The third assertion covers a different drift mode: `mcpName` in `package.json` must equal `name` in `server.json`, because the registry keys on `name` while npm consumers read `mcpName`, and disagreement puts discovery and install on different identifiers. It asserts both fields are non-empty first, so it cannot pass vacuously if a refactor drops both.

  Ported from tailscale-mcp, which had carried it alone since May; the same test landed across the sibling servers on the same day, so this is a fleet-wide port rather than a one-off. Its comment records why it was worth copying: it caught a version skew during tailscale's own 0.15.0 release that every other repo would have published silently. Only the generic half is ported — tailscale's README tool-count assertions depend on its own tool-group tables.

### Changed

- **The stated minimum oam version is 0.9.0 — declared in this release, but not yet enforced.** `OAM_MIN = [0, 9, 0]`, `oamVersion()` and `atLeast()` all landed in `bin/lemonsqueezy-mcp.mjs` (`:66`, `:120`, `:135`), and the docs describe a floor that holds: README.md:323 and CLAUDE.md:38 both say an old oam falls back to Node with a note on stderr and that `LEMONSQUEEZY_MCP_RUNTIME=oam` turns that into a hard error, with CLAUDE.md going further and calling the floor "enforced in `bin/lemonsqueezy-mcp.mjs`". In the shipped 0.13.0 launcher none of that runs: `OAM_MIN` is never referenced past its declaration, neither helper is ever called, and the spawn path at `:220` invokes only `sandboxFlags()`. Any oam on the box is still spawned regardless of version, and `RUNTIME=oam` against a pre-0.9.0 oam still starts it. The launcher's own header is the one file that does not overstate this — `:48` says plainly that an older oam is *not* an error — but it also omits the `RUNTIME=oam` case the other two describe. The gate is wired up in the following release; treat the floor on 0.13.0 as documentation, not a guard.

  The floor exists because pre-0.9.0 oam ran `child_process.execFile` arguments through a shell, accepted `exec`'s `timeout` and ignored it, truncated `spawnSync` at `maxBuffer` while reporting success, and treated `stdio: 'inherit'` and `'ignore'` both as `'pipe'`. The first of those is reachable here rather than theoretical: `loadApiKey()` in `src/secret.ts` shells out via `execFile` (`:1`, `:103`) whenever `LEMONSQUEEZY_API_KEY_COMMAND` is set, so the key command's arguments would have been re-split by a shell. That same feature is why the sandbox ties `--allow-child-process` to it instead of granting it unconditionally.

- oam re-verified against 0.9.0 in the docs — full MCP handshake, all 64 tools, the `lemonsqueezy://audit-log` resource, working `fetch`, guardrail rejections with error text identical to Node.

- The new release-metadata test shipped format-dirty and had to be re-wrapped before `release.sh` would clear its `biome check src/` gate. Whitespace only — three `assert` calls line-wrapped, no assertion changed — but it blocked the release outright until it landed.

### Documentation

- **The cold-start figures are withdrawn in CLAUDE.md and still standing in the README.** CLAUDE.md had justified Node-by-default with 196ms for Node against 424ms for `oam run`; those numbers used the methodology npmjs-mcp later documented as wrong — timing a binary out of a cargo `target/` directory while it was being rebuilt — and interleaved runs against an *installed* oam put it ahead of Node on the sibling servers. Nothing has been re-measured for this repo, so CLAUDE.md now records runtime choice as untimed rather than as a decided cost. **README.md:345 was not touched and still quotes the same 196ms/424ms comparison under "Node stays the default, deliberately", as does the launcher header with its separate npmjs-mcp table** — so the repo currently withdraws the figures in one file and asserts them in two others. Reconciling those is follow-up work, not something this release did. What survives the withdrawal is the reason that never depended on a measurement: oam is not on npm, so the published package requires nothing but Node, and making oam a hard requirement would break `npx` for anyone without it.

## [0.12.0] — 2026-08-07

### Added
- Runtime launcher at `bin/lemonsqueezy-mcp.mjs`: the published `lemonsqueezy-mcp` command now prefers the [oam](https://oamjs.org) runtime and falls back to Node. `LEMONSQUEEZY_MCP_RUNTIME` selects (`auto` / `oam` / `node`) and `OAM_BIN` overrides discovery. Both paths verified against the MCP surface — handshake plus all 64 tools — and behave identically. The fallback does **not** re-exec Node: npm has already started Node to run the launcher, so it is an in-process `import()` with no extra spawn.

### Changed
- `.gitignore` excludes `bin/*` rather than `bin/`, so the launcher can be re-included with a negation. A negation cannot undo a directory-level exclusion — that trap shipped a broken `bin` in postgres-mcp, where the launcher was untracked and absent from every fresh clone.
- `scripts/build-binary.mjs` pins the CLI source entry instead of deriving it from `bin`'s value, which would have resolved to `bin/lemonsqueezy-mcp.ts` once `bin` moved to the launcher — the breakage postgres-mcp shipped in its 0.9.0.

All notable changes to `@yawlabs/lemonsqueezy-mcp` are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versioning follows [SEMVER.md](./SEMVER.md).

## [0.11.1] -- 2026-08-07

### Fixed

- **A 4xx whose error envelope carries no `detail` no longer dumps raw JSON at the caller.** LemonSqueezy's real 404 is `{"jsonapi":{"version":"1.0"},"errors":[{"status":"404","title":"Not Found"}]}` -- `title`, no `detail`. The message chain read `detail` then the License API's bare `error`, so this shape fell all the way through to the raw response body and an agent asking for a missing store got a JSON blob instead of a reason. `title` is now read between the two.

  Long-standing, not new in 0.11.0, and invisible to the unit suite because every fixture in it (and every one added during the 0.11.0 audit) used `detail`. Caught by a read-only call against the live API. Both shapes are now pinned, including the precedence when `detail` and `title` are both present.

## [0.11.0] -- 2026-08-07

### Security

- **`redactSecrets` no longer degrades to exponential traversal on a shared-reference payload.** The cycle guard tracks the ancestor path (entries removed on the way back up) so a merely *shared* object is redacted normally instead of being falsely reported as `[CIRCULAR]` -- but an ancestor set alone is O(paths), not O(nodes). A "diamond chain" holding two references to the same child at every level has 2^depth paths over depth+1 objects: measured at 3.2 seconds for 23 objects, doubling per level, which at the 32-level cap would block the stdio server for the better part of an hour from inside the audit path. A memo of completed subtrees restores linear behaviour. Reuse is gated on the cached entry having been computed with at least as much depth budget as the current position, so a subtree truncated near the cap is never replayed into a shallower slot where real (possibly secret-bearing) input belongs.

### Added

- **`validation_error` log/audit status.** Failure entries previously collapsed client mistakes into `exception`, the same bucket as upstream 5xx and genuine faults. The new `ToolInputError` is tagged `validation_error`, so a log scan at `LEMONSQUEEZY_LOG=error` can separate "an agent sent a malformed request" from "the server or upstream faulted". `guardrail_block` (operator policy refused it) is unchanged.
- **`preflight` hook on the tool contract.** An input-dependent guardrail that runs ahead of the rate limiters. Both refund tools now declare the cap check there, so a rejected over-cap refund no longer consumes the caller's destructive and `money`-class budgets -- previously a client looping on an over-cap amount could exhaust a `money:2/h` allowance on calls that never left the process.
- **Cross-store disclosure on `ls_list_stores`.** It has no `storeId` field and no parent ID to scope by, so `LEMONSQUEEZY_ALLOWED_STORE_IDS` does not gate it and it enumerates every store the API key can see. This was documented in the README but absent from the tool description an agent actually reads. `ls_list_affiliates` carried the note already.

### Fixed

- **Empty-PATCH guards on the remaining three update tools.** `ls_update_customer`, `ls_update_subscription`, and `ls_update_license_key` sent `attributes: {}` upstream when called with only an ID; `ls_update_webhook` had rejected this locally since 0.10.10. All four now reject before the round-trip and throw `ToolInputError`.
- **`ls_update_subscription` and `ls_update_customer` descriptions now disclose their conditional-destructive behaviour.** A tool whose destructiveness depends on the input carries `destructiveHint: false`, because the MCP annotation is static and the verdict is per-call -- so an MCP client will not prompt, and the description is the only signal left. `ls_update_subscription` said nothing about pausing or plan switches; `ls_update_customer` mentioned auditing only to point at `ls_archive_customer`, never saying that setting `status: 'archived'` *here* is itself rate-limited and audited. A new invariant in `tools.test.ts` fails the build if any predicate-carrying tool omits the warning.
- **`Retry-After: " "` no longer means "retry immediately".** `Number("")` is `0`, not `NaN`, so a whitespace-only header fell through the numeric branch and produced a 0 ms wait instead of the 1 s default.
- **`include: ""` no longer emits a bare `?include=`.** The include schemas set `.max()` but no `.min()`, so an empty string is valid input and split to `[""]`.
- **Sink response size limit measures UTF-8 bytes, not UTF-16 code units.** `String.length` undercounts every multi-byte character, so a non-ASCII body could exceed the 10 MB limit while reporting a char count under it -- and the message still said "bytes".
- **A bare `{"error": "..."}` envelope is now read on the management API**, not just the License API, via the shared error handler.
- **A throwing `isDestructive` predicate can no longer escape as an unhandled rejection.** It is evaluated outside the main try block so it stays in scope for the audit path on the error branch; it now has its own guard that fails closed (treats the call as destructive) and logs the fault.

### Changed

- **`apiRequest` and `licenseRequest` share one error path and one 2xx body reader.** Roughly 90 lines of near-identical parse/log/decorate logic collapsed to two helpers. `licenseRequest` still deliberately does not bust the API-key cache on 401, since it authenticates with the caller's license key rather than `LEMONSQUEEZY_API_KEY`.
- **Both generate-invoice tools share one query builder** (`buildInvoiceQuery`) instead of duplicating an eight-field `URLSearchParams` block.
- **Cross-store notes are generated from each module's `requiredFilters` array**, so the disclosure and the runtime gate cannot drift apart.
- **`src/index.ts` is free of top-level await.** The version fallback used `await import("node:module")`, which the CJS single-binary build cannot emit; it survived only because both builds define `__VERSION__` and esbuild constant-folded the branch away. A static `createRequire` import removes the dependency on that folding -- verified by bundling to CJS with the define absent.

### Added

- **Opt-in [oam.js](https://oamjs.org) build tooling.** `npm run check:oam` type-checks via `oam check` (tsgo, TypeScript 7 native) -- 2878ms against 4406ms for `tsc --noEmit`, same clean result. `npm run build:binary:oam` builds the standalone binary via `oam compile` instead of the Node SEA path, writing to the same `bin/<platform>-<arch>/` location so the release staging script consumes either unchanged. Neither touches the published npm package.

  **Node remains the default runtime.** oam runs the server unmodified (verified against 0.8.2: full handshake, all 64 tools, the audit-log resource, working `fetch`, guardrail errors identical to Node), but cold start measured 196ms for Node against 424ms for `oam run` -- and since an MCP client pays startup once per session, that is the cost that matters. oam is also not distributed on npm, so defaulting to it would break `npx` for anyone without it. `src/` stays runtime-agnostic (no `oam:` imports, tests on `node:test`) so the Node path remains a real fallback rather than a nominal one.

- `oam/` added to `.gitignore` -- any `oam` invocation writes a bytecode cache there.

### Documentation

- `0` documented as a valid value for the refund cap and both rate limits (blocks everything; unset/empty means no limit).
- `LEMONSQUEEZY_LOG` row now lists what each failure `status` means.
- README's allowlist row no longer describes `ls_list_stores` as routing "by its own resource ID"; the two genuinely ungated list tools are called out separately from the ID-targeted ones.

## [0.10.13] -- 2026-06-11

### Added

- **Cross-platform single-binary pipeline** (Scoop + Homebrew) via `scripts/build-binary.mjs` and `scripts/stage-release-asset.mjs`.

### Fixed

- **`npm test` runs every test file under POSIX sh**, not only nested ones -- an unquoted `**/*` glob skipped the top-level files.

### Changed

- Node engine requirement raised to `>=22`; dev-dependency vulnerabilities cleared.

## [0.10.12] -- 2026-06-02

### Fixed

- **Release drift guard compares tag-object SHAs**, so resuming a partial release no longer false-aborts.
- **`SKIP_LINT=1` escape hatch** for environments where the lint runner itself is broken.
- **`release.sh` refuses to push if origin's tag drifted from local.**
- README "Add to Yaw MCP" badge points at the https forwarder.

### Added

- End-to-end coverage for the refund-cap guard on both refund tools.

## [0.10.11] -- 2026-05-28

### Changed

- **MCP Registry publish folded into `release.sh`**; `release.yml` and the remaining non-release workflows removed. `release.sh` is now the only release path.

### Fixed

- Confirmation prompt is tty-gated, so non-interactive runs no longer block.
- `server.json` syncs unconditionally rather than only inside the version-bump branch.
- Falls back to the `gh` auth token for MCP Registry authentication.

## [0.10.10] -- 2026-05-22

### Fixed

- **`release.sh` no longer demands a workstation npm session for CI-publish flows.** The pre-flight `npm whoami` gate was a vestige of the local-only-deploy era (added in `53de878`); when CI publishing was restored in `e3ef87a` the gate was kept but the publish itself moved to CI's org-level `NPM_TOKEN`, so the workstation never uses that credential. Blocked the v0.10.10 release attempt with "npm is not authenticated" despite the intended publish path not needing it. Mirrors `tailscale-mcp/release.sh`, which never had the gate.

### Security

- **Webhook `url` restricted to http/https schemes.** `ls_create_webhook` and `ls_update_webhook` previously accepted any string up to 10k chars; `z.string().url()` alone would have additionally accepted every URL-parseable scheme (`mailto:`, `file:`, `javascript:`, `ftp:`, `chrome-extension:`, ...). Anything non-http(s) stored as a webhook target is unreachable in the best case and an injection sink in the worst. The new `httpsUrlSchema` chains `.url()` with a `.refine()` enforcing `^https?://`, applied on both tools.
- **`ls_update_webhook` secret rotation gated as destructive.** Rotating the signing secret silently breaks signature verification on every receiver until they redeploy with the new value. The tool now declares an `isDestructive` predicate flagging any `secret` change, routing those calls through `checkDestructiveRateLimit` + audit logging via the wrapper's existing duck-typed integration. URL and events changes stay on the regular path.

### Changed

- **`ls_update_webhook` rejects empty PATCH locally.** Calling with only `webhookId` and no fields to change previously sent an empty `attributes: {}` PATCH that the API would 422 with a less clear message. The handler now throws `"ls_update_webhook requires at least one of: url, events, secret"` before the round-trip.
- **`ls_update_webhook` description warns about secret rotation.** The tool-level description now calls out that setting `secret` is destructive (rate-limited and audited) so LLM callers see the consequence before invoking.

### Tests

- **Regression coverage for the `events.min(1)` fix** (`f7374bd`): schema-rejection tests on both `ls_create_webhook` and `ls_update_webhook` lock in the empty-array rejection.
- **URL validation coverage**: non-URL string rejection on both tools, four non-http(s) schemes (`mailto:`, `file:`, `javascript:`, `ftp:`) rejected on both tools, http and https explicit acceptance.
- **`ls_update_webhook` predicate tests** mirror the `ls_update_license_key` shape: secret-only as destructive, url-only and events-only as non-destructive, empty input as non-destructive.
- **`ls_update_webhook` URL-encoding** test added in parallel to the existing `ls_delete_webhook` coverage.
- **Handler-side empty-PATCH rejection** test asserts the new error message.

## [0.10.9] -- 2026-05-22

Tagged (`v0.10.9`) but never published to npm and never given a GitHub release; these changes first shipped in 0.10.10.

### Changed

- **Webhook `events` array now requires at least one entry.** `ls_create_webhook` and `ls_update_webhook` previously let an empty array pass local Zod validation, so a no-op webhook configuration only failed at the LemonSqueezy API as a 422. The new `.min(1)` makes the rejection local with a clearer message; on update, the field stays optional but, when supplied, must be non-empty.

## [0.10.8] -- 2026-05-19

### Security

- **Sink response body size guard extended to the error branch.** `sinkRequest` in `src/tools/sink.ts` previously only size-checked 2xx response bodies; a misbehaving sink returning a giant 4xx/5xx body could still buffer the whole thing into memory before any limit fired. A new `readBodyOrSizeError` helper pre-checks `Content-Length` against the 10 MB cap and is applied to both the error and success branches. The post-read length check on the 2xx path is retained as belt-and-braces against a lying `Content-Length`.

### Changed

- **2xx body-read mid-stream failures now collapse to the uniform `{ ok: false, error }` shape.** Previously a socket reset partway through reading the body propagated as an exception out of `sinkRequest`, surfacing as a less-informative error via the wrapper's catch-all. The 2xx body read is now wrapped in a try/catch that returns `Sink response body read failed: <message>` -- consistent with every other failure mode in the function.
- **`src/secret.ts` cache-hit branch tightened.** The test-mode cache-hit branch previously called `announceTestModeOnce()` redundantly (the flag is set on the first miss, so the cache-hit call was dead). Removed the call and the now-obsolete defensive comment.

### Tests

- **Sink coverage expanded** to pin `authorityClass` per tool (`read` for `ls_sink_events_list` / `ls_sink_stats`, `mutate` for `ls_sink_event_mark_processed`), 4xx-oversized-Content-Length, 2xx-lying-Content-Length, and 2xx mid-stream body-read failures. `stubFetch` gained an optional `responseHeaders` field so error-branch tests no longer override `globalThis.fetch` inline.
- **`parseCommand` contract pinned** in `src/secret.test.ts` for the four tokenizer edges that the rest of the suite only touched by accident: unterminated quote, all-quotes-collapse-to-empty, quoted-args-with-spaces (both quote styles), and quote-then-bare-word concatenation. Also added a 64 KB `maxBuffer` overflow test that exercises the `execFile` `ERR_CHILD_PROCESS_STDIO_MAXBUFFER` rewrap path.

## [0.10.7] -- 2026-05-16

### Security

- **Allowlist-bypass surface closed at the test layer.** `checkStoreScopedToolInput` in `src/wrapper.ts` enforces `LEMONSQUEEZY_ALLOWED_STORE_IDS` by reading the literal input field name `storeId` from the tool's Zod shape. Today every list tool that filters by store happens to use that name, but the convention wasn't asserted anywhere -- a future tool whose filterMap mapped a differently-named input (e.g. `store`) to `filter[store_id]` would silently bypass the allowlist. `src/api.ts` `listHandler` now exposes its `filterMap` on the returned handler, and `src/tools/tools.test.ts` adds an invariant that fails CI for any drift between the filter key (`store_id`) and the input field name (`storeId`).

### Changed

- **`wrapper.ts` skips the success/error entry literal when no consumer wants it.** A non-destructive read at `LEMONSQUEEZY_LOG` unset (i.e. "off") previously built a full audit entry on every call, then `logEvent` discarded it inside its level check. Now the wrapper consults `wouldLogToolCall({ isDestructive, isError })` -- a new export from `src/logger.ts` -- before allocating. Destructive calls always build the entry because the audit-buffer push is independent of the log level. No observable behavior change; saves a small object literal per non-destructive read on the most common configuration.

## [0.10.6] -- 2026-05-16

### Security

- **Sink response body size cap.** `sinkRequest` in `src/tools/sink.ts` now rejects responses larger than 10 MB before calling `JSON.parse`, defending the in-process MCP server against CPU exhaustion from a malicious or misconfigured sink (`Sink response body too large: X bytes exceeds Y byte limit`). The 10 s `AbortSignal` timeout already bounded wall-clock; the size cap bounds the parse cost as well.

### Changed

- **`buildQuery` page-param values are URL-encoded.** Brought `page[number]` / `page[size]` in line with the `include` / `filter` branches (which already wrapped values in `encodeURIComponent`). Today the Zod schemas constrain both to integers so the encoding is a no-op, but if pagination ever widens to accept a string cursor the values are already safely escaped.
- **`smithery.yaml` numeric fields are typed `integer`.** `lemonsqueezyMaxRefundAmountCents` and `lemonsqueezyDestructiveRateLimit` now declare `type: integer, minimum: 1` (were `type: string`). Smithery's config UI now renders a number input with client-side validation. The `commandFunction` `String(...)` coerces back to env-var form, and the truthy check switched to `!= null` so the (admittedly nonsensical) value `0` would not be silently dropped.

### Docs

- **`CHANGELOG.md` em-dashes normalized to ASCII `--`** throughout v0.9.3 and earlier sections. Brings older entries in line with the v0.10.x style and avoids the Windows-terminal mojibake risk called out in the Yaw Mode discipline.

## [0.10.5] -- 2026-05-16

### Changed

- **`release.sh` step 3 now bumps `server.json` alongside `package.json` and stages it in the release commit.** Previously `server.json` was treated as a derived artifact only -- `release.yml` ran a `jq` step at publish time to sync `version` and `packages[0].version` from `$GITHUB_REF_NAME`, but the committed file was never updated, so a manual `mcp-publisher publish` outside CI would push a stale registry version. The new `node -e` step mirrors the CI `jq` so the committed source matches the latest published version on every release. No `jq` dependency added (`node` was already a release-flow prereq).
- **`server.json` resynced to 0.10.4** to clear the existing drift (file was last touched at 0.10.0; releases 0.10.1 through 0.10.4 all relied on CI's publish-time `jq` rewrite). 0.10.5 going forward, the workstation release path keeps it current automatically.

### Docs

- **CHANGELOG footers backfilled** for v0.10.0 through v0.10.4. Adds the missing `[X.Y.Z]: .../compare/...` lines per Keep a Changelog and points `[Unreleased]` at `v0.10.4...HEAD` (previously stuck at `v0.9.3...HEAD`).

## [0.10.4] -- 2026-05-16

### Changed

- **GitHub release notes now come from `CHANGELOG.md`, not just commit subjects.** `release.sh` step 6 extracts the section between `## [X.Y.Z] -- ...` and the next `## [` and passes that body to `gh release create --notes`. Falls back to the previous `git log --oneline` behavior if no matching section is present (or the section is whitespace-only), then to "Initial release". Removes the long-standing pattern of single-line "- vX.Y.Z" release bodies on the GitHub releases page (every 0.10.x release until this one).

## [0.10.3] -- 2026-05-16

### Fixed

- **Startup env-var parse errors now print a single line, not a stack trace.** The 0.10.1 eager-parse of `LEMONSQUEEZY_DISABLE_CLASSES` / `LEMONSQUEEZY_RATE_LIMIT_PER_CLASS` / `LEMONSQUEEZY_MAX_REFUND_AMOUNT_CENTS` threw an uncaught `Error`, so operators saw Node's stack dump before the helpful message. `src/index.ts` now wraps the call in try/catch and exits 1 with just the error message -- e.g. `LEMONSQUEEZY_DISABLE_CLASSES contains unknown class "mony" (expected one of: read, pii, mutate, money, recurring, key, webhook)`.

## [0.10.2] -- 2026-05-16

### Changed

- **`CHANGELOG.md` is now included in the published npm tarball.** Added it to `package.json`'s `files` array. npm auto-includes `README` and `LICENSE` regardless of the allowlist, but `CHANGELOG.md` is not in that auto-include set -- so prior versions shipped without it, and an operator inspecting `node_modules/@yawlabs/lemonsqueezy-mcp` had no in-package changelog. The README and bundle are unchanged; tarball size grows by ~29 kB.

## [0.10.1] -- 2026-05-16

### Fixed

- **`smithery.yaml` now exposes the sink-bridge env vars.** Added `lemonsqueezySinkUrl` and `lemonsqueezySinkAdminToken` to `configSchema.properties` and forwarded them in `commandFunction`. Without this, Smithery-installed instances could not configure the 0.10.0 `ls_sink_*` tools and they always returned "not configured".
- **Guardrail env vars are now parsed at server boot, not first call.** A new `loadGuardrailOptions()` export is invoked from `src/index.ts` before stdio connect, so a typo'd `LEMONSQUEEZY_DISABLE_CLASSES`, malformed `LEMONSQUEEZY_RATE_LIMIT_PER_CLASS`, or non-numeric `LEMONSQUEEZY_MAX_REFUND_AMOUNT_CENTS` crashes the process at startup. Previously the parse was lazy and a misconfigured deployment booted cleanly, passing liveness probes, and only surfaced the error on the first tool invocation.

## [0.10.0] -- 2026-05-15

### Added

- **Webhook-sink bridge tools** for the optional [@yawlabs/lemonsqueezy-webhook-sink](https://github.com/YawLabs/lemonsqueezy-webhook-sink) process. Three new tools give an agent a unified read surface for "what webhooks have actually fired" alongside the existing management-API reads:
  - `ls_sink_events_list` -- list received webhook events with optional `since` / `type` / `limit` filters
  - `ls_sink_event_mark_processed` -- idempotent ack from your consumer
  - `ls_sink_stats` -- total, unprocessed, last-received timestamp
- `LEMONSQUEEZY_SINK_URL` and `LEMONSQUEEZY_SINK_ADMIN_TOKEN` env vars to configure the bridge. Tools are always registered for `tools/list` discovery; missing env vars surface at call time as a structured "not configured" error (with a pointer to the sink repo), not a registration-time failure. 10s fetch timeout via `AbortSignal.timeout()`; auth failures (401), admin-disabled (404), and transport errors each get a tailored diagnostic.

## [0.9.3] -- 2026-05-15

### Fixed

- `server.json` rewritten against the current registry schema (`2025-12-11`). The 0.9.2 release's MCP-Registry publish step failed validation against the live schema: `description` exceeded the 100-char cap, the package field was `registry_type` (snake_case) where the schema expects `registryType` (camelCase), and the required `packages[].transport` field was missing. 0.9.2 is live on npm and GitHub but did not reach the Official MCP Registry. 0.9.3 is the first release that should land on `registry.modelcontextprotocol.io`.

## [0.9.2] -- 2026-05-15

### Added

- `.github/workflows/release.yml` now publishes to the [Official MCP Registry](https://registry.modelcontextprotocol.io) after the post-publish smoke test passes. Authentication is via GitHub OIDC -- the `id-token: write` permission already enabled for npm provenance also satisfies the registry's auth; no `MCP_*` secret is required. The namespace `io.github.YawLabs/*` is authorized purely from the OIDC `repository_owner` claim, so anyone outside the YawLabs GitHub org cannot publish under it. A `jq` step overwrites `server.json`'s `version` (and `packages[0].version`) from the pushed tag, so a forgotten manual bump on `server.json` no longer publishes a stale version to the registry. Downstream registries (Glama, PulseMCP, mcpservers.org) that auto-source from the official registry now pick up each `@yawlabs/lemonsqueezy-mcp` release without a manual mcp-publisher run.

### Docs

- README Resources section now spells out the full redaction policy (every secret-named key the regex matches, plus JWT-shaped string values), so an operator who sees a `[REDACTED]` under an innocuous key knows where it came from.
- README Development section documents `npm run gen:containerfile` / `npm run check:containerfile` so a contributor editing `Dockerfile` knows to regenerate.
- README Releasing section notes that the local `./release.sh` path does not publish to the Official MCP Registry (CI-only) and gives the manual `mcp-publisher` commands as the fallback when a release is cut without CI.

## [0.9.1] -- 2026-05-15

### Docs

- README "Features" list now mentions authority-class disable, per-class rate limits, and the audit-log MCP Resource -- previously omitted under the umbrella "Guardrails" bullet despite being documented in detail later in the file.
- README description of `LEMONSQUEEZY_DESTRUCTIVE_RATE_LIMIT` now lists every destructive trigger the runtime classifier counts: `ls_update_license_key` calls that change `activationLimit` (added in 0.7.1), `ls_update_customer` calls with `status: "archived"`, plus the previously-documented pause/plan-switch and `disabled: true` paths.
- README qualifies the "issue a scoped LemonSqueezy API key" recommendation. LS API keys are account-wide; the qualifier directs readers to LS team-membership scoping where it exists and treats the env-var guardrails as the primary control surface for what LS itself can't express (per-class rate ceilings).

### Changed

- `audit-buffer.ts` overflow path is now O(1) (circular index) instead of O(N) (`Array.splice(0, …)`). No observable behavior change; the buffer caps at 1000 entries and presents the same most-recent-first read order.
- `src/index.ts` split -- the registered MCP tool wrapper and the audit-log Resource read-callback now live in `src/wrapper.ts` so unit tests can exercise them end-to-end without starting the stdio MCP server. `src/index.ts` becomes a thin entry point that imports `createToolHandler` and `readAuditLogResource` from the new module. No observable behavior change in the published binary.
- `secret.ts` cache fingerprint no longer embeds the raw API key. The fingerprint is now a SHA-256 digest of `mode:value`, preserving the mid-process change-detection semantics while removing the only in-memory copy of the key outside the `cached.key` field itself.
- `redact.ts` now also masks any string value matching the LemonSqueezy bearer-token shape (`eyJ…`-style JWT prefix), even when the key name is innocuous. Closes the future-feature gap where a destructive tool accepts a `customData`/`metadata` object whose values happen to contain a key. Also covers additional credential / PII key names (`private_key`, `pin`, `ssn`, `social_security_number`, `credit_card`, `card_number`, `cvv`, `cvc`).

### Fixed

- Smithery one-click install now exposes `LEMONSQUEEZY_DISABLE_CLASSES` and `LEMONSQUEEZY_RATE_LIMIT_PER_CLASS` -- the two env vars added in 0.9.0. Previously a Smithery user had to hand-edit the spawned process env to reach the authority-class layer.
- Smithery description for `lemonsqueezyDestructiveRateLimit` now states the actual format (a positive integer interpreted as calls per 60-second rolling window) instead of "Format depends on server defaults."
- `logger.ts` JSON-stringify fallback now coerces `entry.error` to a plain string before the second serialization pass, so a non-string error field (an `Error` with a circular `cause` chain, or an object with a throwing `toJSON`) no longer skips both write attempts and degrades to silence. Tests cover the case.
- `integration.test.ts` `before()` hook now clears `LEMONSQUEEZY_API_KEY_COMMAND` and `LEMONSQUEEZY_TEST_API_KEY` before setting `LEMONSQUEEZY_API_KEY` from the test key, and resets the secret cache. Previously a developer with a vault-backed `LEMONSQUEEZY_API_KEY_COMMAND` would silently run the integration suite against their dev key, because the command takes precedence over the bare env var in `secret.ts`.
- `Containerfile` is now generated from `Dockerfile` via `scripts/sync-containerfile.mjs`. `npm run check:containerfile` (called by `release.sh` and CI) verifies the two stay in sync; `npm run gen:containerfile` regenerates. Removes the byte-identical-but-not-actually drift surface where editing one file silently left the other behind.

### Added

- `src/wrapper.ts` -- extracted production module containing `createToolHandler` (the MCP tool registration wrapper) and `readAuditLogResource` (the audit-log Resource read-callback). Same logic that previously lived inline in `src/index.ts`; now reusable and testable.
- `src/wrapper.test.ts` -- end-to-end test that exercises the registered MCP tool wrapper from `src/wrapper.ts`. Covers the order in which `checkClassAllowed` / `checkClassRateLimit` / `checkDestructiveRateLimit` / `checkStoreScopedToolInput` fire, the destructive-call audit pipeline (logger + ring buffer), the audit-log MCP Resource (`lemonsqueezy://audit-log`), and the predicate-destructive routing (e.g. `ls_update_license_key` with `activationLimit`). Previously every handler test invoked `tool.handler(input)` directly and the wrapper was untested.

## [0.9.0] -- 2026-05-14

### Added

- **Authority classes.** Every tool now declares an `authorityClass` describing the kind of business authority a caller needs to invoke it (`read`, `pii`, `mutate`, `money`, `recurring`, `key`, `webhook`). The class is separate from the existing destructive/read-only annotation.
- `LEMONSQUEEZY_DISABLE_CLASSES` -- comma-separated list of classes to refuse outright. Example: `money,recurring,pii` lets an agent run reads but blocks refunds, subscription changes, and customer-record access. Unknown class names throw at server startup.
- `LEMONSQUEEZY_RATE_LIMIT_PER_CLASS` -- per-class rolling rate limits with a DSL. Each entry is `class:N`, `class:N/m`, or `class:N/h`. Example: `money:2/h,recurring:5/h,key:10/m`. Composes with `LEMONSQUEEZY_DESTRUCTIVE_RATE_LIMIT` -- both must pass. No LemonSqueezy permission can express "max 2 refunds per hour"; this is the only place that policy can live.
- `deprecate.yml` workflow -- CI-driven `npm deprecate` via `workflow_dispatch`, using the org-level `NPM_TOKEN` and the same `release-npm` concurrency group as `release.yml`. No local WebAuthn session needed for a deprecate run.
- `server.json` + `mcpName` field in `package.json` -- prepares the repo for the Official MCP Registry. Downstream registries (Glama, PulseMCP, mcpservers.org) auto-source from the official registry, so a single publish reaches the ecosystem.
- README "Add to mcp.hosting" install button -- one-click sync of the server into [mcp.hosting](https://mcp.hosting) so it propagates to every MCP client a user has configured.

### Changed

- README "Authority classes" section reframed to lead with the authoritative control (a scoped LemonSqueezy API key) and present the env vars as defense in depth. `RATE_LIMIT_PER_CLASS` is called out as load-bearing (no LS access-control equivalent); `DISABLE_CLASSES` is positioned as a fast deploy-time alternative when the cost of a key rotation outweighs the strength gained.
- `release.yml` smoke test now retries the actual `npx --version` call (30 × 10s) instead of gating on `npm view`. The two paths hit different CDN caches; `npm view` can clear while `npx` still ETARGETs on a stale mirror. Mirrors the pattern in `aws-mcp` / `tailscale-mcp`.

## [0.8.1] -- 2026-05-13

### Fixed

- `handlers.test.ts` isolation: CI's integration job sets `LEMONSQUEEZY_TEST_API_KEY` from a repo secret. With the priority chain introduced in 0.8.0 (`COMMAND` > `TEST_API_KEY` > `API_KEY`), that injected value took precedence over the in-test stub and broke three handler tests (`ls_get_user` bearer-token assertion plus the missing/empty-key cases). The suite-level `before()` now saves and clears all three source env vars, restores them in `after()`, and resets the secret cache. Reproducible locally by running with `LEMONSQUEEZY_TEST_API_KEY=ci-stub-key LEMONSQUEEZY_API_KEY="" npm test`.

## [0.8.0] -- 2026-05-13

Never tagged and never published to npm (the version bump is commit `0f010e1`); these changes first shipped in 0.8.1.

Distribution-readiness pass -- closes feature gaps against other OSS LemonSqueezy MCP servers ahead of broader distribution.

### Added

- **Smithery one-click install.** `smithery.yaml` declares the stdio start command + JSON Schema for env vars; Smithery generates the config UX. Install via `npx -y @smithery/cli install @yawlabs/lemonsqueezy-mcp --client claude`.
- **Container images.** `Dockerfile` + `Containerfile` + `.dockerignore`. Multi-stage build on `node:20-alpine`, runs as the non-root `node` user, copies only `dist/index.js` into the runtime image. Stdio transport; no port exposed. Pass env via `-e LEMONSQUEEZY_*`.
- `LEMONSQUEEZY_TEST_API_KEY` -- separate test-mode key. Priority sits between `LEMONSQUEEZY_API_KEY_COMMAND` (highest) and `LEMONSQUEEZY_API_KEY` (lowest), so a developer can point the server at a sandbox store without unsetting their production key. A one-shot stderr `test_mode` notice fires on first activation per process.
- **MCP Resource `lemonsqueezy://audit-log`** -- bounded ring buffer (last 1000 entries, most-recent-first) of destructive-call audit entries, exposed as `application/x-ndjson`. Lets clients without stderr access retrieve the audit trail structurally. Secret-shaped input fields are already redacted before they reach the buffer.

### Changed

- Dev-dependency audit warnings cleared via `npm audit fix`. Runtime bundle is unaffected (zero runtime deps).

## [0.7.1] -- 2026-05-13

Hardening pass on the v0.4.0 guardrails after observing realistic agent failure modes.

### Added

- **Retry deadline.** `OVERALL_DEADLINE_MS=90s` ceiling on total wall clock across retries. The timeout error reports actual elapsed and attempt count (`Request timed out after Xs (N attempts)`) instead of the per-attempt budget. The loop stops on 5xx/429/timeout once the deadline is reached rather than starting a new attempt or sleeping past it.
- **Audit redaction (`src/redact.ts`).** Masks values of secret-shaped keys (`secret`, `password`, `token`, `api[_-]?key`, `bearer`, `authorization`, `signing[_-]?secret` -- case-insensitive, whole-word) before the entry reaches the audit log. Anchored regex so business identifiers (`licenseKey`, `instanceId`, `storeId`) are preserved. Cycle-safe via `WeakSet` with a 32-depth cap. Defense in depth -- no destructive tool today carries a secret-typed input, but flipping any webhook tool to destructive would otherwise leak its signing secret.
- **`requiredFilters` scoping.** When `LEMONSQUEEZY_ALLOWED_STORE_IDS` is active, list tools that lack a `storeId` field must specify at least one parent filter (orderId, productId, variantId, etc.). Closes the silent-no-op gap on `ls_list_files` / `ls_list_prices` / `ls_list_variants` / `ls_list_order_items` / `ls_list_subscription_items` / `ls_list_usage_records` / `ls_list_discount_redemptions` / `ls_list_license_key_instances`. Each affected tool description flags the cross-store consideration. `ls_list_affiliates` has no meaningful parent filter and is description-only.

### Changed

- `ls_update_license_key` is now classified as destructive whenever `activationLimit` changes, not just when `disabled: true`. Shrinking the limit can revoke access and the input alone doesn't reveal shrink-vs-grow direction.
- `ls_create_checkout` email validation tightened to `.email().max(320)` to match `ls_create_customer` (was `max(10000)` with no shape check).

## [0.7.0] -- 2026-05-06

### Added

- `LEMONSQUEEZY_LOG=audit|error|all` -- fine-grained log levels for long-running deployments. `audit` keeps destructive-call entries plus errors and drops successful reads (recommended for production where log volume matters over weeks). `error` keeps only failures. `all` is the verbose default. `json` is retained as a backwards-compat alias for `all`.

### Changed

- Tool ID validation now uses a shared `lsIdSchema` (numeric string regex) so a typo fails at the schema layer with a clear message instead of as an opaque 422 from the upstream API.
- `ls_update_customer.status` tightened to `z.literal("archived")` so the destructive predicate cannot be side-channeled by an unrecognized status string.
- Secret cache refactored to a fingerprint-keyed entry. `invalidateApiKeyCache()` (called from `api.ts` on 401/403 responses) now behaves uniformly across the env, test, and command source modes. A rotated upstream key picks up on the next request without waiting on the 1h TTL.
- Integration-test unique suffix switched from a timestamp slice to `crypto.randomUUID().slice(0, 8)`. Two overlapping CI runs (nightly + `workflow_dispatch`) that started in the same millisecond no longer collide on resource naming.

### Fixed

- `release.sh` annotated tags (`git tag -a`) -- `git push --follow-tags` silently skips lightweight tags. Pre-0.7.0, the release commit could push without the tag, leaving CI release unfired. Caught by review before any failed run.
- `release.sh` idempotency check now queries `@yawlabs/<pkg>@${VERSION}` specifically rather than the package's `latest` dist-tag. The bare query returned whichever version is latest on the registry, so an out-of-band higher version made the script try to re-publish the current one and fail with "cannot publish over previously published version." The versioned form returns the version when it exists and empty otherwise -- correct idempotency semantics.
- `release.sh` push now uses `--follow-tags` instead of `--tags` so stale local tags don't ride along (`--tags` pushes every local tag).
- `release.yml` concurrency group is now a literal `release-npm` (workflow-scoped); previously `release-${{ github.ref }}` evaluated to per-tag groups and back-to-back tag pushes would race on `npm publish`.
- `ci.yml` no longer runs a redundant explicit `npm run build` step -- `npm test` is `npm run build && node --test dist/...` for this dist-based repo, so the explicit step was building twice per matrix cell for zero signal.

### Restored

- `CODEOWNERS` and `dependabot.yml` (dropped along with the workflows in 0.6.0; restored when the workflows came back in 0.6.1). Routes review requests to `@jeffyaw` and bumps npm deps weekly / github-actions deps monthly.

## [0.6.2] -- 2026-05-04

### Changed

- `release.yml` now runs a post-publish smoke test that fetches the just-published tarball via `npx -y @yawlabs/lemonsqueezy-mcp@<version> --version` and asserts the binary executes and prints the expected version. Catches packaging regressions (missing bin shebang, broken `files` entry, bad esbuild output) before they reach real users.
- `release.sh` step 7 now verifies that CI publishes carry a sigstore provenance attestation. A missing attestation in CI mode is a soft warning; local publishes legitimately skip provenance.

## [0.6.1] -- 2026-05-04

### Changed

- Restored CI release plumbing (`ci.yml`, `integration.yml`, `release.yml`) ported from `tailscale-mcp`. Tag-and-let-CI is the preferred release path; local `release.sh <version>` still works for end-to-end runs from the workstation.
- `release.sh` gained a CI mode that derives version from `$GITHUB_REF_NAME`, skips local-only gates, and publishes with `--provenance`.

### Fixed

- `integration.yml` now requires both `LEMONSQUEEZY_TEST_API_KEY` and `LEMONSQUEEZY_TEST_STORE_ID` together. A half-configured repo previously ran the workflow successfully with every integration suite silently skipped, masking zero coverage as green CI.
- `release.sh` CI mode now hard-fails when `package.json` disagrees with the pushed tag instead of bumping inside the ephemeral checkout, which would have published the right version while leaving `main` pointing at the old one.
- `release.sh` `npm publish` retry only fires on EOTP/EAUTH/OTP messages. Other failures (duplicate-version E403, packaging errors) bail immediately instead of wasting 60s in the retry loop.
- `package.json` `prepublishOnly` trimmed to `npm run build`. `release.sh` already runs lint + tests before publishing in both modes, so the embedded test run was doubling the CI work per release.

## [0.6.0] -- 2026-04-24

### Changed

- **Breaking.** `LEMONSQUEEZY_ALLOWED_STORE_IDS` now requires `storeId` on list tools that accept it as a filter (`ls_list_orders`, `ls_list_subscriptions`, etc.). Previously the allowlist was silently bypassed when callers omitted the optional filter, returning data from every store the API key could see. Callers that relied on the unfiltered behavior must now pass an allowed `storeId` explicitly.
- `ls_update_license_key` calls that set `disabled: true` are now classified as destructive at runtime, so revocations engage `LEMONSQUEEZY_DESTRUCTIVE_RATE_LIMIT` and the audit log. Benign edits (expiry, activation limit) stay on the regular path.
- `ls_update_subscription` rejects non-numeric `variantId` at the schema level instead of producing `NaN` upstream.
- `release.sh` rewritten as a local-only, idempotent deploy with branch and auth pre-flight, EOTP retry on `npm publish`, and clearer failure messages. Re-running with the same version after a partial failure resumes from where it stopped.

### Fixed

- Path segments are URL-encoded across `getHandler` and every inline tool handler via a new `encodePath()` helper, closing a path-injection surface where IDs containing `/` could target adjacent endpoints.
- Logger emits a degraded fallback entry on `JSON.stringify` failure so destructive-call audit trails survive circular inputs.
- Checkout `billing_address` composition is now order-independent.
- Integration test env mutation moved from module-eval to a `before()` hook.

### Removed

- All of `.github/` (workflows, dependabot, CODEOWNERS). There is no CI -- `release.sh` is the only supported release path.
- `test:ci` npm script.

### Docs

- README documents the local release flow and the one-time `npm login` / `gh auth login` setup.
- README clarifies `LEMONSQUEEZY_ALLOWED_STORE_IDS` semantics -- list filters now required when the allowlist is set; tools with no `storeId` field at all remain ungated, so pair with the refund cap and rate limit.
- README notes that `LEMONSQUEEZY_DESTRUCTIVE_RATE_LIMIT` counts include `ls_update_license_key` with `disabled: true`.
- `SEMVER.md` points at `npm run test:integration` for upstream-drift detection instead of the removed nightly workflow.
- `CLAUDE.md` and `CONTRIBUTING.md` updated to reference the local script and Biome-on-review instead of CI checks.

## [0.5.0] -- 2026-04-23

### Changed

- **Breaking.** `ls_update_webhook` now validates `secret` as `min(6).max(40)`, matching `ls_create_webhook`. Previously accepted any string up to 10,000 chars. Callers passing secrets outside the 6-40 range will now be rejected at the MCP boundary.
- **Breaking.** Email fields across `ls_list_customers`, `ls_create_customer`, `ls_update_customer`, `ls_list_orders`, and `ls_list_subscriptions` now validate as RFC email (`z.string().email().max(320)`), matching the existing `ls_list_affiliates` filter. Non-email inputs (partial matches, malformed addresses) will now be rejected at the MCP boundary.
- `LEMONSQUEEZY_MAX_REFUND_AMOUNT_CENTS` guardrail now also applies to `ls_refund_subscription_invoice`, closing a gap where the cap only gated `ls_refund_order`.
- `ls_update_subscription` `trialEndsAt` is now `.nullable()` at the schema level. The description always promised `null` ends the trial immediately; the type now supports it.

### Fixed

- Integration test env-var restoration now runs in a top-level `after()` hook instead of at module scope, so `LEMONSQUEEZY_API_KEY` stays set to the test key for the duration of the test run. Previously a developer with both `LEMONSQUEEZY_API_KEY` (prod) and `LEMONSQUEEZY_TEST_API_KEY` set could have their prod key used against the test store.

### Docs

- README tool count corrected from 59 to 61 (affiliate tools from 0.3.0 plus `ls_refund_subscription_invoice` weren't reflected in the total).

## [0.4.1] -- 2026-04-20

### Security

- Override transitive `hono` to `^4.12.14` to clear Dependabot advisory on `hono/jsx` SSR. Not exploitable in this package (MCP does not use `hono/jsx`), but closes the supply-chain scan signal.

### Docs

- README links to `@yawlabs/lemonsqueezy-webhook-sink` from the webhook-reconciliation callout.

## [0.4.0] -- 2026-04-20

Hardening pass for unattended automation against live billing flows.

### Added

- **Guardrails.** Opt-in controls evaluated in a single dispatcher pre-check:
  - `LEMONSQUEEZY_ALLOWED_STORE_IDS` -- allowlist enforced on every tool call that names a store.
  - `LEMONSQUEEZY_MAX_REFUND_AMOUNT_CENTS` -- per-call cap on `ls_refund_order` to prevent runaway agents from issuing large refunds.
  - `LEMONSQUEEZY_DESTRUCTIVE_RATE_LIMIT` -- rolling 60-second circuit breaker on destructive tool calls.
  All three default to unset → disabled, so existing integrations are unaffected until explicitly opted in.
- **Retry layer** (`src/retry.ts`). Exponential backoff with jitter, capped at 4 attempts and 30s. Retries `429` always (honors `Retry-After`), `5xx` and transport errors only on idempotent methods (`GET`/`DELETE`). Non-idempotent writes fail fast.
- **Secret loader** (`src/secret.ts`). `LEMONSQUEEZY_API_KEY_COMMAND` invokes an external command (vault CLI, 1Password, etc.) and caches the result for 1 hour. Lets credentials rotate without restarting the server.
- **Structured logger** (`src/logger.ts`). Opt-in via `LEMONSQUEEZY_LOG=json`. Emits JSON lines to stderr (stdout stays reserved for MCP protocol). Destructive tool calls are tagged `audit: true` with redacted inputs.
- **Request ID surfacing.** API error messages include upstream `X-Request-Id` when present, so support tickets can be traced.
- **Read-only integration tests.** `npm run test:integration` hits a live LemonSqueezy store if `LEMONSQUEEZY_TEST_API_KEY` + `LEMONSQUEEZY_TEST_STORE_ID` are set; skips gracefully otherwise. Exercises `ls_get_user`, `ls_get_store`, `ls_list_products`, `ls_list_variants`, `ls_list_orders`, `ls_list_subscriptions`, and 404 error paths. Runs nightly via `.github/workflows/integration.yml`.
- **`SEMVER.md`** -- documents what counts as a breaking change for this package (tool names, required inputs, return shapes), and what explicitly does not (upstream API drift, internal module names).

### Changed

- Input validation on every tool: `z.string()` fields capped at 10,000 chars, `.email()` fields capped at 320 chars. Protects against accidental DoS via oversized payloads.

### Fixed

- `parseRetryAfterMs` now correctly falls back to the default 1s when given a negative number like `"-3"` (previously `Date.parse("-3")` returned a finite value and produced a non-sensical delay).
- Retry policy no longer retries `5xx` on `POST`/`PATCH`/`PUT` -- prevents duplicate writes if a timeout is actually a slow success.

## [0.3.0] -- 2026-04-18

### Added

- Affiliate tools (`ls_list_affiliates`, `ls_get_affiliate`).
- `429` retry with exponential backoff in the API client.
- `SECURITY.md` -- vulnerability disclosure policy.
- `CONTRIBUTING.md` -- contributor and AI-agent guidelines.

## [0.2.1] -- 2026-04-16

### Changed

- Deduplicated tool handler boilerplate across tool files.

### Fixed

- API error handling surfaces upstream error bodies correctly.

### Added

- Error-path tests for every tool.

## [0.2.0] -- 2026-04-14

### Added

- Input validation via Zod `.describe()` on every tool input field.

### Fixed

- `ls_generate_order_invoice` and `ls_generate_subscription_invoice` now hit the correct endpoints and handle the async invoice-generation response shape.

## [0.1.1] -- 2026-04-12

### Added

- Edge-case handler tests for fuller coverage across all 59 tools.

## [0.1.0] -- 2026-04-11

Initial release. 59 tools covering all 17 LemonSqueezy API resources.

[Unreleased]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.9...HEAD
[1.1.9]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.8...v1.1.9
[1.1.8]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.7...v1.1.8
[1.1.7]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.6...v1.1.7
[1.1.6]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.5...v1.1.6
[1.1.5]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.4...v1.1.5
[1.1.4]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.14.2...v1.0.0
[0.14.2]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.14.1...v0.14.2
[0.14.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.13.5...v0.14.0
[0.13.5]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.13.4...v0.13.5
[0.13.4]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.13.3...v0.13.4
[0.13.3]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.13.2...v0.13.3
[0.13.2]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.13.1...v0.13.2
[0.13.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.13.0...v0.13.1
[0.13.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.13...v0.11.0
[0.10.13]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.12...v0.10.13
[0.10.12]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.11...v0.10.12
[0.10.11]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.10...v0.10.11
[0.10.10]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.9...v0.10.10
[0.10.9]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.8...v0.10.9
[0.10.8]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.7...v0.10.8
[0.10.7]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.6...v0.10.7
[0.10.6]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.5...v0.10.6
[0.10.5]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.4...v0.10.5
[0.10.4]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.3...v0.10.4
[0.10.3]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.2...v0.10.3
[0.10.2]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.9.3...v0.10.0
[0.9.3]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.9.2...v0.9.3
[0.9.2]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.7.1...v0.8.1
[0.7.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.6.2...v0.7.0
[0.6.2]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/YawLabs/lemonsqueezy-mcp/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/YawLabs/lemonsqueezy-mcp/releases/tag/v0.1.0
