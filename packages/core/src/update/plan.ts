import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { read, put, safe, json, hash } from "../generate/files.ts";
import { InputError, type Config } from "../config/model.ts";
import {
  render,
  templateFiles,
  configuration,
  sharedPaths,
  compatibility,
} from "../generate/project.ts";
import { existingGo } from "../generate/detect.ts";
const managed = ".acs/managed-files.json",
  journal = ".acs/transaction.json";
const manifest = z.strictObject({
  version: z.literal(1),
  files: z.record(
    z.string(),
    z.strictObject({
      hash: z.string().regex(/^[a-f0-9]{64}$/),
      shared: z.boolean(),
    }),
  ),
});
type Change = {
  path: string;
  before: string | null;
  after: string | null;
  status: string;
};
const digest = (s: string | null) => (s === null ? null : hash(Buffer.from(s)));
const sameText = (a: string | null, b: string | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.replaceAll("\r\n", "\n") === b.replaceAll("\r\n", "\n"));
function markers(p: string) {
  return p === ".gitignore"
    ? ["# ACS BEGIN", "# ACS END"]
    : ["<!-- ACS BEGIN -->", "<!-- ACS END -->"];
}
function section(p: string, raw: string | null) {
  const [a, b] = markers(p),
    s = raw || "",
    start = s.indexOf(a),
    end = s.indexOf(b);
  if (start === -1 && end === -1)
    return {
      value: null,
      replace: (v: string | null) =>
        v === null
          ? s
          : s +
            (s && !s.endsWith("\n") ? "\n" : "") +
            a +
            "\n" +
            v +
            "\n" +
            b +
            "\n",
    };
  if (
    start < 0 ||
    end < start ||
    s.lastIndexOf(a) !== start ||
    s.lastIndexOf(b) !== end
  )
    throw new InputError("Malformed ACS block in " + p);
  const middle = s.slice(start + a.length, end).replace(/^\r?\n|\r?\n$/g, "");
  return {
    value: middle,
    replace: (v: string | null) =>
      s.slice(0, start) +
      (v === null ? "" : a + "\n" + v + "\n" + b) +
      s.slice(end + b.length),
  };
}
export function plan(
  dir: string,
  c: Config,
  mode: "init" | "attach" | "update",
) {
  if (mode === "init" && fs.existsSync(dir) && fs.readdirSync(dir).length)
    throw new InputError("Directory is not empty. Use attach.");
  if (
    mode !== "init" &&
    !fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory()
  )
    throw new InputError("Project directory missing");
  const current = read(dir, ".acs/config.yaml");
  if (current && mode === "attach") {
    const prev = configuration(dir).value;
    if (prev.profile !== c.profile || json(prev.agents) !== json(c.agents))
      throw new InputError(
        "Already attached with different settings. Edit configuration and update.",
      );
    c = prev;
  }
  const oldRaw = read(dir, managed);
  if ((current !== null) !== (oldRaw !== null))
    throw new InputError("Incomplete ownership metadata");
  if (mode === "update" && !oldRaw)
    throw new InputError("Project is not attached");
  const attachedGo =
    (mode === "attach" && existingGo(dir, c)) ||
    (mode === "update" &&
      JSON.parse(read(dir, ".acs/lock.json") || "{}").attachment ===
        "existing-go-module");
  if (mode === "attach" && !attachedGo) {
    const issues = compatibility(dir, c);
    if (issues.length) throw new InputError(issues.join("; "));
  }
  const old = oldRaw ? manifest.parse(JSON.parse(oldRaw)).files : {},
    next: typeof old = {};
  const { files, raw, profile } = render(c, current ?? undefined, attachedGo),
    changes: Change[] = [],
    conflicts: string[] = [],
    preserved: string[] = [];
  function add(p: string, after: string | null) {
    const before = read(dir, p);
    if (!sameText(before, after))
      changes.push({
        path: p,
        before,
        after,
        status:
          before === null ? "create" : after === null ? "remove" : "change",
      });
  }
  for (const p of new Set([...Object.keys(old), ...Object.keys(files)])) {
    const target = files[p] ?? null,
      prev = old[p],
      shared = sharedPaths.includes(p),
      before = read(dir, p);
    const baseFile = prev ? ".acs/baselines/" + prev.hash : null,
      base = baseFile ? read(dir, baseFile) : null;
    if (prev && (base === null || hash(base) !== prev.hash))
      throw new InputError("Invalid baseline " + p);
    const block = shared ? section(p, before) : null,
      local = block ? block.value : before;
    if (target !== null) {
      const h = hash(target);
      next[p] = { hash: h, shared };
      const bp = ".acs/baselines/" + h;
      const existing = read(dir, bp);
      if (existing !== null && !sameText(existing, target))
        throw new InputError("Invalid baseline " + bp);
      if (!changes.some((x) => x.path === bp)) add(bp, target);
    }
    if (sameText(local, target)) continue;
    if (prev && sameText(target, base)) {
      if (
        [".acs/lock.json", ".acs/index.json", ".acs/checks.json"].includes(p)
      ) {
        conflicts.push(p);
        continue;
      }
      preserved.push(p);
      continue;
    }
    if (!sameText(local, base) || (!prev && before !== null && !shared)) {
      conflicts.push(p);
      continue;
    }
    add(p, block ? block.replace(target) : target);
  }
  if (mode === "init")
    for (const [p, body] of Object.entries(templateFiles(profile.template))) {
      if (p in files || p.startsWith(".acs/"))
        throw new InputError("Template collision " + p);
      add(p, body);
    }
  if (!current) add(".acs/config.yaml", raw);
  add(managed, json({ version: 1, files: next }));
  return { changes, conflicts, preserved };
}
type Plan = ReturnType<typeof plan>;
const txSchema = z.strictObject({
  id: z.string().uuid(),
  changes: z.array(
    z.strictObject({
      path: z.string(),
      before: z.string().nullable(),
      after: z.string().nullable(),
      status: z.string(),
    }),
  ),
});
function undo(dir: string) {
  const text = read(dir, journal);
  if (!text) return;
  const tx = txSchema.parse(JSON.parse(text));
  for (const x of tx.changes.toReversed()) {
    const now = read(dir, x.path);
    if (now === x.before) continue;
    if (now !== x.after)
      throw new InputError("Recovery needs manual merge: " + x.path);
    if (x.before === null) fs.unlinkSync(safe(dir, x.path));
    else put(dir, x.path, x.before);
  }
  fs.unlinkSync(safe(dir, journal));
}
export function recover(dir: string) {
  if (!read(dir, journal)) return { recovered: false };
  return withLock(dir, () => {
    undo(dir);
    return { recovered: true };
  });
}
export function apply(dir: string, make: () => Plan, mode: string) {
  const present = fs.existsSync(dir);
  if (mode === "init" && present && fs.readdirSync(dir).length)
    throw new InputError("Directory is not empty. Use attach.");
  const first = read(dir, journal) ? null : make();
  if (first?.conflicts.length)
    throw new InputError("Conflicts: " + first.conflicts.join(", "));
  if (first && !first.changes.length) return first;
  return withLock(dir, () => {
    undo(dir);
    const p = mode === "init" && first ? first : make();
    return applyLocked(dir, p);
  });
}
function withLock<T>(dir: string, fn: () => T): T {
  const lock = safe(dir, ".acs/write.lock");
  fs.mkdirSync(path.dirname(lock), { recursive: true });
  try {
    fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    const reclaim = safe(dir, ".acs/recover.lock");
    try {
      fs.writeFileSync(reclaim, String(process.pid), { flag: "wx" });
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "EEXIST")
        throw new InputError("Transaction recovery already in progress");
      throw err;
    }
    try {
      const pid = Number(fs.readFileSync(lock, "utf8"));
      if (!Number.isSafeInteger(pid) || pid <= 0)
        throw new InputError("Invalid transaction lock");
      try {
        process.kill(pid, 0);
        throw new InputError("Concurrent project writer " + pid);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ESRCH") throw err;
      }
      fs.unlinkSync(lock);
      fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
    } finally {
      fs.unlinkSync(reclaim);
    }
  }
  try {
    return fn();
  } finally {
    fs.unlinkSync(lock);
  }
}
function applyLocked(dir: string, p: Plan) {
  if (p.conflicts.length)
    throw new InputError("Conflicts: " + p.conflicts.join(", "));
  const id = randomUUID();
  for (const v of p.changes)
    if (read(dir, v.path) !== v.before)
      throw new InputError("Changed since preview: " + v.path);
  if (!p.changes.length) return p;
  put(dir, journal, json({ id, changes: p.changes }));
  try {
    for (const v of p.changes) {
      if (digest(read(dir, v.path)) !== digest(v.before))
        throw new InputError("Concurrent change: " + v.path);
      if (v.before !== null)
        put(dir, ".acs/backups/" + id + "/" + v.path, v.before);
      if (v.after === null) fs.unlinkSync(safe(dir, v.path));
      else put(dir, v.path, v.after);
    }
    fs.unlinkSync(safe(dir, journal));
  } catch (e) {
    undo(dir);
    throw e;
  }
  return p;
}
