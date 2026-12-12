import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { InputError } from "../config/model.ts";
export const hash = (s: string | Buffer) =>
  createHash("sha256")
    .update(typeof s === "string" ? s.replaceAll("\r\n", "\n") : s)
    .digest("hex");
export const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
export function safe(root: string, rel: string) {
  if (
    !rel ||
    rel.includes("\\") ||
    path.isAbsolute(rel) ||
    rel
      .split("/")
      .some(
        (part) =>
          !part ||
          part === ".." ||
          part === "." ||
          /[<>:"|?*\x00-\x1f]/.test(part) ||
          /[ .]$/.test(part) ||
          /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part) ||
          part.toLowerCase() === ".git",
      )
  )
    throw new InputError("Unsafe project path " + rel);
  const dest = path.resolve(root, rel);
  let cur = dest;
  while (true) {
    const info = fs.lstatSync(cur, { throwIfNoEntry: false });
    if (info?.isSymbolicLink())
      throw new InputError("Link in project path " + cur);
    const up = path.dirname(cur);
    if (up === cur) break;
    cur = up;
  }
  return dest;
}
export function read(root: string, rel: string) {
  const f = safe(root, rel);
  try {
    return fs.readFileSync(f, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}
export function put(root: string, rel: string, value: string) {
  const f = safe(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + "." + randomUUID() + ".tmp";
  try {
    fs.writeFileSync(tmp, value, { flag: "wx" });
    fs.renameSync(tmp, f);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}
export function walk(root: string, skip = new Set<string>()): string[] {
  const found: string[] = [];
  function visit(dir: string) {
    for (const e of fs.readdirSync(path.join(root, dir), {
      withFileTypes: true,
    })) {
      if (skip.has(e.name)) continue;
      const f = dir ? dir + "/" + e.name : e.name;
      if (e.isSymbolicLink()) throw new InputError("Link encountered " + f);
      if (e.isDirectory()) visit(f);
      else if (e.isFile()) found.push(f);
    }
  }
  visit("");
  return found.sort();
}
