import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { execa } from "execa";
const root = process.cwd(),
  out = path.join(root, ".acs-dev", "release");
fs.mkdirSync(out, { recursive: true });
const result = await execa(
  "npm",
  ["pack", "--json", "--pack-destination", out],
  { cwd: root },
);
const [pack] = JSON.parse(result.stdout.slice(result.stdout.indexOf("[\n")));
const files = new Set(pack.files.map((f) => f.path));
for (const required of [
  "dist/acs.mjs",
  "dist/third-party.txt",
  "LICENSE",
  "NOTICE",
  "THIRD_PARTY_NOTICES.md",
  "templates/ts-node-service/package-lock.json",
  "templates/java-maven-cli/.mvn/wrapper/maven-wrapper.properties",
  "schemas/report.json",
  "licenses/upstream/ECC-LICENSE",
  "docs/support-matrix.md",
])
  assert.ok(files.has(required), required);
assert.ok(
  ![...files].some((f) =>
    /(^|\/)(?:\.git|\.reference-repos|\.acs-dev|node_modules)(\/|$)/.test(f),
  ),
);
const prefix = fs.mkdtempSync(path.join(os.tmpdir(), "acs-install-"));
const tarball = path.join(out, pack.filename);
const summary = {
  tarball: pack.filename,
  integrity: pack.integrity,
  fileCount: files.size,
  os: process.platform,
  node: process.version,
  operations: [],
};
try {
  await execa(
    "npm",
    [
      "install",
      "--prefix",
      prefix,
      "--no-audit",
      "--no-fund",
      "--offline",
      tarball,
    ],
    { cwd: prefix },
  );
  const bin = path.join(
    prefix,
    "node_modules",
    ".bin",
    process.platform === "win32" ? "acs.cmd" : "acs",
  );
  const env = { ...process.env, GOCACHE: path.join(out, "go-cache") };
  async function run(args, want = 0) {
    const r = await execa(bin, args, {
      cwd: prefix,
      env,
      reject: false,
      timeout: 240000,
    });
    assert.equal(r.exitCode, want, (r.stdout + "\n" + r.stderr).slice(-1400));
    summary.operations.push({ command: args[0], exit: r.exitCode });
    return r.stdout;
  }
  await run(["--help"]);
  assert.equal(JSON.parse(await run(["profiles", "list", "--json"])).length, 9);
  const sample = path.join(prefix, "团 队 & api");
  await run([
    "init",
    sample,
    "--profile",
    "go-http-service",
    "--agents",
    "codex,claude,generic",
    "--json",
  ]);
  const verified = JSON.parse(
    await run(["verify", sample, "--preset", "ci", "--json"]),
  );
  summary.checks = verified.results.map((r) => ({
    id: r.id,
    status: r.status,
    rawExitCode: r.rawExitCode,
  }));
  function checkLicenses(dir) {
    for (const name of ["LICENSE", "NOTICE"]) {
      const original = fs.readFileSync(path.join(root, name), "utf8");
      const copy = fs.readFileSync(
        path.join(dir, ".acs/licenses", "ACS-" + name),
        "utf8",
      );
      assert.equal(
        copy.replaceAll("\r\n", "\n"),
        original.replaceAll("\r\n", "\n"),
      );
    }
  }
  checkLicenses(sample);
  const old = path.join(prefix, "existing");
  fs.cpSync(path.join(root, "tests/fixtures/existing-go"), old, {
    recursive: true,
  });
  await run(["attach", old, "--profile", "go-http-service", "--dry-run"]);
  const projectLicense = path.join(old, "LICENSE");
  const originalLicense = "Copyright Example Project. All rights reserved.\n";
  fs.writeFileSync(projectLicense, originalLicense);
  await run(["attach", old, "--profile", "go-http-service", "--apply"]);
  await run(["rules", "explain", "common.delivery", "--project", old]);
  await run(["context", old, "--task", "review", "--paths", "router.go"]);
  await run(["verify", old, "--preset", "ci"]);
  await run(["update", old, "--dry-run"]);
  const cfg = path.join(old, ".acs/config.yaml");
  fs.writeFileSync(
    cfg,
    fs
      .readFileSync(cfg, "utf8")
      .replace("workflow: standard", "workflow: small"),
  );
  await run(["verify", old], 2);
  await run(["update", old, "--apply"]);
  checkLicenses(old);
  assert.equal(fs.readFileSync(projectLicense, "utf8"), originalLicense);
  assert.ok(
    fs
      .readFileSync(path.join(old, "AGENTS.md"), "utf8")
      .includes("workflows/small"),
  );
  await run(["verify", old, "--preset", "quick"]);
  fs.writeFileSync(
    path.join(out, "smoke.json"),
    JSON.stringify(summary, null, 2),
  );
  console.log(JSON.stringify(summary, null, 2));
} finally {
  if (
    path.dirname(prefix) === path.resolve(os.tmpdir()) &&
    path.basename(prefix).startsWith("acs-install-")
  )
    fs.rmSync(prefix, { recursive: true, force: true });
}
