/**
 * Runtime-selection tests for the npm `bin` launcher, bin/lemonsqueezy-mcp.mjs.
 *
 * The launcher is not importable: its module body resolves a runtime at import
 * time and either spawns oam or imports the server, so an `import` from a test
 * would launch a server. Making it importable would mean gating that body behind
 * an entry-point check -- a behaviour change to a shipped runtime artifact whose
 * failure mode (the guard reads false under an npm shim, and the launcher
 * silently does nothing) is worse than the gap this closes. So the decision is
 * tested by evaluating its real source text, and the wiring by running the real
 * bin as a child process, the same way index.test.ts covers the entry point.
 */

import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// Same import.meta.url hop as sandbox-env.test.ts: the compiled file sits in
// dist/, one level below the repo root, whatever the working directory is.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LAUNCHER = resolve(repoRoot, "bin", "lemonsqueezy-mcp.mjs");
const PKG_VERSION = (JSON.parse(readFileSync(resolve(repoRoot, "package.json"), "utf-8")) as { version: string })
  .version;

type Plan = "in-process" | "discover" | "handoff-node";
type RuntimePlan = (ctx: { mode: string; hostOam: string | undefined; sandbox: boolean }) => Plan;
type Candidate = { path: string; version: number[] | null };
type PickNewest = (candidates: Candidate[]) => Candidate | null;

/**
 * Pull named declarations out of the launcher source, loudly.
 *
 * Extracting the text exercises the shipped logic rather than a copy that can
 * drift, and a failed extraction is a loud assertion, not a silent skip. This is
 * the same idiom tailscale-mcp's launcher test uses.
 */
function extract(patterns: RegExp[]): string {
  const source = readFileSync(LAUNCHER, "utf-8");
  return patterns
    .map((pattern) => {
      const match = source.match(pattern);
      assert.ok(match, `could not extract ${pattern} from bin/lemonsqueezy-mcp.mjs -- renamed or reformatted?`);
      return match[0];
    })
    .join("\n");
}

const OAM_MIN_DECL = /const OAM_MIN = \[[^\]]*\];/;
const ATLEAST_DECL = /function atLeast\(v, min\) \{[\s\S]*?\n\}/;

/** Evaluate the REAL `runtimePlan` source, with the declarations it closes over. */
function loadRuntimePlan(): RuntimePlan {
  const pieces = extract([
    OAM_MIN_DECL,
    /function parseVersion\(text\) \{[\s\S]*?\n\}/,
    ATLEAST_DECL,
    /function runtimePlan\(\{ mode, hostOam, sandbox \}\) \{[\s\S]*?\n\}/,
  ]);
  return new Function(`${pieces}\nreturn runtimePlan;`)() as RuntimePlan;
}

/** Evaluate the REAL `pickNewest` source, and expose the floor it holds candidates to. */
function loadPickNewest(): { pickNewest: PickNewest; floor: number[] } {
  const pieces = extract([OAM_MIN_DECL, ATLEAST_DECL, /function pickNewest\(candidates\) \{[\s\S]*?\n\}/]);
  return new Function(`${pieces}\nreturn { pickNewest, floor: OAM_MIN };`)() as {
    pickNewest: PickNewest;
    floor: number[];
  };
}

describe("launcher runtimePlan()", () => {
  const runtimePlan = loadRuntimePlan();

  it("serves in-process when already hosted on an oam at or above the floor", () => {
    // The bug this exists for: a host that launches `oam run bin/lemonsqueezy-mcp.mjs`
    // got a SECOND oam, because the launcher discovered and spawned one without
    // asking what it was already running on. `auto` and `oam` both have to take
    // the shortcut -- `oam` demands oam, and the host already is one.
    //
    // 0.29.0 pins the floor as inclusive (it IS the supported release), and
    // 0.100.0 pins a numeric compare: it sorts BEFORE 0.29.0 as a string, so a
    // compare over the raw text would treat a newer oam as too old.
    for (const mode of ["auto", "oam"]) {
      for (const hostOam of ["0.29.0", "0.29.1", "0.30.0", "0.100.0", "1.0.0", "0.29.0-dev"]) {
        assert.equal(runtimePlan({ mode, hostOam, sandbox: false }), "in-process", `mode=${mode} hostOam=${hostOam}`);
      }
    }
  });

  it("keeps spawning a fresh oam when the sandbox is requested, even on a supported oam", () => {
    // `--permission` is a process-level flag: only a FRESH oam can apply it.
    // Serving in-process here would silently drop the sandbox the user asked
    // for -- a security downgrade that no other symptom would reveal.
    for (const mode of ["auto", "oam"]) {
      for (const hostOam of ["0.29.0", "1.0.0"]) {
        assert.equal(runtimePlan({ mode, hostOam, sandbox: true }), "discover", `mode=${mode} hostOam=${hostOam}`);
      }
    }
  });

  it("never serves in-process on a host oam below the floor", () => {
    // Below the floor the host must hand off. Serving there was the bug: an oam
    // older than 0.9.0 runs this server's key-command arguments through a shell,
    // and anything older than the floor is not what the server is verified on.
    for (const mode of ["auto", "oam"]) {
      for (const sandbox of [false, true]) {
        for (const hostOam of [
          "0.28.1",
          "0.28.1-dev",
          "0.28.0",
          "0.27.1",
          "0.26.1-dev",
          "0.26.0",
          "0.25.1",
          "0.25.0",
          "0.25.0-dev",
          "0.24.1",
          "0.24.1-dev",
          "0.24.0",
          "0.23.0",
          "0.22.0",
          "0.21.1",
          "0.21.1-dev",
          "0.21.0",
          "0.20.2",
          "0.20.1",
          "0.20.0",
          "0.19.5",
          "0.19.4",
          "0.19.1",
          "0.19.0",
          "0.18.0",
          "0.17.0",
          "0.15.2",
          "0.9.0",
          "0.8.2",
          "0.0.1",
        ]) {
          assert.equal(
            runtimePlan({ mode, hostOam, sandbox }),
            "discover",
            `mode=${mode} hostOam=${hostOam} sandbox=${sandbox}`,
          );
        }
      }
    }
  });

  it("discovers as before on Node, where process.versions has no oam key", () => {
    // An unreadable value must not count as "new enough" either: that would
    // skip discovery on a host that never proved it is a supported oam.
    for (const mode of ["auto", "oam"]) {
      for (const hostOam of [undefined, "", "dev"]) {
        assert.equal(runtimePlan({ mode, hostOam, sandbox: false }), "discover", `mode=${mode} hostOam=${hostOam}`);
      }
    }
  });

  it("runs LEMONSQUEEZY_MCP_RUNTIME=node on Node: in-process on a Node host, handed off from any oam host", () => {
    for (const sandbox of [false, true]) {
      assert.equal(runtimePlan({ mode: "node", hostOam: undefined, sandbox }), "in-process", `sandbox=${sandbox}`);
      for (const hostOam of ["0.8.2", "0.29.0", "1.0.0", "dev"]) {
        assert.equal(
          runtimePlan({ mode: "node", hostOam, sandbox }),
          "handoff-node",
          `hostOam=${hostOam} sandbox=${sandbox}`,
        );
      }
    }
  });
});

