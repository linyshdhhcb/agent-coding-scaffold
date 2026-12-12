import fs from "node:fs";
import path from "node:path";
import { Command, CommanderError } from "commander";
import { ZodError } from "zod";
import { YAMLParseError } from "yaml";
import { profiles } from "../../core/src/catalog/catalog.ts";
import { InputError, task, rule } from "../../core/src/config/model.ts";
import {
  initial,
  configuration,
  VERSION,
} from "../../core/src/generate/project.ts";
import { plan, apply, recover } from "../../core/src/update/plan.ts";
import { read, json, safe } from "../../core/src/generate/files.ts";
import { locked, verify } from "../../core/src/verify/verify.ts";
import {
  processRun,
  inspectTools,
  localPaths,
  executable,
} from "../../core/src/verify/runner.ts";
import { inventory } from "../../core/src/generate/detect.ts";
import { hash } from "../../core/src/generate/files.ts";
import { capabilities } from "../../adapters/src/index.ts";
const cli = new Command("acs")
  .version(VERSION)
  .description("Generate, attach and verify agent-ready projects")
  .option("--json", "machine-readable response")
  .option("--non-interactive", "never prompt")
  .exitOverride();
cli.configureOutput({ writeErr: () => {} });
const abort = new AbortController();
process.on("SIGINT", () => abort.abort());
process.on("SIGTERM", () => abort.abort());
function show(value: unknown) {
  console.log(
    typeof value === "string" && !cli.opts().json
      ? value
      : json(value).trimEnd(),
  );
}
const listing = cli.command("profiles");
listing.command("list").action(() =>
  show(
    [...profiles().values()].map(
      ({ id, tools, kind, support, validation }) => ({
        id,
        kind,
        tools,
        support,
        validation,
      }),
    ),
  ),
);
function index(dir: string) {
  const { lock } = locked(dir);
  const raw = read(dir, ".acs/index.json");
  if (!raw || hash(raw) !== lock.indexHash)
    throw new InputError("Missing rule index");
  return (JSON.parse(raw) as unknown[])
    .map((r) =>
      rule
        .extend({
          path: rule.shape.body,
          lineage: rule.shape.checkRefs,
          override: configurationOverride,
        })
        .parse(r),
    )
    .map((r) => {
      const body = read(dir, r.path);
      if (body === null)
        throw new InputError("Missing rule document " + r.path);
      const pinned = lock.rules.find(
        (v: { id: string; hash: string }) => v.id === r.id,
      )?.hash;
      return {
        ...r,
        body: hash(body) === pinned ? r.body : body,
        locallyModified: hash(body) !== pinned,
      };
    });
}
import { z } from "zod";
const configurationOverride = z
  .strictObject({
    target: z.string(),
    body: z.string(),
    reason: z.string(),
    source: z.string(),
  })
  .optional();
const rules = cli.command("rules");
rules.command("list <path>").action((p) => show(index(path.resolve(p))));
rules
  .command("explain <id>")
  .option("--project <path>", "project directory", ".")
  .action((id, o) => {
    const r = index(path.resolve(o.project)).find((x) => x.id === id);
    if (!r) throw new InputError("Unknown rule " + id);
    show(r);
  });
cli
  .command("context <path>")
  .requiredOption("--task <type>")
  .option("--paths <paths...>")
  .action((p, o) => {
    const t = task.parse(o.task),
      entries = index(path.resolve(p)),
      paths = (o.paths || []) as string[];
    const matches = (pat: string, f: string) =>
      path.matchesGlob(f.replaceAll("\\", "/"), pat) || pat === f;
    const picked = entries.filter(
      (r) =>
        r.scope.tasks.includes(t) &&
        (!paths.length ||
          paths.some((f) => r.scope.paths.some((g) => matches(g, f)))),
    );
    show({
      task: t,
      rules: picked.map((r) => ({
        id: r.id,
        body: r.body,
        path: r.path,
        reason: { task: t, paths: r.scope.paths },
      })),
      unrecognized: paths.filter(
        (f) =>
          !entries.some((r) =>
            r.scope.paths.some((g) => g !== "**/*" && matches(g, f)),
          ),
      ),
    });
  });
