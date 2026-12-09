import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// One level below the repo root in both layouts (src/ and dist/).
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const releaseSh = readFileSync(resolve(repoRoot, "release.sh"), "utf-8");

/**
 * Git for Windows' bash -- never C:\Windows\System32\bash.exe (WSL), which PATH
 * can find first -- and plain `bash` elsewhere. Null when there is none.
 */
function findBash(): string | null {
  if (process.platform !== "win32") return "bash";
  try {
    const exec = execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim();
    const root = resolve(exec, "..", "..", "..");
    for (const rel of ["usr/bin/bash.exe", "bin/bash.exe"]) {
      if (existsSync(join(root, rel))) return join(root, rel);
    }
  } catch {
    // No git, so no Git Bash.
  }
  return null;
}
const BASH = findBash();

/** A top-level shell function from release.sh, verbatim. */
function shellFn(name: string): string {
  const fn = new RegExp(`^${name}\\(\\) \\{\\n[\\s\\S]*?\\n\\}$`, "m").exec(releaseSh)?.[0];
  assert.ok(fn, `${name}() not found in release.sh`);
  return fn;
}

/**
 * Runs `script` in bash after the given release.sh functions; `args` become
 * its "$@". Values that must keep a trailing CR travel in `env`, not `args`:
 * Git Bash drops a trailing CR from a command-line argument.
 */
function runBash(fns: string[], script: string, args: string[] = [], env: Record<string, string> = {}) {
  return spawnSync(BASH as string, ["-c", `${fns.map(shellFn).join("\n")}\n${script}`, "release-sh-test", ...args], {
    encoding: "utf8",
    env: { ...process.env, ...env },
    timeout: 60_000,
  });
}

describe("release.sh registry_token_accepted", () => {
  it("takes only a whole ghp_ token, not a bare prefix or a CR-suffixed one", { skip: !BASH && "no bash" }, () => {
    // A `ghp_*` glob passed "ghp_" alone and "ghp_...\r" (a CRLF line in
    // ~/.bash_profile); both then failed at step 7's login, after npm and the
    // GitHub release had shipped. The token travels in the environment so its
    // trailing CR survives.
    const accepted = (token: string) => {
      const r = runBash(["registry_token_accepted"], 'registry_token_accepted "$PROBE_TOKEN"', [], {
        PROBE_TOKEN: token,
      });
      assert.ok(r.status === 0 || r.status === 1, `unexpected exit ${r.status}: ${r.stderr}`);
      return r.status === 0;
    };
    assert.equal(accepted("ghp_AbC123xyz789DEF456ghi012JKL345mno678"), true);
    assert.equal(accepted("ghp_"), false, "bare prefix");
    assert.equal(accepted("ghp_AbC123xyz789DEF456ghi012JKL345mno678\r"), false, "trailing CR");
    assert.equal(accepted("gho_AbC123xyz789DEF456ghi012JKL345mno678"), false, "gho_ OAuth token");
    for (const bad of ["", "ghp_AbC 123", "github_pat_AbC123", "xghp_AbC123", " ghp_AbC123"]) {
      assert.equal(accepted(bad), false, JSON.stringify(bad));
    }
  });
});

