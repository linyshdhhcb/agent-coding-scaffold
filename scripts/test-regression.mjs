// Operates exclusively on disposable generated copies under .acs-dev/accept.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execa } from "execa";
const id = process.argv[2];
const cases = {
  "java-maven-cli": [
    [
      "src/main/java/demo/domain/Forbidden.java",
      null,
      null,
      "architecture",
      "ci",
    ],
    [
      "src/main/java/demo/domain/Tasks.java",
      "entries.size() + 1",
      "entries.size()",
      "behavior",
      "quick",
    ],
  ],
  "java-spring-boot-service": [
    [
      "src/main/java/demo/web/Endpoints.java",
      'Map.of("status","up")',
      'Map.of("status","down")',
      "behavior",
      "quick",
    ],
  ],
  "go-http-service": [
    [
      "internal/tasks/http.go",
      "titles = append(titles, strings.TrimSpace(body.Title))",
      "titles=append(titles, strings.TrimSpace(body.Title))",
      "format",
      "quick",
    ],
    [
      "internal/tasks/http.go",
      "append(titles, strings.TrimSpace(body.Title))",
      'append(titles, "incorrect")',
      "behavior",
      "quick",
    ],
  ],
  "ts-node-service": [
    [
      "src/app.ts",
      "async () => [...titles]",
      "async () => []",
      "behavior",
      "quick",
    ],
  ],
  "js-node-service": [
    [
      "src/app.js",
      "async () => [...titles]",
      "async () => []",
      "behavior",
      "quick",
    ],
  ],
  "godot-2d": [["counter.gd", "count += 1", "count += 2", "behavior", "quick"]],
  "unity-2d": [
    [
      "Assets/Runtime/Counter.cs",
      "Count++;",
      "Count += 2;",
      "behavior",
      "quick",
    ],
  ],
  "cocos-2d": [
    [
      "assets/Counter.ts",
      "this.count++;",
      "this.count += 2;",
      "behavior",
      "ci",
    ],
  ],
  "python-fastapi-service": [
    [
      "src/task_service/api.py",
      "return titles.copy()",
      "return []",
      "behavior",
      "quick",
    ],
  ],
};
assert.ok(Object.hasOwn(cases, id), "Expected a known Profile");
const root = process.cwd(),
  sample = path.join(root, ".acs-dev", "accept", id);
assert.equal(
  JSON.parse(fs.readFileSync(path.join(sample, ".acs/lock.json"), "utf8"))
    .profile,
  id,
);
const results = [];
for (const [file, original, broken, check, preset] of cases[id]) {
  const f = path.join(sample, file),
    before = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
  if (original === null) assert.equal(before, null);
  else assert.ok(before.includes(original), file);
  try {
    fs.writeFileSync(
      f,
      original === null
        ? fs.readFileSync("tests/fixtures/violations/Forbidden.java")
        : before.replace(original, broken),
    );
    const r = await execa(
      process.execPath,
      [
        path.join(root, "dist/acs.mjs"),
        "verify",
        sample,
        "--preset",
        preset,
        "--json",
      ],
      { reject: false, timeout: 360000 },
    );
    const report = JSON.parse(r.stdout),
      result = report.results.find((x) => x.id === check);
    assert.equal(r.exitCode, 1, JSON.stringify(report.results));
    assert.equal(result.status, "FAIL", JSON.stringify(result));
    results.push({
      id,
      check,
      exitCode: r.exitCode,
      rawExitCode: result.rawExitCode,
      status: result.status,
      report: report.report,
      runId: report.id,
    });
  } finally {
    if (before === null) fs.unlinkSync(f);
    else fs.writeFileSync(f, before);
  }
}
fs.writeFileSync(
  path.join(root, ".acs-dev", "negative-" + id + ".json"),
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
