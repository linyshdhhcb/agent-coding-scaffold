import { z } from "zod";
export const id = z.string().regex(/^[a-z][a-z0-9.-]*$/);
export const task = z.enum([
  "feature",
  "bugfix",
  "refactor",
  "review",
  "architecture",
]);
export const agent = z.enum(["codex", "claude", "generic"]);
export const source = z.strictObject({
  repository: z.string(),
  commit: z.string(),
  path: z.string(),
  reuse: z.enum(["original", "mechanism", "dependency", "adapted"]),
});
export const rule = z.strictObject({
  id,
  title: z.string(),
  version: z.string(),
  scope: z.strictObject({ paths: z.array(z.string()), tasks: z.array(task) }),
  level: z.enum(["required", "recommended"]),
  verificationKind: z.enum(["mechanical", "review", "guidance"]),
  checkRefs: z.array(id),
  conflictsWith: z.array(id),
  source,
  body: z.string().min(1),
});
export const pack = z.strictObject({
  id,
  extends: z.array(id),
  rules: z.array(rule),
});
export const tool = z.strictObject({
  name: id,
  exe: z.string().optional(),
  forChecks: z.array(id).optional(),
  args: z.array(z.string()),
  pattern: z.string(),
});
export const evidence = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("exit") }),
  z.strictObject({ kind: z.literal("emptyStdout") }),
  z.strictObject({ kind: z.literal("output"), pattern: z.string() }),
  z.strictObject({ kind: z.literal("file"), path: z.string() }),
  z.strictObject({ kind: z.literal("junit"), path: z.string() }),
  z.strictObject({ kind: z.literal("goTests") }),
  z.strictObject({ kind: z.literal("nodeTests") }),
]);
export const check = z.strictObject({
  id,
  category: z.enum([
    "format",
    "lint",
    "type",
    "test",
    "architecture",
    "build",
    "smoke",
    "import",
  ]),
  ruleRefs: z.array(id),
  required: z.boolean(),
  appliesWhen: z.enum(["always", "win32", "linux"]),
  dependsOn: z.array(id),
  command: z.strictObject({
    exe: z.string(),
    args: z.array(z.string()),
    cwd: z.literal("."),
  }),
  successExitCodes: z.array(z.number().int()).nonempty(),
  timeoutMs: z.number().int().positive(),
  evidence: z.array(evidence).nonempty(),
  readOnly: z.boolean(),
  quick: z.boolean(),
});
export const snapshot = z.strictObject({
  runnerContractVersion: z.literal(1),
  tools: z.array(tool),
  checks: z.array(check).nonempty(),
});
export const profile = z.strictObject({
  id,
  kind: z.string(),
  template: id,
  packs: z.array(id).nonempty(),
  agents: z.array(agent),
  tools: z.array(tool),
  checks: z.array(check).nonempty(),
  install: z.array(z.string()),
  support: z.string(),
  validation: z.strictObject({
    implementation: z.literal("implemented"),
    contentValidation: z.enum(["passed", "pending"]),
    toolchainValidation: z.enum(["passed", "blocked", "pending", "failed"]),
    agentSessionValidation: z.enum(["blocked", "pending", "passed"]),
    platform: z.string(),
  }),
  markers: z.array(z.string()).nonempty(),
});
export const profileDefinition = profile
  .partial()
  .extend({ id, extends: z.array(id).default([]) });
export const config = z.strictObject({
  schemaVersion: z.literal(1),
  project: z.strictObject({ name: z.string().min(1), kind: z.string() }),
  profile: id,
  agents: z.array(agent).nonempty(),
  workflow: z.enum(["small", "standard", "architecture"]),
  toolchains: z
    .strictObject({ java: z.strictObject({ major: z.literal(25) }).optional() })
    .default({}),
  verify: z.strictObject({ defaultPreset: z.enum(["quick", "ci"]) }),
  overrides: z.array(
    z.strictObject({
      target: id,
      body: z.string().min(1),
      reason: z.string().min(1),
      source: z.string().min(1),
    }),
  ),
});
export type Rule = z.infer<typeof rule>;
export type Profile = z.infer<typeof profile>;
export type Config = z.infer<typeof config>;
export type Check = z.infer<typeof check>;
export type Snapshot = z.infer<typeof snapshot>;
export class InputError extends Error {}