describe("launcher pickNewest()", () => {
  const { pickNewest, floor } = loadPickNewest();
  const at = (path: string, version: number[] | null): Candidate => ({ path, version });

  it("pins the floor at oam 0.29.0", () => {
    assert.deepEqual(floor, [0, 29, 0]);
  });

  it("takes the newest usable oam, not the first one found", () => {
    // The bug: discovery stopped at the first binary that existed, so an older
    // copy in an earlier location (the installed dir is searched before PATH)
    // hid a newer one later.
    const chosen = pickNewest([at("installed", [0, 29, 0]), at("path-a", [0, 30, 0]), at("path-b", [0, 29, 9])]);
    assert.equal(chosen?.path, "path-a");
  });

  it("compares numerically and keeps search order on a tie", () => {
    assert.equal(pickNewest([at("a", [0, 30, 0]), at("b", [0, 100, 0])])?.path, "b");
    assert.equal(pickNewest([at("first", [0, 29, 0]), at("second", [0, 29, 0])])?.path, "first");
  });

  it("skips binaries below the floor or with no readable version", () => {
    assert.equal(pickNewest([at("old", [0, 9, 0]), at("broken", null), at("good", [0, 29, 0])])?.path, "good");
    assert.equal(pickNewest([at("old", [0, 28, 1]), at("older", [0, 28, 0]), at("broken", null)]), null);
    assert.equal(pickNewest([at("old", [0, 24, 1]), at("older", [0, 23, 0]), at("broken", null)]), null);
    assert.equal(pickNewest([]), null);
  });
});

/** A stand-in for the launcher's `process`: only what the pure helpers read. */
type FakeProcess = {
  env: Record<string, string | undefined>;
  versions?: Record<string, string>;
  platform?: string;
  arch?: string;
};

/**
 * Evaluate a REAL launcher helper (plus OAM_MIN) against a fake `process`, so
 * the environment-driven helpers are tested without touching this process's
 * own environment.
 */
function loadWithProcess<T>(name: string, pattern: RegExp | RegExp[]): (proc: FakeProcess) => T {
  const pieces = extract([OAM_MIN_DECL, ...(Array.isArray(pattern) ? pattern : [pattern])]);
  return (proc) =>
    new Function("process", `${pieces}\nreturn ${name};`)({
      versions: {},
      platform: "win32",
      arch: "x64",
      ...proc,
    }) as T;
}

const SANDBOX_OPT_IN_DECL = /function sandboxOptIn\(\) \{[\s\S]*?\n\}/;

describe("launcher sandboxOptIn() and runtimeMode()", () => {
  const optIn = (value: string | undefined) =>
    loadWithProcess<() => string>("sandboxOptIn", SANDBOX_OPT_IN_DECL)({ env: { LEMONSQUEEZY_MCP_SANDBOX: value } })();
  const mode = (value: string | undefined) =>
    loadWithProcess<() => string>(
      "runtimeMode",
      /function runtimeMode\(\) \{[\s\S]*?\n\}/,
    )({ env: { LEMONSQUEEZY_MCP_RUNTIME: value } })();

  it("turns the sandbox on for 1 or true in any case, whitespace ignored", () => {
    // cmd.exe's `set LEMONSQUEEZY_MCP_SANDBOX=1 && ...` stores "1 ": a strict
    // compare read that as off and dropped the sandbox in silence.
    for (const value of ["1", "1 ", " 1", "true", "TRUE", "True", " true\t"]) {
      assert.equal(optIn(value), "on", JSON.stringify(value));
    }
  });

  it("is off when unset or blank, and invalid (still off) for anything else", () => {
    for (const value of [undefined, "", "  "]) assert.equal(optIn(value), "off", JSON.stringify(value));
    for (const value of ["0", "false", "yes", "on", "2", "1x"]) {
      assert.equal(optIn(value), "invalid", JSON.stringify(value));
    }
  });

  it("trims and lower-cases the runtime selector", () => {
    assert.equal(mode("node "), "node");
    assert.equal(mode(" OAM"), "oam");
    assert.equal(mode("Node"), "node");
    assert.equal(mode(undefined), "auto");
  });
});