describe("release.sh mcp-publisher pin", () => {
  it("pins mcp-publisher 1.8.23 and downloads that exact release, never latest", () => {
    assert.match(releaseSh, /^ {2}MCP_PUBLISHER_VERSION=1\.8\.23$/m);
    assert.doesNotMatch(releaseSh, /releases\/latest\/download/);
    assert.match(
      releaseSh,
      /"https:\/\/github\.com\/modelcontextprotocol\/registry\/releases\/download\/v\$\{MCP_PUBLISHER_VERSION\}\/mcp-publisher_\$\{OS\}_\$\{ARCH\}\.tar\.gz"/,
    );
  });

  it("embeds the official v1.8.23 tarball SHA-256 for every platform and fails closed on an unknown one", () => {
    const hashes: Record<string, string> = {
      darwin_amd64: "6f322f40c026617fa52d12fc759a180cb39a1b5faa4f6952d214985cb5dbb734",
      darwin_arm64: "8de65360d7f6334132f71418459eed525932f57f664bfaf1b9923b9df35c3a00",
      linux_amd64: "d338561760933e87af6dfce4673b0b9e76d2bb7b954f8d090a9285a77a2d449c",
      linux_arm64: "e51a5525015dafba9ec38a5a2efc624b9a224c0a5f6263332656b6e7ed53edf8",
      windows_amd64: "69addf31645af2fb8f2ca488efb5176237441f4b18e36f4fd55f9520a8980bcc",
      windows_arm64: "fb9ca557dcdcf13936b50f1ad06049c728d26c0682d99ce1ffc186bdcb2bbdd6",
    };
    const pinned = [...releaseSh.matchAll(/^ {4}([a-z]+_[a-z0-9]+)\) +MP_SHA256=([0-9a-f]{64}) ;;$/gm)];
    assert.deepEqual(Object.fromEntries(pinned.map((m) => [m[1], m[2]])), hashes);
    assert.match(releaseSh, /^ {4}\*\) MP_SHA256="" ;;$/m);
    assert.match(
      releaseSh,
      /\[ -n "\$MP_SHA256" \] \|\| fail "No pinned mcp-publisher checksum for \$\{OS\}\/\$\{ARCH\} -- set MCP_PUBLISHER/,
    );
    // The fail-closed check sits on the no-MCP_PUBLISHER path only.
    const override = releaseSh.search(/if \[ -n "\$\{MCP_PUBLISHER:-\}" \]; then\n {4}MP="\$MCP_PUBLISHER"/);
    assert.ok(override !== -1 && override < releaseSh.indexOf('[ -n "$MP_SHA256" ] || fail'));
    // A mismatched download is refused, and the check runs before extraction.
    assert.match(releaseSh, /if \[ "\$MP_GOT_SHA" != "\$MP_SHA256" \]; then\n\s*rm -rf "\$MP_TMP"\n\s*fail "/);
    assert.ok(
      releaseSh.indexOf('if [ "$MP_GOT_SHA" != "$MP_SHA256" ]; then') <
        releaseSh.indexOf('tar xzf "$MP_TMP/mp.tar.gz"'),
    );
  });

  it("caches at a version + os/arch path, reused only with a sidecar naming the pinned hash", () => {
    assert.match(
      releaseSh,
      /MP="\$HOME\/\.local\/bin\/mcp-publisher-v\$\{MCP_PUBLISHER_VERSION\}-\$\{OS\}_\$\{ARCH\}"/,
    );
    assert.match(releaseSh, /MP_SIDECAR="\$\{MP\}\.sha256"/);
    assert.match(releaseSh, /\[ "\$\(sed -n 's\/\^tarball=\/\/p' "\$MP_SIDECAR"\)" = "\$MP_SHA256" \]/);
    assert.match(releaseSh, /\[ "\$\(sed -n 's\/\^binary=\/\/p' "\$MP_SIDECAR"\)" = "\$\(mp_sha256 "\$MP"\)" \]/);
    assert.match(
      releaseSh,
      /printf 'tarball=%s\\nbinary=%s\\n' "\$MP_SHA256" "\$\(mp_sha256 "\$MP"\)" > "\$MP_SIDECAR"/,
    );
    assert.ok(
      releaseSh.indexOf('if [ "$MP_GOT_SHA" != "$MP_SHA256" ]; then') < releaseSh.indexOf('> "$MP_SIDECAR"'),
      "the sidecar is written before the hash check",
    );
    // The binary must report the pinned version before it is used.
    assert.match(releaseSh, /\*"mcp-publisher \$\{MCP_PUBLISHER_VERSION\} "\*\) ;;/);
  });

  it("takes the arch from mcp_publisher_arch, not uname -m alone", () => {
    assert.doesNotMatch(releaseSh, /^\s*ARCH=\$\(uname -m/m);
    assert.match(
      releaseSh,
      /ARCH=\$\(mcp_publisher_arch "\$OS" "\$\(uname -m\)" "\$\{PROCESSOR_ARCHITEW6432:-\}" "\$\{PROCESSOR_ARCHITECTURE:-\}" "\$\{PROCESSOR_IDENTIFIER:-\}"\)/,
    );
  });

  it("mcp_publisher_arch sees ARM64 Windows through x64 Git Bash emulation", { skip: !BASH && "no bash" }, () => {
    const arch = (...args: string[]) => {
      const out = runBash(["mcp_publisher_arch"], 'mcp_publisher_arch "$@"', args);
      assert.equal(out.status, 0, out.stderr);
      return out.stdout.trim();
    };
    // x64 Git Bash on ARM64: uname -m x86_64, PROCESSOR_ARCHITECTURE AMD64,
    // PROCESSOR_ARCHITEW6432 unset; only PROCESSOR_IDENTIFIER says ARMv8.
    assert.equal(arch("windows", "x86_64", "", "AMD64", "ARMv8 (64-bit) Family 8 Model 1"), "arm64");
    assert.equal(arch("windows", "x86_64", "", "ARM64", "ARMv8 (64-bit)"), "arm64");
    assert.equal(arch("windows", "i686", "ARM64", "x86", "ARMv8 (64-bit)"), "arm64");
    assert.equal(arch("windows", "x86_64", "", "AMD64", "Intel64 Family 6 Model 154"), "amd64");
    assert.equal(arch("linux", "aarch64", "", "", ""), "arm64");
    assert.equal(arch("linux", "x86_64", "", "", ""), "amd64");
    assert.equal(arch("darwin", "arm64", "", "", ""), "arm64");
    assert.equal(arch("darwin", "x86_64", "", "", ""), "amd64");
    // PROCESSOR_* only count on Windows.
    assert.equal(arch("linux", "x86_64", "", "", "ARMv8 (64-bit)"), "amd64");
  });
});