async function install(dir: string) {
  const { value } = configuration(dir),
    p = profiles().get(value.profile)!;
  if (!p.install.length)
    return { exitCode: 0, action: "No separate dependency installation step" };
  const [exe, ...args] = p.install;
  const r = await processRun(
    executable(dir, exe, localPaths(dir)),
    args,
    dir,
    300000,
    abort.signal,
  );
  const exitCode = r.cancelled
    ? 130
    : r.missing
      ? 3
      : r.timedOut
        ? 4
        : r.code === 0
          ? 0
          : 1;
  return {
    exitCode,
    command: p.install,
    output: (r.stdout + r.stderr + r.error).slice(-2000),
  };
}
cli.command("install <path>").action(async (p) => {
  const r = await install(path.resolve(p));
  process.exitCode = r.exitCode;
  show(r);
});
for (const op of ["init", "attach", "update"] as const) {
  const cmd = cli.command(op + " <path>");
  if (op !== "update")
    cmd
      .requiredOption("--profile <id>")
      .option("--agents <list>", "comma-separated adapters", "codex,claude");
  if (op === "init") cmd.option("--install", "install project dependencies");
  else
    cmd
      .option("--dry-run", "preview changes")
      .option("--apply", "apply changes");
  cmd.action(async (p, o) => {
    if (o.dryRun && o.apply)
      throw new InputError("--dry-run and --apply are mutually exclusive");
    const dir = path.resolve(p),
      c =
        op === "update"
          ? configuration(dir).value
          : initial(dir, o.profile, o.agents);
    const make = () => plan(dir, c, op);
    const changes = op === "init" || o.apply ? apply(dir, make, op) : make();
    const tracked = fs.existsSync(dir)
      ? await processRun(
          "git",
          [
            "ls-files",
            "--",
            ".acs/local.json",
            ".acs/context",
            ".acs/reports",
            ".acs/backups",
            ".acs/transaction.json",
            ".acs/write.lock",
            ".acs/recover.lock",
          ],
          dir,
          4000,
        )
      : null;
    const result = {
      action: op,
      ...(op === "attach" ? { detected: inventory(dir) } : {}),
      applied: op === "init" || !!o.apply,
      changes: changes.changes
        .filter((x) => !x.path.startsWith(".acs/baselines/"))
        .map((x) => ({
          path: x.path,
          status: x.status,
          ...(op !== "init" && x.before !== null
            ? { before: x.before, after: x.after }
            : {}),
        })),
      conflicts: changes.conflicts,
      preserved: changes.preserved,
      trackedLocalFiles:
        tracked?.code === 0
          ? tracked.stdout.trim().split(/\r?\n/).filter(Boolean)
          : [],
    };
    if (
      op === "init" &&
      process.platform !== "win32" &&
      fs.existsSync(safe(dir, "mvnw"))
    )
      fs.chmodSync(safe(dir, "mvnw"), 0o755);
    if (changes.conflicts.length) process.exitCode = 2;
    if (o.install) {
      const r = await install(dir);
      process.exitCode = r.exitCode;
      show({ ...result, install: r });
    } else show(result);
  });
}
cli
  .command("recover <path>")
  .requiredOption("--apply", "roll back the interrupted transaction")
  .action((p) => show(recover(path.resolve(p))));
cli.command("doctor <path>").action(async (p) => {
  const dir = path.resolve(p),
    { snap, c } = locked(dir);
  const tools = await inspectTools(dir, snap.tools, abort.signal);
  show({
    profile: c.profile,
    tools,
    agents: c.agents.map((a) => ({
      id: a,
      ...capabilities[a],
      entryPresent: read(dir, capabilities[a].entry) !== null,
    })),
  });
  process.exitCode = abort.signal.aborted
    ? 130
    : tools.every((t) => t.ok)
      ? 0
      : 3;
});
cli
  .command("verify <path>")
  .option("--preset <scope>")
  .action(async (p, o) => {
    const dir = path.resolve(p);
    const report = await verify(
      dir,
      o.preset || configuration(dir).value.verify.defaultPreset,
      abort.signal,
    );
    process.exitCode = report.exitCode;
    show(report);
  });
try {
  await cli.parseAsync();
} catch (e) {
  if (e instanceof CommanderError && e.exitCode === 0) {
    process.exitCode = 0;
  } else {
    const input =
      e instanceof InputError ||
      e instanceof CommanderError ||
      e instanceof ZodError ||
      e instanceof YAMLParseError ||
      e instanceof SyntaxError;
    process.exitCode = input ? 2 : 4;
    const error = e instanceof Error ? e.message : String(e);
    if (process.argv.includes("--json"))
      show({ error, exitCode: process.exitCode });
    else console.error(error);
  }
}