describe("launcher sandboxFlags()", () => {
  const load = loadWithProcess<() => string[]>("sandboxFlags", [
    SANDBOX_OPT_IN_DECL,
    /function sandboxFlags\(\) \{[\s\S]*?\n\}/,
  ]);
  const flagsFor = (env: Record<string, string>) => load({ env })();
  const envGrant = (flags: string[]) =>
    (flags.find((f) => f.startsWith("--allow-env=")) ?? "").slice("--allow-env=".length).split(",");
  const netGrant = (flags: string[]) => flags.find((f) => f.startsWith("--allow-net=")) ?? "";
  // What a key command's child needs from the environment on oam 0.18.0+,
  // where a child without `env` gets only the granted variables (measured:
  // powershell dies with "Internal Windows PowerShell error" without them).
  const CHILD_ENV = ["SYSTEMROOT", "TEMP", "TMP", "USERPROFILE", "HOME", "APPDATA", "LOCALAPPDATA", "WINDIR"];

  it("is empty unless the sandbox is requested", () => {
    assert.deepEqual(flagsFor({}), []);
    assert.deepEqual(flagsFor({ LEMONSQUEEZY_MCP_SANDBOX: "yes" }), []);
    assert.deepEqual(flagsFor({ LEMONSQUEEZY_MCP_SANDBOX: "0" }), []);
  });

  it("applies the sandbox for '1 ' and 'TRUE', not only an exact '1'", () => {
    for (const value of ["1 ", "TRUE"]) {
      assert.equal(flagsFor({ LEMONSQUEEZY_MCP_SANDBOX: value })[0], "--permission", JSON.stringify(value));
    }
  });

  it("scopes the API grant to port 443", () => {
    // A port-scoped entry has admitted fetch to that port since oam 0.18.0,
    // which is below the floor, so the grant no longer has to name the bare host.
    assert.equal(netGrant(flagsFor({ LEMONSQUEEZY_MCP_SANDBOX: "1" })), "--allow-net=api.lemonsqueezy.com:443");
  });

  it("grants the sink on the port its URL names, or its scheme's default", () => {
    const sink = (url: string) => netGrant(flagsFor({ LEMONSQUEEZY_MCP_SANDBOX: "1", LEMONSQUEEZY_SINK_URL: url }));
    assert.equal(sink("http://127.0.0.1:8080/"), "--allow-net=api.lemonsqueezy.com:443,127.0.0.1:8080");
    assert.equal(sink("https://webhooks.example.com"), "--allow-net=api.lemonsqueezy.com:443,webhooks.example.com:443");
    assert.equal(sink("http://webhooks.example.com"), "--allow-net=api.lemonsqueezy.com:443,webhooks.example.com:80");
    // An IPv6 literal is checked bracketed, which is how URL.hostname spells it.
    assert.equal(sink("http://[::1]:9000"), "--allow-net=api.lemonsqueezy.com:443,[::1]:9000");
    assert.equal(sink("not a url"), "--allow-net=api.lemonsqueezy.com:443");
  });

  it("denies child processes, and grants no platform variables, without a key command", () => {
    const flags = flagsFor({ LEMONSQUEEZY_MCP_SANDBOX: "1" });
    assert.ok(!flags.includes("--allow-child-process"));
    const granted = envGrant(flags);
    for (const name of CHILD_ENV) assert.ok(!granted.includes(name), `${name} granted without a key command`);
    assert.ok(granted.includes("LEMONSQUEEZY_API_KEY") && granted.includes("PATH"));
  });

  it("grants child processes and what the key command's child needs when one is configured", () => {
    const flags = flagsFor({ LEMONSQUEEZY_MCP_SANDBOX: "1", LEMONSQUEEZY_API_KEY_COMMAND: "op read op://v/k" });
    assert.ok(flags.includes("--allow-child-process"));
    const granted = envGrant(flags);
    for (const name of [...CHILD_ENV, "PATH", "LEMONSQUEEZY_API_KEY_COMMAND"]) {
      assert.ok(granted.includes(name), `${name} missing from ${granted.join(",")}`);
    }
    // Process-level flags, so they precede `run` -- and --permission first.
    assert.equal(flags[0], "--permission");
  });
});

describe("launcher nodeKeyCommandNote()", () => {
  const load = loadWithProcess<() => string | null>("nodeKeyCommandNote", [
    SANDBOX_OPT_IN_DECL,
    /function nodeKeyCommandNote\(\) \{[\s\S]*?\n\}/,
  ]);
  const note = (env: Record<string, string>) => load({ env })();

  it("flags a bare node key command under the sandbox", () => {
    const commands = [
      "node get-key.js",
      "node.exe get-key.js",
      String.raw`"C:\Program Files\nodejs\node.exe" k.js`,
      "/usr/bin/node k.js",
    ];
    for (const command of commands) {
      const text = note({ LEMONSQUEEZY_MCP_SANDBOX: "1", LEMONSQUEEZY_API_KEY_COMMAND: command });
      assert.ok(text, `no note for ${command}`);
      assert.match(text, /NODE_OPTIONS/);
      assert.match(text, /sh -c 'unset NODE_OPTIONS; exec node get-key\.js'/);
      assert.match(text, /cmd \/c "set NODE_OPTIONS=&& node get-key\.js"/);
    }
  });

  it("says nothing for a wrapped command, another program, or without the sandbox", () => {
    const sandboxed = (command: string) =>
      note({ LEMONSQUEEZY_MCP_SANDBOX: "1", LEMONSQUEEZY_API_KEY_COMMAND: command });
    assert.equal(sandboxed('cmd /c "set NODE_OPTIONS=&& node k.js"'), null);
    assert.equal(sandboxed("op read op://v/k"), null);
    assert.equal(sandboxed("nodemon x"), null);
    assert.equal(note({ LEMONSQUEEZY_API_KEY_COMMAND: "node get-key.js" }), null);
    assert.equal(note({ LEMONSQUEEZY_MCP_SANDBOX: "1" }), null);
  });
});

