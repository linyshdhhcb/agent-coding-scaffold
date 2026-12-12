import fs from "node:fs";

import os from "node:os";
import { testsPassed } from "./xml.ts";
import { reportSchema } from "../config/report.ts";
import { randomUUID, createHash } from "node:crypto";
import { snapshot, InputError, type Check } from "../config/model.ts";
import { sortChecks } from "../catalog/catalog.ts";
import { hash, json, read, put, safe, walk } from "../generate/files.ts";
import { VERSION, configuration } from "../generate/project.ts";
import { localPaths, executable, processRun, inspectTools } from "./runner.ts";
export function locked(root: string) {
  const { raw, value } = configuration(root),
    text = read(root, ".acs/checks.json"),
    lock = JSON.parse(read(root, ".acs/lock.json") || "{}");
  if (
    !text ||
    lock.runnerContractVersion !== 1 ||
    lock.configHash !== hash(raw) ||
    lock.checksHash !== hash(text)
  )
    throw new InputError(
      "Configuration or check snapshot changed. Review acs update --dry-run and apply.",
    );
  const snap = snapshot.parse(JSON.parse(text));
  return { c: value, snap, lock, raw };
}
type Status =
  "PASS" | "FAIL" | "BLOCKED" | "ERROR" | "NOT_APPLICABLE" | "NOT_RUN";
