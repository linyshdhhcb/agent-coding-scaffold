import { describe, it, expect, afterAll } from "vitest";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hash, json, safe } from "../../packages/core/src/generate/files.ts";
import { ordered } from "../../packages/core/src/catalog/catalog.ts";
import { overall } from "../../packages/core/src/verify/verify.ts";
import { processRun } from "../../packages/core/src/verify/runner.ts";
import { testsPassed } from "../../packages/core/src/verify/xml.ts";
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "acs-integration-"));
afterAll(() => fs.rmSync(temp, { recursive: true, force: true }));
const cli = path.resolve("dist/acs.mjs");
function run(...args: string[]) {
  const res = spawnSync(process.execPath, [cli, ...args, "--json"], {
    encoding: "utf8",
    timeout: 30000,
  });
  if (res.error) throw res.error;
  return { code: res.status, data: JSON.parse(res.stdout) };
}
const dir = (name: string) => path.join(temp, name);
const read = (d: string, p: string) => fs.readFileSync(path.join(d, p), "utf8");
const write = (d: string, p: string, s: string) =>
  fs.writeFileSync(path.join(d, p), s);
function create(name: string, profile = "java-maven-cli") {
  const p = dir(name);
  expect(
    run("init", p, "--profile", profile, "--agents", "codex,claude,generic")
      .code,
  ).toBe(0);
  return p;
}
describe("installed command behavior", () => {
  it("enumerates and initializes nine complete content profiles", () => {
    const rows = run("profiles", "list").data;
    expect(rows).toHaveLength(9);
    for (const p of rows) {
      const d = create(p.id, p.id);
      expect(run("update", d, "--dry-run").data.changes).toEqual([]);
      const info = run(
        "rules",
        "explain",
        "common.delivery",
        "--project",
        d,
      ).data;
      expect(info.source.commit).toHaveLength(40);
      expect(read(d, "AGENTS.md")).toContain(".acs/index.json");
      expect(read(d, "CLAUDE.md")).toContain("@.acs/workflows/standard.md");
    }
  });
  it("attaches a pre-existing Go service preserving instructions, CI and source", () => {
    const d = dir("团 队 & api");
    fs.cpSync("tests/fixtures/existing-go", d, { recursive: true });
    const original = read(d, "router.go"),
      ci = read(d, ".github/workflows/team.yml");
    const args = ["attach", d, "--profile", "go-http-service"];
    const preview = run(...args);
    expect(preview.code).toBe(0);
    expect(preview.data.detected.ci).toContain(".github/workflows/team.yml");
    expect(fs.existsSync(path.join(d, ".acs"))).toBe(false);
    expect(run(...args, "--dry-run", "--apply").code).toBe(2);
    expect(run(...args, "--apply").code).toBe(0);
    expect(read(d, "AGENTS.md")).toMatch(/^Keep the public API stable\./);
    expect(read(d, "router.go")).toBe(original);
    expect(read(d, ".github/workflows/team.yml")).toBe(ci);
    expect(run(...args, "--apply").data.changes).toHaveLength(0);
    expect(run("update", d).data.changes).toHaveLength(0);
    expect(
      run(
        "context",
        d,
        "--task",
        "review",
        "--paths",
        "router.go",
      ).data.rules.map((r: { id: string }) => r.id),
    ).toContain("go-http-service.boundaries");
  });
  it("rejects incompatible Gradle projects and template traversal", () => {
    const d = dir("gradle");
    fs.mkdirSync(d);
    write(d, "build.gradle", "plugins {}");
    expect(
      run("attach", d, "--profile", "java-maven-cli", "--apply").code,
    ).toBe(2);
    expect(fs.readdirSync(d)).toEqual(["build.gradle"]);
    for (const s of [
      "../outside",
      "C:/Users",
      "folder/../../x",
      ".git/config",
      "nul.txt",
      "a\\b",
    ])
      expect(() => safe(d, s)).toThrow();
  });
  it("preserves edits, exposes both-sided conflicts and protects the locked plan", () => {
    const d = create("update");
    const p = ".acs/rules/common.delivery.md";
    write(d, p, "team revision");
    expect(run("update", d, "--apply").data.preserved).toContain(p);
    const cfg = read(d, ".acs/config.yaml").replace(
      "overrides: []",
      "overrides:\n  - target: common.delivery\n    body: revised\n    reason: migration\n    source: team",
    );
    write(d, ".acs/config.yaml", cfg);
    expect(run("verify", d).code).toBe(2);
    expect(run("update", d, "--dry-run").data.conflicts).toContain(p);
    expect(run("update", d, "--apply").code).toBe(2);
    expect(read(d, p)).toBe("team revision");
  });
  it("rejects duplicate YAML keys and unknown fields", () => {
    const d = create("schema"),
      raw = read(d, ".acs/config.yaml");
    for (const token of ["workflow: small", "unknownField: 1"]) {
      write(d, ".acs/config.yaml", raw + "\n" + token + "\n");
      expect(run("update", d).code).toBe(2);
    }
  });
  it("rolls back a specifically identified interrupted change and leaves other edits alone", () => {
    const d = create("recovery");
    write(d, "tracked.txt", "after");
    write(d, "mine.txt", "untouched");
    write(
      d,
      ".acs/transaction.json",
      json({
        id: "a01e9ab1-b875-4d6a-a665-93980740836c",
        changes: [
          {
            path: "tracked.txt",
            before: "before",
            after: "after",
            status: "change",
          },
        ],
      }),
    );
    expect(run("recover", d, "--apply").code).toBe(0);
    expect(read(d, "tracked.txt")).toBe("before");
    expect(read(d, "mine.txt")).toBe("untouched");
  });
  it("uses raw compiler exit codes and fresh evidence, including Creator 3.8 semantics", () => {
    const d = create("evidence"),
      p = ".acs/checks.json";
    const snap = JSON.parse(read(d, p));
    snap.tools = [];
    const base = snap.checks[0];
    for (const [code, fresh, want] of [
      [36, true, 0],
      [36, false, 1],
      [32, true, 1],
      [34, true, 1],
    ] as const) {
      snap.checks = [
        {
          ...base,
          id: "compiler",
          dependsOn: [],
          command: {
            exe: "node",
            cwd: ".",
            args: [
              "-e",
              fresh
                ? "require('fs').writeFileSync(process.argv[1],'fresh');process.exit(" +
                  code +
                  ")"
                : "process.exit(" + code + ")",
              "{run}/index.html",
            ],
          },
          successExitCodes: [36],
          evidence: [{ kind: "file", path: "{run}/index.html" }],
        },
      ];
      const raw = json(snap);
      write(d, p, raw);
      const lock = JSON.parse(read(d, ".acs/lock.json"));
      lock.checksHash = hash(raw);
      write(d, ".acs/lock.json", json(lock));
      const res = run("verify", d);
      expect(res.code).toBe(want);
      expect(res.data.results[0].rawExitCode).toBe(code);
    }
  });
});
describe("verification contracts", () => {
  it("requires real passing JUnit/NUnit cases", () => {
    expect(testsPassed('<testsuite><testcase name="x"/></testsuite>')).toBe(
      true,
    );
    expect(
      testsPassed("<testsuite><testcase><skipped/></testcase></testsuite>"),
    ).toBe(false);
    expect(testsPassed("<testsuite/>")).toBe(false);
    expect(
      testsPassed('<test-run><test-case result="Passed"/></test-run>'),
    ).toBe(true);
    expect(() => testsPassed("<testsuite")).toThrow();
  });
  it("prioritizes errors and ignores optional failures for the exit code", () => {
    expect(overall([])).toBe(2);
    expect(
      overall([
        { required: true, status: "PASS" },
        { required: false, status: "FAIL" },
      ]),
    ).toBe(0);
    expect(overall([{ required: true, status: "BLOCKED" }])).toBe(3);
    expect(
      overall([
        { required: true, status: "ERROR" },
        { required: true, status: "FAIL" },
      ]),
    ).toBe(4);
  });
  it("rejects missing dependencies and cycles", () => {
    const m = new Map([
      ["a", ["b"]],
      ["b", ["a"]],
    ]);
    expect(() => ordered(m, ["a"], (x) => x)).toThrow(/cycle/);
    expect(() => ordered(m, ["c"], (x) => x)).toThrow(/Unknown/);
  });
  it("bounds and cancels actual child processes", async () => {
    const args = ["-e", "setInterval(()=>{},5000)"];
    expect((await processRun(process.execPath, args, temp, 200)).timedOut).toBe(
      true,
    );
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 200);
    expect(
      (await processRun(process.execPath, args, temp, 8000, controller.signal))
        .cancelled,
    ).toBe(true);
  });
});