describe("launcher nodeHandoffEnv()", () => {
  type HandoffEnv = (base: Record<string, string>) => { env: Record<string, string>; dropped: string[] };
  const load = loadWithProcess<HandoffEnv>("nodeHandoffEnv", /function nodeHandoffEnv\(base\) \{[\s\S]*?\n\}/);
  const onOam = load({ env: {}, versions: { oam: "0.29.0" } });

  it("strips the permission-model tokens Node refuses in NODE_OPTIONS, and keeps the rest", () => {
    // Node 22: "--allow-net= is not allowed in NODE_OPTIONS", exit 9.
    const { env, dropped } = onOam({
      PATH: "p",
      NODE_OPTIONS: "--max-old-space-size=512 --permission --allow-net=api.lemonsqueezy.com:443 --allow-env=PATH",
    });
    assert.equal(env.NODE_OPTIONS, "--max-old-space-size=512");
    assert.deepEqual(dropped, ["--permission", "--allow-net=api.lemonsqueezy.com:443", "--allow-env=PATH"]);
    assert.equal(env.PATH, "p");
  });

  it("removes NODE_OPTIONS when nothing else is left, whatever its case", () => {
    const { env } = onOam({ Node_Options: "--permission --allow-child-process" });
    assert.equal(
      Object.keys(env).some((k) => k.toUpperCase() === "NODE_OPTIONS"),
      false,
    );
  });

  it("leaves the environment alone on Node, and when there is nothing to drop", () => {
    const onNode = load({ env: {}, versions: {} });
    const base = { NODE_OPTIONS: "--permission --allow-fs-read=*" };
    assert.deepEqual(onNode(base), { env: base, dropped: [] });
    assert.deepEqual(onOam({ NODE_OPTIONS: "--max-old-space-size=512" }).dropped, []);
    assert.deepEqual(onOam({}), { env: {}, dropped: [] });
  });

  it("returns a copy, never the object it was given", () => {
    const base = { NODE_OPTIONS: "--allow-env=PATH" };
    onOam(base);
    assert.equal(base.NODE_OPTIONS, "--allow-env=PATH");
  });
});

describe("launcher remedyFor()", () => {
  type Seen = { passedOver: (number[] | null)[]; overrideMissing: boolean; shim: string | null };
  type Remedy = (seen: Seen) => string;
  const REMEDY_DECL = /function remedyFor\(\{ passedOver, overrideMissing, shim \}\) \{[\s\S]*?\n\}/;
  const load = (platform: string, arch: string) =>
    loadWithProcess<Remedy>("remedyFor", REMEDY_DECL)({ env: {}, platform, arch });
  const remedy = load("win32", "x64");
  const seen = (over: Partial<Seen>): Seen => ({ passedOver: [], overrideMissing: false, shim: null, ...over });

  it("sends an outdated oam to oam self-update, not to the website", () => {
    const text = remedy(seen({ passedOver: [[0, 28, 1]] }));
    assert.match(text, /^Run `oam self-update` to get oam 0\.29\.0 or newer\.$/m);
    assert.doesNotMatch(text, /oamjs\.org/);
  });

  it("asks for a binary check when an oam would not run", () => {
    const text = remedy(seen({ passedOver: [null] }));
    assert.match(text, /Check that it is an executable oam binary/);
    assert.doesNotMatch(text, /self-update|oamjs\.org/);
  });

  it("names a missing OAM_BIN", () => {
    assert.match(remedy(seen({ overrideMissing: true })), /Point OAM_BIN at an existing oam binary/);
  });

  it("only suggests installing when nothing was found", () => {
    assert.match(remedy(seen({})), /Install oam from https:\/\/oamjs\.org/);
    assert.doesNotMatch(remedy(seen({ shim: String.raw`C:\x\oam.cmd` })), /Install oam/);
  });

  it("never suggests installing on Linux off x64, where oam publishes no build", () => {
    const text = load("linux", "arm64")(seen({}));
    assert.match(text, /oam publishes no build for linux-arm64/);
    assert.doesNotMatch(text, /oamjs\.org/);
  });

  it("always offers the Node runtime", () => {
    assert.match(remedy(seen({ passedOver: [[0, 9, 0]] })), /LEMONSQUEEZY_MCP_RUNTIME=node/);
  });
});

type LauncherRun = { code: number; stdout: string; stderr: string };

/** The scrubbed launcher environment; see runLauncher. */
function launcherEnv(extraEnv: Record<string, string>): Record<string, string> {
  const overrides = { OAM_BIN: process.execPath, ...extraEnv };
  const replaced = new Set(Object.keys(overrides).map((k) => k.toUpperCase()));
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (k.startsWith("LEMONSQUEEZY_") || replaced.has(k.toUpperCase())) continue;
    if (v !== undefined) env[k] = v;
  }
  return Object.assign(env, overrides);
}

/** The `--import` preload: exit marker, optional oam pose, then `extraPreload`; see runLauncher. */
function launcherPreload(hostOam: string | undefined, extraPreload: string): string[] {
  const exitMarker = `import { writeSync } from "node:fs"; process.on("exit", () => { try { writeSync(2, "LAUNCHER_ARGV1=" + process.argv[1] + "\\n"); } catch {} });`;
  const posing =
    hostOam === undefined
      ? ""
      : `Object.defineProperty(process.versions, "oam", { value: ${JSON.stringify(hostOam)}, enumerable: true });`;
  return [
    "--import",
    `data:text/javascript,${encodeURIComponent(`${exitMarker}${posing}${answerNodeProbe}\n${extraPreload}`)}`,
  ];
}