export type Result = {
  id: string;
  required: boolean;
  status: Status;
  reason: string;
  rawExitCode: number | null;
  elapsedMs: number;
  command: string[];
  cwd: string;
  evidence: { path: string; sha256: string }[];
};
export function overall(results: Pick<Result, "required" | "status">[]) {
  const active = results
    .filter((x) => x.required && x.status !== "NOT_APPLICABLE")
    .map((x) => x.status);
  if (!active.length) return 2;
  if (active.includes("ERROR")) return 4;
  if (active.includes("FAIL")) return 1;
  if (active.some((s) => s !== "PASS")) return 3;
  return 0;
}
function workspace(root: string) {
  const sum = createHash("sha256");
  for (const p of walk(
    root,
    new Set([
      ".git",
      ".acs",
      "target",
      "dist",
      "build",
      "node_modules",
      ".venv",
      "Library",
      "Temp",
      "Logs",
      "obj",
      "temp",
      "library",
      ".godot",
      "__pycache__",
      ".pytest_cache",
      ".mypy_cache",
      ".ruff_cache",
      ".reference-repos",
      ".acs-dev",
    ]),
  )) {
    sum.update(p + "\0" + hash(fs.readFileSync(safe(root, p))) + "\n");
  }
  return sum.digest("hex");
}
export async function verify(
  root: string,
  preset: string,
  signal: AbortSignal,
) {
  const { c, snap, lock, raw } = locked(root);
  if (!["ci", "quick"].includes(preset))
    throw new InputError("Unknown preset " + preset);
  const id = randomUUID(),
    run = ".acs/reports/" + id,
    dir = safe(root, run);
  fs.mkdirSync(dir, { recursive: true });
  const start = new Date().toISOString(),
    fingerprint = workspace(root),
    paths = localPaths(root),
    results: Result[] = [];
  const tools = await inspectTools(root, snap.tools, signal),
    git = await processRun("git", ["rev-parse", "HEAD"], root, 4000);
  const checks = sortChecks(snap.checks);
  const selected = new Set<string>();
  function include(k: Check) {
    if (selected.has(k.id)) return;
    selected.add(k.id);
    k.dependsOn.forEach((d) => include(checks.find((x) => x.id === d)!));
  }
  checks.filter((k) => preset === "ci" || k.quick).forEach(include);
  for (const k of checks) {
    const cmd = k.command,
      expand = (s: string) =>
        s
          .replaceAll("{run}", run)
          .replaceAll("{exe}", process.platform === "win32" ? ".exe" : "")
          .replaceAll("{root}", root);
    const args = cmd.args.map(expand);
    const row: Result = {
      id: k.id,
      required: k.required,
      status: "NOT_RUN",
      reason: "outside preset",
      rawExitCode: null,
      elapsedMs: 0,
      command: [cmd.exe, ...args],
      cwd: ".",
      evidence: [],
    };
    row.reason = selected.has(k.id) ? "awaiting result" : "outside preset";
    results.push(row);
    put(
      root,
      run + "/progress.json",
      json({
        id,
        phase: "incomplete",
        exitCode: 3,
        updated: new Date().toISOString(),
        results,
        pending: checks.slice(results.length).map((c) => c.id),
      }),
    );
    if (!selected.has(k.id)) continue;
    if (signal.aborted) {
      row.reason = "cancelled";
      continue;
    }
    if (k.appliesWhen !== "always" && k.appliesWhen !== process.platform) {
      row.status = "NOT_APPLICABLE";
      row.reason = k.appliesWhen + " only";
      continue;
    }
    if (
      k.dependsOn.some(
        (d) => results.find((x) => x.id === d)?.status !== "PASS",
      )
    ) {
      row.reason = "dependency did not pass";
      continue;
    }
    const tool = tools.find(
      (x) => !x.ok && (x.name === cmd.exe || x.forChecks?.includes(k.id)),
    );
    if (tool) {
      row.status = "BLOCKED";
      row.reason = tool.detail;
      continue;
    }
    try {
      const exe = cmd.exe.startsWith("{run}/")
        ? safe(root, expand(cmd.exe))
        : executable(root, cmd.exe, paths);
      const proc = await processRun(exe, args, root, k.timeoutMs, signal);
      row.elapsedMs = proc.elapsedMs;
      row.rawExitCode = proc.code;
      put(
        root,
        run + "/" + k.id + ".log",
        (proc.stdout + "\n" + proc.stderr).slice(-1024 * 1024),
      );
      if (proc.cancelled) {
        row.reason = "cancelled";
        continue;
      }
      if (proc.timedOut || proc.code === null) {
        row.status = proc.missing ? "BLOCKED" : "ERROR";
        row.reason = proc.timedOut ? "timeout" : proc.error;
        continue;
      }
      if (!k.successExitCodes.includes(proc.code)) {
        const output = proc.stdout + "\n" + proc.stderr;
        const missingDependency =
          /No module named |Cannot access .* in offline mode|Could not resolve dependencies|No matching distribution found|Executable doesn't exist at/.test(
            output,
          );
        row.status = proc.missing || missingDependency ? "BLOCKED" : "FAIL";
        row.reason = (
          proc.stdout.trim() ||
          proc.stderr.trim() ||
          proc.error
        ).slice(-1200);
        continue;
      }
      row.status = "PASS";
      row.reason = "exit status and evidence accepted";
      for (const e of k.evidence) {
        let ok = true;
        if (e.kind === "emptyStdout") ok = proc.stdout.trim() === "";
        if (e.kind === "output")
          ok = new RegExp(e.pattern, "m").test(proc.stdout);
        if (e.kind === "goTests")
          ok = proc.stdout
            .trim()
            .split(/\r?\n/)
            .some((l) => {
              const x = JSON.parse(l);
              return x.Action === "pass" && Boolean(x.Test);
            });
        if (e.kind === "nodeTests")
          ok =
            /\bpass\s+[1-9]\d*\s*$/m.test(proc.stdout) &&
            /\bfail\s+0\s*$/m.test(proc.stdout);
        if (e.kind === "file" || e.kind === "junit") {
          const rel = expand(e.path);
          if (!rel.startsWith(run + "/"))
            throw Error("Evidence must be in fresh run directory");
          const f = safe(root, rel);
          ok =
            fs.statSync(f, { throwIfNoEntry: false })?.isFile() === true &&
            fs.statSync(f).size > 0;
          if (ok) {
            const bytes = fs.readFileSync(f);
            row.evidence.push({ path: rel, sha256: hash(bytes) });
            if (e.kind === "junit") ok = testsPassed(bytes.toString("utf8"));
          }
        }
        if (!ok) {
          row.status = "FAIL";
          row.reason = "Missing or unexpected evidence: " + JSON.stringify(e);
          break;
        }
      }
    } catch (e) {
      row.status = "ERROR";
      row.reason = String(e);
    }
  }
  const exitCode = signal.aborted
    ? 130
    : overall(results.filter((r) => selected.has(r.id)));
  const report = {
    id,
    start,
    end: new Date().toISOString(),
    version: VERSION,
    os: os.platform() + " " + os.release(),
    profile: c.profile,
    configHash: hash(raw),
    lockHash: hash(json(lock)),
    gitHead: git.code === 0 ? git.stdout.trim() : null,
    workspaceHash: fingerprint,
    tools,
    preset,
    coverage: preset === "quick" ? "partial" : "full",
    results,
    exitCode,
    report: run + "/report.json",
  };
  reportSchema.parse(report);
  put(root, report.report, json(report));
  put(
    root,
    run + "/report.md",
    "# Verification " +
      id +
      "\n\n" +
      results
        .map(
          (r) =>
            "- " +
            r.id +
            " — " +
            r.status +
            " (" +
            r.reason.replaceAll("\n", " ") +
            ")",
        )
        .join("\n") +
      "\n",
  );
  fs.rmSync(safe(root, run + "/progress.json"), { force: true });
  return report;
}
