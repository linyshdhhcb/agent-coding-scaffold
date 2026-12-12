import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const repos = JSON.parse(
  readFileSync(new URL("./upstreams.json", import.meta.url), "utf8"),
);
const dev = path.join(root, ".acs-dev");
mkdirSync(dev, { recursive: true });
mkdirSync(path.join(root, ".reference-repos"), { recursive: true });
const records = [];
for (const [id, url] of Object.entries(repos)) {
  const dir = path.join(root, ".reference-repos", id);
  const git = (args, cwd = root) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      timeout: 120000,
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  const start = Date.now();
  try {
    if (!existsSync(dir)) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const options =
            process.platform === "win32" ? ["-c", "core.longpaths=true"] : [];
          git(["clone", ...options, "--depth", "1", url, dir]);
          break;
        } catch (e) {
          if (attempt === 3 || existsSync(dir)) throw e;
        }
      }
    }
    if (
      path.resolve(git(["rev-parse", "--show-toplevel"], dir)) !==
        path.resolve(dir) ||
      git(["remote", "get-url", "origin"], dir) !== url
    )
      throw Error("Repository root/origin mismatch");
    const commit = git(["rev-parse", "HEAD"], dir);
    if (git(["status", "--porcelain"], dir))
      throw Error("Reference checkout is incomplete or has local edits: " + id);
    records.push({
      id,
      dir,
      commit,
      ref: git(["rev-parse", "--abbrev-ref", "HEAD"], dir),
      isShallow: git(["rev-parse", "--is-shallow-repository"], dir) === "true",
      dirty: false,
      elapsedMs: Date.now() - start,
    });
  } catch (e) {
    records.push({
      id,
      dir,
      error: String(e.stderr || e.message).slice(-1600),
      elapsedMs: Date.now() - start,
    });
    process.exitCode = 1;
  }
}
writeFileSync(
  path.join(dev, "upstreams.local.json"),
  JSON.stringify(records, null, 2),
);
for (const r of records) console.log(r.id, r.commit || r.error);
