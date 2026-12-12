import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterAll, expect, it } from "vitest";
const base = fs.mkdtempSync(path.join(os.tmpdir(), "acs-retention-"));
afterAll(() => fs.rmSync(base, { recursive: true, force: true }));
const cmd = (file: string, args: string[], cwd: string) =>
  spawnSync(file, args, { cwd, encoding: "utf8", timeout: 30000 });
function cli(args: string[], exe = path.resolve("dist/acs.mjs")) {
  const r = cmd(process.execPath, [exe, ...args, "--json"], base);
  return { exit: r.status, data: JSON.parse(r.stdout) };
}
it("keeps logical baselines across Git newline conversion and discloses tracked local files", () => {
  const dir = path.join(base, "tracked");
  expect(cli(["init", dir, "--profile", "go-http-service"]).exit).toBe(0);
  function convert(d: string) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) convert(p);
      else
        fs.writeFileSync(
          p,
          fs.readFileSync(p, "utf8").replace(/\r?\n/g, "\r\n"),
        );
    }
  }
  convert(path.join(dir, ".acs"));
  convert(path.join(dir, ".github"));
  for (const name of ["AGENTS.md", "CLAUDE.md", ".gitignore"]) {
    const p = path.join(dir, name);
    fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace(/\r?\n/g, "\r\n"));
  }
  expect(cmd("git", ["init", "-q"], dir).status).toBe(0);
  fs.writeFileSync(path.join(dir, ".acs/local.json"), "{}");
  expect(cmd("git", ["add", "-f", "--", ".acs/local.json"], dir).status).toBe(
    0,
  );
  const result = cli(["update", dir, "--dry-run"]);
  expect(result.exit).toBe(0);
  expect(result.data.changes).toEqual([]);
  expect(result.data.trackedLocalFiles).toContain(".acs/local.json");
});
it("keeps the frozen snapshot when the installed profile is changed until explicit update", () => {
  const install = path.join(base, "installation");
  fs.mkdirSync(install);
  for (const name of [
    "dist",
    "profiles",
    "packs",
    "templates",
    "licenses",
    "LICENSE",
    "NOTICE",
  ])
    fs.cpSync(path.resolve(name), path.join(install, name), {
      recursive: true,
    });
  const exe = path.join(install, "dist/acs.mjs"),
    dir = path.join(base, "locked");
  const p = path.join(install, "profiles/go-http-service.json"),
    profile = JSON.parse(fs.readFileSync(p, "utf8"));
  const check = profile.checks.find((c: { id: string }) => c.id === "format");
  profile.tools = [{ name: "node", args: ["--version"], pattern: "^v" }];
  for (const row of profile.checks) row.quick = row.id === "format";
  check.command = { exe: "node", args: ["-e", "process.exit(0)"], cwd: "." };
  check.evidence = [{ kind: "exit" }];
  fs.writeFileSync(p, JSON.stringify(profile));
  expect(cli(["init", dir, "--profile", "go-http-service"], exe).exit).toBe(0);
  check.command.args = ["-e", "process.exit(1)"];
  check.timeoutMs = 17123;
  fs.writeFileSync(p, JSON.stringify(profile));
  const snapshot = path.join(dir, ".acs/checks.json"),
    before = fs.readFileSync(snapshot, "utf8");
  expect(cli(["verify", dir, "--preset", "quick"], exe).exit).toBe(0);
  expect(fs.readFileSync(snapshot, "utf8")).toBe(before);
  const preview = cli(["update", dir, "--dry-run"], exe);
  expect(preview.data.changes.map((x: { path: string }) => x.path)).toContain(
    ".acs/checks.json",
  );
  expect(cli(["update", dir, "--apply"], exe).exit).toBe(0);
  expect(
    JSON.parse(fs.readFileSync(snapshot, "utf8")).checks[0].timeoutMs,
  ).toBe(17123);
  expect(cli(["verify", dir, "--preset", "quick"], exe).exit).toBe(1);
  profile.template = "../outside";
  fs.writeFileSync(p, JSON.stringify(profile));
  const empty = path.join(base, "new-project");
  expect(cli(["init", empty, "--profile", "go-http-service"], exe).exit).toBe(
    2,
  );
  expect(fs.existsSync(empty)).toBe(false);
});
