import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// The same one-level hop src/oam-floor.test.ts uses: authored in src/, executed
// from dist/, so resolving off import.meta.url reaches the repo root either way.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CHECKER = join(repoRoot, "scripts", "check-yaw-mcp-floor.mjs");

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** A synthetic repo carrying only the files the checker reads. */
function fixture(files: { compliance?: string; readme?: string; claudeMd?: string }): string {
  const root = mkdtempSync(join(tmpdir(), "lemonsqueezy-mcp-yaw-floor-"));
  dirs.push(root);
  const devDependencies = files.compliance === undefined ? {} : { "@yawlabs/mcp-compliance": files.compliance };
  writeFileSync(join(root, "package.json"), JSON.stringify({ name: "fixture", devDependencies }));
  if (files.readme !== undefined) writeFileSync(join(root, "README.md"), files.readme);
  if (files.claudeMd !== undefined) writeFileSync(join(root, "CLAUDE.md"), files.claudeMd);
  return root;
}

/** Offline on purpose: these cases are about drift, not the registry. */
function runChecker(root: string): { code: number | null; out: string } {
  const r = spawnSync(process.execPath, [CHECKER, "--offline", "--root", root], {
    encoding: "utf8",
    timeout: 60_000,
  });
  return { code: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

/**
 * Online on purpose: no --offline, so the staleness half runs too. A --import
 * data-URL preload replaces globalThis.fetch in the checker process, so the
 * registry answer is whatever the test (or a thrown error) dictates.
 */
function runCheckerOnline(root: string, fetchBody: string): { code: number | null; out: string } {
  const stub = "data:text/javascript," + encodeURIComponent(fetchBody);
  const r = spawnSync(process.execPath, ["--import", stub, CHECKER, "--root", root], {
    encoding: "utf8",
    timeout: 60_000,
  });
  return { code: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

describe("the Yaw MCP floor is consistent across this repo", () => {
  it("the real repo agrees with itself", () => {
    const r = runChecker(repoRoot);
    assert.equal(r.code, 0, `check-yaw-mcp-floor reported drift in this repo:\n${r.out}`);
    assert.match(r.out, /no drift/);
  });
});

describe("check-yaw-mcp-floor catches drift", () => {
  it("passes a tree with the pinned range and a current claim", () => {
    const root = fixture({ compliance: "0.21.5", readme: "Tested with Yaw MCP 1.2.10 or newer.\n" });
    const r = runChecker(root);
    assert.equal(r.code, 0, r.out);
  });

  it("flags a @yawlabs/mcp-compliance devDependency on another range", () => {
    const root = fixture({ compliance: "^0.19.0" });
    const r = runChecker(root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DRIFT: package\.json pins @yawlabs\/mcp-compliance \^0\.19\.0/);
  });

  it("does not require the devDependency at all", () => {
    const r = runChecker(fixture({ readme: "Tested with Yaw MCP 1.2.10 or newer.\n" }));
    assert.equal(r.code, 0, r.out);
  });

  it("flags a README claim naming the previous floor, with file and line", () => {
    const root = fixture({ compliance: "0.21.5", readme: "# x\n\nTested with Yaw MCP 1.1.13 or newer.\n" });
    const r = runChecker(root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /README\.md:3 +says 1\.1\.13/);
  });

  it("flags a stale yaw-mcp claim in CLAUDE.md", () => {
    const root = fixture({ claudeMd: "Needs yaw-mcp 1.0.17 or newer.\n" });
    const r = runChecker(root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /CLAUDE\.md:1 +says 1\.0\.17/);
  });

  it("does NOT flag historical mentions of older releases", () => {
    const root = fixture({
      readme:
        "Cutting @yawlabs/mcp 1.0.17 moved the grader.\n" +
        "0.20.2 is the one Yaw MCP 1.1.12 requires.\n" +
        "Yaw MCP keeps the first 100,000 bytes by default.\n" +
        "yaw-mcp set lemonsqueezy env.LEMONSQUEEZY_API_KEY --secret\n",
    });
    const r = runChecker(root);
    assert.equal(r.code, 0, r.out);
  });

  it("drifts on an unparseable package.json instead of crashing or passing", () => {
    const root = fixture({});
    writeFileSync(join(root, "package.json"), "{not json");
    const r = runChecker(root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DRIFT: could not read package\.json/);
  });

  it("drifts on a missing package.json instead of crashing or passing", () => {
    const root = fixture({});
    rmSync(join(root, "package.json"));
    const r = runChecker(root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DRIFT: could not read package\.json/);
  });

  it("flags the v-prefixed 'or later' spelling of a stale claim", () => {
    const root = fixture({ compliance: "0.21.5", readme: "Tested with Yaw MCP v0.0.1 or later.\n" });
    const r = runChecker(root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /says 0\.0\.1/);
  });

  it("accepts the v-prefixed spelling of the current floor", () => {
    const root = fixture({ compliance: "0.21.5", readme: "Tested with Yaw MCP v1.2.10 or newer.\n" });
    const r = runChecker(root);
    assert.equal(r.code, 0, r.out);
  });

  it("reports both drift kinds when the range and a claim are stale together", () => {
    const root = fixture({ compliance: "^0.19.0", readme: "Tested with Yaw MCP 0.0.1 or newer.\n" });
    const r = runChecker(root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DRIFT: package\.json pins/);
    assert.match(r.out, /DRIFT: 1 Yaw MCP floor claim/);
  });
});

describe("check-yaw-mcp-floor entry point", () => {
  it("still reports drift when invoked through a junctioned or symlinked scripts/", () => {
    // Node realpaths the main module's URL but not argv[1], so a plain compare
    // skipped main() through a link. The link is unlinked by hand, and its parent
    // only queued for the recursive cleanup once it is gone, so that cleanup can
    // never walk into the real scripts/ through it.
    const linkParent = mkdtempSync(join(tmpdir(), "lemonsqueezy-mcp-yaw-floor-link-"));
    const linked = join(linkParent, "scripts");
    symlinkSync(join(repoRoot, "scripts"), linked, "junction");
    const driftRoot = fixture({ readme: "Tested with Yaw MCP 0.0.1 or newer.\n" });
    let r: ReturnType<typeof spawnSync>;
    try {
      r = spawnSync(process.execPath, [join(linked, "check-yaw-mcp-floor.mjs"), "--offline", "--root", driftRoot], {
        encoding: "utf8",
        timeout: 60_000,
      });
    } finally {
      unlinkSync(linked);
      dirs.push(linkParent);
    }
    const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    assert.equal(r.status, 1, out);
    assert.match(out, /says 0\.0\.1/);
  });
});

describe("check-yaw-mcp-floor staleness check (online, stubbed fetch)", () => {
  // A current fixture: pinned range plus a claim naming the floor, so the offline
  // half is clean and only the stubbed registry answer decides the output.
  const current = () => fixture({ compliance: "0.21.5", readme: "Tested with Yaw MCP 1.2.10 or newer.\n" });
  const registry = (version: string, compliance: string) =>
    `globalThis.fetch = async () => ({ ok: true, json: async () => ({ version: ${JSON.stringify(version)},` +
    ` dependencies: { "@yawlabs/mcp-compliance": ${JSON.stringify(compliance)} } }) });`;

  it("warns when a newer @yawlabs/mcp release exists", () => {
    const r = runCheckerOnline(current(), registry("99.0.0", "0.21.5"));
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /WARNING: @yawlabs\/mcp 99\.0\.0 is the latest/);
  });

  it("warns when the latest release moved its mcp-compliance range", () => {
    const r = runCheckerOnline(current(), registry("1.2.10", "9.9.9"));
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /WARNING: @yawlabs\/mcp 1\.2\.10 is the latest \(mcp-compliance 9\.9\.9\)/);
  });

  it("says current when the floor matches the latest release", () => {
    const r = runCheckerOnline(current(), registry("1.2.10", "0.21.5"));
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /current: matches the latest @yawlabs\/mcp release/);
  });

  it("never fails when the registry cannot be reached", () => {
    const r = runCheckerOnline(
      current(),
      'globalThis.fetch = async () => { throw new Error("simulated network down"); };',
    );
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /staleness not checked: simulated network down/);
  });
});