/**
 * Answers the launcher's `--version` probe of THIS Node binary (the usual
 * OAM_BIN here) in-process, with the version that Node would print, instead
 * of spawning it. The answer is the same; what goes is the spawn. The probe is
 * bounded at 5 s (VERSION_PROBE_TIMEOUT_MS), and on a contended box a bare Node
 * start has been measured past that: the probe then read as "could not be
 * run", discovery went on to whatever real oam was on PATH, and the case
 * failed for reasons that had nothing to do with the launcher. Every other
 * execFileSync passes through.
 */
const answerNodeProbe = [
  'import cpForNodeProbe from "node:child_process";',
  'import { syncBuiltinESMExports as syncNodeProbe } from "node:module";',
  "const realExecFileSyncForNodeProbe = cpForNodeProbe.execFileSync;",
  "cpForNodeProbe.execFileSync = function (cmd, args, opts) {",
  "  if (cmd === process.execPath && args?.[0] === '--version') return process.version + String.fromCharCode(10);",
  "  return realExecFileSyncForNodeProbe.call(this, cmd, args, opts);",
  "};",
  "syncNodeProbe();",
].join("\n");

/**
 * Run the REAL bin under Node, optionally posing as oam by preloading a
 * `process.versions.oam` key, and return what it wrote.
 *
 * The unit tests above prove the decision; these prove the launcher WIRES it --
 * that the call site actually reads `process.versions.oam` and the sandbox grant
 * list -- which no amount of testing `runtimePlan` in isolation can. A real oam
 * cannot be assumed on every box this suite runs on, and the preload changes
 * exactly the one fact the launcher branches on.
 *
 * OAM_BIN is pinned to the Node binary running this test, which makes the two
 * outcomes unmistakable without a real oam. In-process, `--version` reaches
 * dist/index.js and prints the package version with exit 0. On the discovery
 * path, the pinned Node answers `--version` with v22.x, which clears the floor,
 * so it is chosen and the launcher spawns `node [flags] run <entry>` -- which
 * has no `run` subcommand, prints no version and exits non-zero. A usable
 * OAM_BIN is taken before discovery runs, so a real oam on the developer's box
 * is never reached either.
 *
 * Every run also reports, at exit, what the LAUNCHER process's argv[1] ended up
 * as. runInProcess points it at dist/index.js; a handoff leaves it on the
 * launcher. That is the only way to tell "served in-process" from "handed off
 * to a child that printed the same version".
 *
 * Environment is scrubbed the same way index.test.ts scrubs it: every
 * LEMONSQUEEZY_* var is dropped so a developer's shell (a runtime choice, the
 * sandbox, a sink URL) cannot change what is being asserted, and `extraEnv`
 * adds back exactly what the case needs, replacing any existing key that
 * differs only in case (Windows spells it `Path`). The rest is kept rather than
 * whitelisted, because a Windows child stripped of SystemRoot and friends is a
 * different failure than the one under test.
 *
 * `extraPreload` is appended to the preload module, for a case that has to
 * change how the launcher's own process behaves (a spawn that fails).
 */
async function runLauncher(
  hostOam: string | undefined,
  extraEnv: Record<string, string> = {},
  extraPreload = "",
): Promise<LauncherRun> {
  try {
    const args = [...launcherPreload(hostOam, extraPreload), LAUNCHER, "--version"];
    const { stdout, stderr } = await execFileAsync(process.execPath, args, {
      env: launcherEnv(extraEnv),
      // Each case boots one to three Node processes, and a bare Node start has
      // been measured at ~11s on a contended Windows box. Generous on purpose:
      // this turns a hang into a failure, it is not a performance budget.
      timeout: 60_000,
    });
    return { code: 0, stdout, stderr };
  } catch (err) {
    const e = err as { code?: number; stdout?: string; stderr?: string };
    return { code: typeof e.code === "number" ? e.code : -1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
  }
}

type LiveRun = { code: number | null; stdout: string; stderr: string; answered: number[] };

/**
 * Run the REAL bin as a stdio MCP server (no `--version`) and prove it keeps
 * serving past a given point, which `--version` exits too quickly to show.
 *
 * `initialize` (id 1) is written the moment the launcher starts, the way an MCP
 * host writes it. Once it is answered AND `after` has matched stderr, `ping`
 * (id 2) is sent; once that is answered too, stdin is closed and the run ends
 * when the launcher exits. `answered` lists the ids that got a response. A
 * launcher that dies early simply never answers, so every outcome resolves --
 * the 60s guard only turns a genuine hang into a failure.
 */
function runLauncherLive(
  hostOam: string | undefined,
  extraEnv: Record<string, string>,
  extraPreload: string,
  after: RegExp,
): Promise<LiveRun> {
  const request = (id: number, method: string, params: object) =>
    `${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`;
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, [...launcherPreload(hostOam, extraPreload), LAUNCHER], {
      env: launcherEnv(extraEnv),
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const answered: number[] = [];
    let pinged = false;
    const guard = setTimeout(() => child.kill(), 60_000);
    const step = () => {
      for (const id of [1, 2]) {
        if (!answered.includes(id) && new RegExp(`"id":${id}[,}]`).test(stdout)) answered.push(id);
      }
      if (!pinged && answered.includes(1) && after.test(stderr)) {
        pinged = true;
        child.stdin.write(request(2, "ping", {}));
      }
      if (answered.includes(2)) child.stdin.end();
    };
    // A launcher that has already exited closes its stdin; that EPIPE is the
    // failure being observed, not a harness error.
    child.stdin.on("error", () => {});
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
      step();
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
      step();
    });
    child.on("close", (code) => {
      clearTimeout(guard);
      resolvePromise({ code, stdout, stderr, answered });
    });
    child.stdin.write(
      request(1, "initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "launcher-test", version: "0" },
      }),
    );
  });
}

