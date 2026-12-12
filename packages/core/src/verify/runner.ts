import { execa } from "execa";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { read, safe } from "../generate/files.ts";
export function localPaths(root: string) {
  return z
    .strictObject({ toolPaths: z.record(z.string(), z.string()).default({}) })
    .parse(JSON.parse(read(root, ".acs/local.json") || "{}")).toolPaths;
}
export function executable(
  root: string,
  key: string,
  paths: Record<string, string>,
) {
  if (paths[key]) return paths[key];
  if (key === "node") return process.execPath;
  if (key === "maven")
    return safe(root, process.platform === "win32" ? "mvnw.cmd" : "mvnw");
  if (key === "venv-python")
    return safe(
      root,
      process.platform === "win32"
        ? ".venv/Scripts/python.exe"
        : ".venv/bin/python",
    );
  if (key === "unity") return "Unity";
  if (key === "cocos") return "CocosCreator";
  return key;
}
export async function processRun(
  exe: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
  signal?: AbortSignal,
) {
  const start = Date.now(),
    win = process.platform === "win32";
  const child = execa(exe, args, {
    cwd,
    stdin: "ignore",
    reject: false,
    windowsHide: true,
    detached: !win,
    maxBuffer: 8 * 1024 * 1024,
    stripFinalNewline: false,
    env: { NO_COLOR: "1" },
  });
  let timedOut = false;
  function stop() {
    if (!child.pid) return;
    if (win) {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        windowsHide: true,
        timeout: 5000,
        stdio: "ignore",
      });
    } else {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        /* already exited */
      }
    }
    child.kill("SIGKILL");
  }
  const timer = setTimeout(() => {
    timedOut = true;
    stop();
  }, timeoutMs);
  signal?.addEventListener("abort", stop, { once: true });
  if (signal?.aborted) stop();
  try {
    const r = await child;
    return {
      code: r.exitCode ?? null,
      stdout: String(r.stdout ?? ""),
      stderr: String(r.stderr ?? ""),
      error: r.failed ? String(r.shortMessage) : "",
      missing:
        r.code === "ENOENT" ||
        (/not recognized|command not found/i.test(String(r.stderr)) &&
          r.exitCode === 1),
      timedOut,
      cancelled: !!signal?.aborted,
      elapsedMs: Date.now() - start,
    };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
export async function inspectTools(
  root: string,
  tools: {
    name: string;
    args: string[];
    pattern: string;
    exe?: string;
    forChecks?: string[];
  }[],
  signal?: AbortSignal,
) {
  const paths = localPaths(root);
  const results = [];
  for (const t of tools) {
    const exe = executable(root, t.exe ?? t.name, paths);
    if (path.isAbsolute(exe) && !fs.existsSync(exe)) {
      results.push({
        name: t.name,
        forChecks: t.forChecks,
        ok: false,
        detail: "Missing executable: " + exe,
      });
      continue;
    }
    const r = await processRun(exe, t.args, root, 15000, signal);
    const output = (r.stdout + r.stderr).trim();
    results.push({
      name: t.name,
      forChecks: t.forChecks,
      ok: r.code === 0 && new RegExp(t.pattern, "im").test(output),
      detail: output.slice(0, 900) || r.error,
      expected: t.pattern,
    });
  }
  return results;
}
