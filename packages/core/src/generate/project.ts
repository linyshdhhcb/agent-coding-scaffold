import fs from "node:fs";
import path from "node:path";
import { parse, stringify } from "yaml";
import { config, InputError, type Config } from "../config/model.ts";
import { root, resolve, profiles } from "../catalog/catalog.ts";
import { entry, capabilities } from "../../../adapters/src/index.ts";
import { read, walk, hash, json, safe } from "./files.ts";
import { existingGoChecks } from "./detect.ts";
export const VERSION = "0.1.0";
export function configuration(dir: string) {
  const raw = read(dir, ".acs/config.yaml");
  if (raw === null) throw new InputError("Missing .acs/config.yaml");
  return { raw, value: config.parse(parse(raw)) };
}
export function initial(dir: string, id: string, agents: string) {
  const profile = profiles().get(id);
  if (!profile) throw new InputError("Unknown profile " + id);
  return config.parse({
    schemaVersion: 1,
    project: { name: path.basename(dir), kind: profile.kind },
    profile: id,
    agents: agents.split(","),
    workflow: "standard",
    toolchains: id.startsWith("java-") ? { java: { major: 25 } } : {},
    verify: { defaultPreset: "ci" },
    overrides: [],
  });
}
const flows = {
  small:
    "Read scoped rules. Reproduce the issue, implement the focused change, run relevant checks, review the diff and commit.",
  standard:
    "Define the observable behavior and its test. Record a short design in .acs/tasks/, implement, run the tests and affected checks, review evidence and commit.",
  architecture:
    "Document consumers, boundaries, alternatives and migration in an ADR. Implement in reversible steps, run dependency and regression checks, review compatibility and commit.",
};
export const sharedPaths = [
  ".gitignore",
  ...Object.values(capabilities).map((x) => x.entry),
];
export function render(c: Config, raw = stringify(c), attachedGo = false) {
  const v = resolve(c),
    files: Record<string, string> = {};
  const snap = json({
    runnerContractVersion: 1,
    tools: v.profile.tools,
    checks: attachedGo ? existingGoChecks(v.checks) : v.checks,
  });
  files[".acs/checks.json"] = snap;
  const index = v.rules.map((r) => ({
    ...r,
    path: ".acs/rules/" + r.id + ".md",
    lineage: v.lineage[r.id],
    override: c.overrides.find((o) => o.target === r.id),
  }));
  files[".acs/index.json"] = json(index);
  for (const name of ["LICENSE", "NOTICE"]) {
    const contents = read(root, name);
    if (!contents)
      throw new InputError("Missing ACS distribution file " + name);
    files[".acs/licenses/ACS-" + name] = contents;
  }
  const notices = new Set(["ECC-LICENSE"]);
  if (c.profile.startsWith("java-"))
    for (const n of [
      "archunit-LICENSE",
      "archunit-NOTICE",
      "maven-wrapper-LICENSE",
      "maven-wrapper-NOTICE",
    ])
      notices.add(n);
  for (const r of index) {
    const n =
      (r.source.repository === "ecc" ? "ECC" : r.source.repository) +
      "-LICENSE";
    if (fs.existsSync(safe(root, "licenses/upstream/" + n))) notices.add(n);
  }
  if (notices.has("bmad-method-LICENSE"))
    notices.add("bmad-method-TRADEMARK.md");
  for (const n of notices)
    files[".acs/licenses/" + n] = read(root, "licenses/upstream/" + n)!;
  for (const r of index)
    files[r.path] =
      "# " +
      r.title +
      "\n\n" +
      r.body +
      "\n\nVerification: " +
      r.verificationKind +
      " " +
      r.checkRefs.join(", ") +
      "\n";
  for (const [depth, body] of Object.entries(flows))
    files[".acs/workflows/" + depth + ".md"] =
      "# " +
      depth +
      "\n\n" +
      body +
      "\n\nResume from the project configuration, latest task record and Git HEAD. Record failures and blockers separately.\n";
  files[".acs/tasks/TEMPLATE.md"] =
    "# Change\n\n## Expected behavior\n\n## Affected paths and rules\n\n## Implementation\n\n## Commands and results\n\n## Review and commit\n";
  for (const a of c.agents) files[capabilities[a].entry] = entry(a, c.workflow);
  files[".gitignore"] = [
    ".acs/local.json",
    ".acs/reports/",
    ".acs/backups/",
    ".acs/context/",
    ".acs/transaction.json",
    ".acs/write.lock",
    ".acs/recover.lock",
    "node_modules/",
    "target/",
    "dist/",
    ".venv/",
    "__pycache__/",
    ".godot/",
    "Library/",
    "Temp/",
  ].join("\n");
  files[".github/workflows/acs.yml"] = read(root, "templates/shared/ci.yml")!;
  files[".acs/lock.json"] = json({
    schemaVersion: 1,
    attachment: attachedGo ? "existing-go-module" : "template-compatible",
    generatorVersion: VERSION,
    runnerContractVersion: 1,
    profile: c.profile,
    configHash: hash(raw),
    checksHash: hash(snap),
    indexHash: hash(files[".acs/index.json"]),
    rules: index.map((r) => ({
      id: r.id,
      version: r.version,
      source: r.source,
      hash: hash(files[r.path]),
    })),
  });
  return { files, raw, profile: v.profile };
}
export function templateFiles(id: string) {
  const base = safe(root, "templates/" + id);
  return Object.fromEntries(
    walk(base).map((p) => [p, fs.readFileSync(safe(base, p), "utf8")]),
  );
}
export function compatibility(dir: string, c: Config) {
  const p = resolve(c).profile,
    issues: string[] = [];
  for (const mark of p.markers)
    if (read(dir, mark) === null)
      issues.push("Missing compatible project marker " + mark);
  const pom = read(dir, "pom.xml") || "",
    pkg = JSON.parse(read(dir, "package.json") || "{}");
  if (c.profile.startsWith("java-")) {
    if (["build.gradle", "build.gradle.kts"].some((f) => read(dir, f) !== null))
      issues.push("Gradle build detected");
    if (!/<(?:java.version|maven.compiler.release)>25</.test(pom))
      issues.push("Java 25 release required");
    if (pom.includes("spring-boot") !== c.profile.includes("spring-boot"))
      issues.push("Spring framework mismatch");
  }
  if (c.profile.endsWith("node-service") && !pkg.dependencies?.fastify)
    issues.push("Fastify dependency required");
  if (
    c.profile === "python-fastapi-service" &&
    !/fastapi/i.test(read(dir, "pyproject.toml") || "")
  )
    issues.push("FastAPI dependency required");
  if (c.profile.endsWith("node-service")) {
    if (pkg.type !== "module") issues.push("ESM package required");
    if (c.profile === "js-node-service" && read(dir, "tsconfig.json") !== null)
      issues.push("TypeScript build detected");
  }
  if (c.profile === "cocos-2d" && pkg.creator?.version !== "3.8.5")
    issues.push("Expected Creator 3.8.5");
  if (
    c.profile === "unity-2d" &&
    !/6000\.0\.42f1\b/.test(
      read(dir, "ProjectSettings/ProjectVersion.txt") || "",
    )
  )
    issues.push("Expected Unity 6000.0.42f1");
  return issues;
}