const servedInProcess = (run: LauncherRun) =>
  run.code === 0 && run.stdout.trim() === PKG_VERSION && /LAUNCHER_ARGV1=.*dist[\\/]index\.js/.test(run.stderr);

describe("launcher on an oam host", () => {
  // No skip when dist/index.js is missing: this file only runs compiled, from
  // dist/, and `npm test` builds the bundle in the same step. A missing bundle
  // fails the in-process case loudly, with the import error in its message.

  it("control: on plain Node the launcher still discovers and spawns", async () => {
    // Without this, the in-process cases below would also pass for a launcher
    // that ALWAYS runs in-process and never uses oam at all.
    const run = await runLauncher(undefined);
    assert.equal(servedInProcess(run), false, `expected a spawn, got ${JSON.stringify(run)}`);
    assert.notEqual(run.code, 0);
  });

  it("serves in-process instead of spawning a nested oam", async () => {
    const envs: Record<string, string>[] = [{}, { LEMONSQUEEZY_MCP_RUNTIME: "oam" }];
    for (const extraEnv of envs) {
      const run = await runLauncher("0.29.0", extraEnv);
      assert.equal(servedInProcess(run), true, `${JSON.stringify(extraEnv)} -> ${JSON.stringify(run)}`);
    }
  });

  it("still spawns under LEMONSQUEEZY_MCP_SANDBOX=1, so --permission is not dropped", async () => {
    const run = await runLauncher("0.29.0", { LEMONSQUEEZY_MCP_SANDBOX: "1" });
    assert.equal(servedInProcess(run), false, `the sandbox must force a spawn, got ${JSON.stringify(run)}`);
    assert.notEqual(run.code, 0);
    // A spawned child failing, not the launcher diagnosing: every launcher
    // message starts with `lemonsqueezy-mcp: `.
    assert.doesNotMatch(run.stderr, /^lemonsqueezy-mcp: /m);
  });

  it("warns on stderr, and runs without the sandbox, for an unrecognised LEMONSQUEEZY_MCP_SANDBOX", async () => {
    // Off, as before -- a typo must not switch modes -- but no longer in silence.
    const run = await runLauncher("0.29.0", { LEMONSQUEEZY_MCP_SANDBOX: "yes" });
    assert.match(
      run.stderr,
      /^lemonsqueezy-mcp: LEMONSQUEEZY_MCP_SANDBOX="yes" is not 1 or true; running without the sandbox\.$/m,
    );
    assert.equal(
      servedInProcess(run),
      true,
      `an invalid value is off, so a supported host serves: ${JSON.stringify(run)}`,
    );
  });

  it("still discovers when the host oam is below the floor", async () => {
    const run = await runLauncher("0.28.0");
    assert.equal(servedInProcess(run), false, `a below-floor host must not shortcut, got ${JSON.stringify(run)}`);
    assert.notEqual(run.code, 0);
    assert.doesNotMatch(run.stderr, /^lemonsqueezy-mcp: /m);
  });
});

/**
 * An environment with no oam anywhere: HOME and LOCALAPPDATA point at an
 * empty directory, so the installed locations are empty, and PATH holds only
 * the directory of the Node running this test. Keeps a real oam on the
 * developer's box out of reach.
 */
function isolated(extra: Record<string, string> = {}): Record<string, string> {
  const empty = mkdtempSync(join(tmpdir(), "lemonsqueezy-mcp-launcher-home-"));
  return {
    PATH: dirname(process.execPath),
    USERPROFILE: empty,
    HOME: empty,
    LOCALAPPDATA: empty,
    OAM_BIN: join(tmpdir(), "no-such-dir", "oam.exe"),
    ...extra,
  };
}

/**
 * Preload that makes the launcher's FIRST spawn target a path that does not
 * exist, and lets every later spawn through. The chosen oam has already
 * passed its `--version` probe (that is execFileSync, not spawn), so this is
 * a binary deleted or replaced between the probe and the spawn.
 *
 * A failed spawn emits 'error' and then 'close' with the negative errno. On an
 * oam host the launcher pipes stdio and waits for 'close', so an unguarded
 * close handler process.exit()ed the launcher in the middle of the fallback
 * onLaunchFailed had just started.
 *
 * The failed child's 'close' is marked on stderr. This listener is attached
 * inside spawn(), before the launcher attaches its own, so the marker is
 * written before the launcher's handler runs: a launcher still answering
 * after the marker has survived that 'close'.
 */
const FAILED_SPAWN_CLOSED = "FAILED_SPAWN_CLOSED";
const failFirstSpawn = [
  'import childProcess from "node:child_process";',
  'import { syncBuiltinESMExports } from "node:module";',
  'import { writeSync as writeMarker } from "node:fs";',
  "const realSpawn = childProcess.spawn;",
  "let failed = false;",
  "childProcess.spawn = function (cmd, args, opts) {",
  "  if (failed) return realSpawn.call(this, cmd, args, opts);",
  "  failed = true;",
  '  const child = realSpawn.call(this, cmd + ".does-not-exist", args, opts);',
  `  child.on("close", () => writeMarker(2, ${JSON.stringify(FAILED_SPAWN_CLOSED)} + String.fromCharCode(10)));`,
  "  return child;",
  "};",
  "syncBuiltinESMExports();",
].join("\n");

describe("launcher with no usable oam", () => {
  it("names an OAM_BIN that does not exist instead of falling back silently", async () => {
    const run = await runLauncher(undefined, isolated());
    assert.equal(servedInProcess(run), true, JSON.stringify(run));
    assert.match(run.stderr, /^lemonsqueezy-mcp: OAM_BIN=.*does not exist; using Node instead\.$/m);
  });

  it("hands a below-floor oam host off to Node rather than serving on it", async () => {
    const run = await runLauncher("0.9.0", isolated());
    assert.equal(run.code, 0, JSON.stringify(run));
    assert.equal(run.stdout.trim(), PKG_VERSION, "the Node child must still serve");
    assert.match(
      run.stderr,
      /this process is oam 0\.9\.0, older than 0\.29\.0, and no newer oam was found; running on .*node/,
    );
    // Served by the child, not in the launcher process: argv[1] was never
    // pointed at dist/index.js.
    assert.match(run.stderr, /LAUNCHER_ARGV1=.*lemonsqueezy-mcp\.mjs/);
  });

  it("hands a below-floor oam host off to Node under the sandbox too", async () => {
    const run = await runLauncher("0.9.0", isolated({ LEMONSQUEEZY_MCP_SANDBOX: "1" }));
    assert.equal(run.code, 0, JSON.stringify(run));
    assert.equal(run.stdout.trim(), PKG_VERSION);
    assert.match(run.stderr, /LAUNCHER_ARGV1=.*lemonsqueezy-mcp\.mjs/);
  });

  it("refuses to serve on a below-floor oam host when there is no Node either", async () => {
    const noNode = mkdtempSync(join(tmpdir(), "lemonsqueezy-mcp-launcher-nopath-"));
    const run = await runLauncher("0.9.0", isolated({ PATH: noNode, OAM_BIN: join(noNode, "oam.exe") }));
    assert.equal(run.code, 1, JSON.stringify(run));
    assert.equal(run.stdout.trim(), "", "nothing may be served");
    assert.match(run.stderr, /no Node was found on PATH/);
  });

  it("hands LEMONSQUEEZY_MCP_RUNTIME=node off to Node even on a supported oam host", async () => {
    const run = await runLauncher("0.29.0", isolated({ LEMONSQUEEZY_MCP_RUNTIME: "node" }));
    assert.equal(run.code, 0, JSON.stringify(run));
    assert.equal(run.stdout.trim(), PKG_VERSION);
    assert.match(run.stderr, /LAUNCHER_ARGV1=.*lemonsqueezy-mcp\.mjs/);
  });

  it("serves a sandboxed supported oam host in-process, without --permission, when no fresh oam exists", async () => {
    // The sandbox is a preference for a fresh oam, not a guarantee of one: under
    // auto, a supported host with nothing to spawn still serves, as it always
    // has. The OAM_BIN note says why no fresh oam was used.
    const run = await runLauncher("0.29.0", isolated({ LEMONSQUEEZY_MCP_SANDBOX: "1" }));
    assert.equal(servedInProcess(run), true, JSON.stringify(run));
    assert.match(
      run.stderr,
      /^lemonsqueezy-mcp: OAM_BIN=.*does not exist; serving on this oam 0\.29\.0 without --permission\.$/m,
    );
  });

  it("exits instead under LEMONSQUEEZY_MCP_RUNTIME=oam when the sandbox has no fresh oam", async () => {
    const run = await runLauncher(
      "0.29.0",
      isolated({ LEMONSQUEEZY_MCP_SANDBOX: "1", LEMONSQUEEZY_MCP_RUNTIME: "oam" }),
    );
    assert.equal(run.code, 1, JSON.stringify(run));
    assert.equal(run.stdout.trim(), "", "nothing may be served");
    assert.match(run.stderr, /LEMONSQUEEZY_MCP_RUNTIME=oam but no usable oam \(0\.29\.0 or newer\) was found/);
    // The remedy names the cause seen -- a missing OAM_BIN -- not "install oam".
    assert.match(run.stderr, /^Point OAM_BIN at an existing oam binary, or unset it\.$/m);
    assert.doesNotMatch(run.stderr, /oamjs\.org/);
  });

  it("still falls back when the chosen oam fails to spawn on an oam host", async () => {
    // Below the floor: the fallback is a handoff to Node, which the failed
    // child's 'close' used to kill before it could serve.
    const run = await runLauncher("0.9.0", isolated({ OAM_BIN: process.execPath }), failFirstSpawn);
    assert.equal(run.code, 0, JSON.stringify(run));
    assert.equal(run.stdout.trim(), PKG_VERSION, "the Node fallback must still serve");
    assert.match(
      run.stderr,
      /^lemonsqueezy-mcp: failed to launch oam at .*; this process is oam 0\.9\.0, older than 0\.29\.0; running on .*node.* instead\.$/m,
    );
    // A newer oam WAS found -- it is the one that failed to launch.
    assert.doesNotMatch(run.stderr, /no newer oam was found/);
    assert.match(run.stderr, /LAUNCHER_ARGV1=.*lemonsqueezy-mcp\.mjs/);
  });

  it("keeps serving a sandboxed supported oam host in-process after the fresh oam fails to spawn", async () => {
    // At the floor with the sandbox on, the fallback is in-process on the host,
    // without --permission. `--version` cannot show this regression: it exits
    // before the failed child's 'close' arrives. A live server can -- the
    // failed child's 'close' used to exit the launcher with the negative errno
    // underneath the server it had just started.
    const run = await runLauncherLive(
      "0.29.0",
      isolated({ LEMONSQUEEZY_MCP_SANDBOX: "1", OAM_BIN: process.execPath }),
      failFirstSpawn,
      new RegExp(FAILED_SPAWN_CLOSED),
    );
    assert.deepEqual(
      run.answered,
      [1, 2],
      `must answer before AND after the failed child closes: ${JSON.stringify(run)}`,
    );
    assert.equal(run.code, 0, JSON.stringify(run));
    assert.match(run.stderr, /LAUNCHER_ARGV1=.*dist[\\/]index\.js/, "served in-process, not by a child");
    assert.match(
      run.stderr,
      /^lemonsqueezy-mcp: failed to launch oam at .*; serving on this oam 0\.29\.0 without --permission\.$/m,
    );
  });
});

/**
 * Preload that answers the launcher's `oam --version` probe for any binary
 * whose path contains one of `versions`' keys, and passes every other
 * execFileSync through. Lets empty placeholder files stand in for oam binaries
 * of chosen versions, so discovery can be driven without a real oam.
 */
function fakeOamVersions(versions: Record<string, string>): string {
  return [
    'import cpForVersions from "node:child_process";',
    'import { syncBuiltinESMExports as syncFakeVersions } from "node:module";',
    "const realExecFileSync = cpForVersions.execFileSync;",
    `const fakeVersions = ${JSON.stringify(versions)};`,
    "cpForVersions.execFileSync = function (cmd, args, opts) {",
    "  for (const [marker, version] of Object.entries(fakeVersions)) {",
    '    if (String(cmd).includes(marker)) return "oam " + version + String.fromCharCode(10);',
    "  }",
    "  return realExecFileSync.call(this, cmd, args, opts);",
    "};",
    "syncFakeVersions();",
  ].join("\n");
}

/**
 * Preload that writes the `stdio` option of every spawn() the launcher makes to
 * stderr, one `SPAWN_STDIO=<json>` line per call, then spawns as normal. Under
 * real Node a piped and an inherited handoff serve identically, so the option
 * itself is the only thing that shows which one the launcher chose.
 */
const recordSpawnStdio = [
  'import cpForStdio from "node:child_process";',
  'import { syncBuiltinESMExports as syncSpawnStdio } from "node:module";',
  'import { writeSync as writeStdioLine } from "node:fs";',
  "const realSpawnForStdio = cpForStdio.spawn;",
  "cpForStdio.spawn = function (cmd, args, opts) {",
  '  writeStdioLine(2, "SPAWN_STDIO=" + JSON.stringify(opts?.stdio) + String.fromCharCode(10));',
  "  return realSpawnForStdio.call(this, cmd, args, opts);",
  "};",
  "syncSpawnStdio();",
].join("\n");

describe("launcher wiring", () => {
  // pickNewest() and runtimePlan() are pinned above as pure functions. These pin
  // that the launcher actually calls them the way it says: a launcher that took
  // the first usable oam, or never piped, would pass every unit test above.

  it("spawns the newest discovered oam, not the first one found", async () => {
    // An installed oam at the floor, searched first, and a newer one on PATH.
    // Both are empty placeholder files; the preload answers their version
    // probes, and makes the spawn fail so the run ends in-process on Node.
    const exe = process.platform === "win32" ? "oam.exe" : "oam";
    const home = mkdtempSync(join(tmpdir(), "lemonsqueezy-mcp-launcher-installed-"));
    const onPath = mkdtempSync(join(tmpdir(), "lemonsqueezy-mcp-launcher-onpath-"));
    mkdirSync(join(home, ".oam", "bin"), { recursive: true });
    writeFileSync(join(home, ".oam", "bin", exe), "");
    writeFileSync(join(onPath, exe), "");

    const run = await runLauncher(
      undefined,
      isolated({ USERPROFILE: home, HOME: home, LOCALAPPDATA: home, PATH: onPath }),
      `${fakeOamVersions({ "launcher-installed-": "0.29.0", "launcher-onpath-": "0.30.0" })}\n${failFirstSpawn}`,
    );
    assert.equal(servedInProcess(run), true, JSON.stringify(run));
    // The OAM_BIN note names the oam chosen in its place, with its version.
    assert.match(
      run.stderr,
      /^lemonsqueezy-mcp: OAM_BIN=.* does not exist; using .*launcher-onpath-.* \(oam 0\.30\.0\)\.$/m,
    );
    assert.match(run.stderr, /^lemonsqueezy-mcp: failed to launch oam at .*launcher-onpath-.*; using Node instead\.$/m);
  });

  it("looks for oam in OAM_INSTALL_DIR", async () => {
    // A custom install target, not on PATH and not one of the default
    // locations, holding the only oam there is.
    const exe = process.platform === "win32" ? "oam.exe" : "oam";
    const installDir = mkdtempSync(join(tmpdir(), "lemonsqueezy-mcp-launcher-installdir-"));
    writeFileSync(join(installDir, exe), "");

    const run = await runLauncher(
      undefined,
      isolated({ OAM_INSTALL_DIR: installDir }),
      `${fakeOamVersions({ "launcher-installdir-": "0.29.0" })}\n${failFirstSpawn}`,
    );
    assert.equal(servedInProcess(run), true, JSON.stringify(run));
    assert.match(
      run.stderr,
      /^lemonsqueezy-mcp: OAM_BIN=.* does not exist; using .*launcher-installdir-.* \(oam 0\.29\.0\)\.$/m,
    );
  });

  it("pipes a handoff from an oam host, and inherits stdio from a Node host", async () => {
    // Below the floor with nothing else to run on, the handoff goes to Node.
    const fromOam = await runLauncher("0.9.0", isolated(), recordSpawnStdio);
    assert.equal(fromOam.code, 0, JSON.stringify(fromOam));
    assert.equal(fromOam.stdout.trim(), PKG_VERSION, "the piped Node child must still serve");
    assert.match(fromOam.stderr, /^SPAWN_STDIO=\["pipe","pipe","pipe"\]$/m);

    // Control: OAM_BIN pinned to this Node makes a Node host spawn it as oam.
    const fromNode = await runLauncher(undefined, {}, recordSpawnStdio);
    assert.match(fromNode.stderr, /^SPAWN_STDIO="inherit"$/m, JSON.stringify(fromNode));
  });
});
