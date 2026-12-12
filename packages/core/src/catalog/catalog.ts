import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  pack,
  profile,
  profileDefinition,
  type Profile,
  InputError,
  type Config,
  type Rule,
  type Check,
} from "../config/model.ts";
export const root = fileURLToPath(new URL("../", import.meta.url)); // installed dist/acs.mjs
function records<T extends { id: string }>(
  dir: string,
  parse: (x: unknown) => T,
) {
  const map = new Map<string, T>();
  for (const f of fs
    .readdirSync(path.join(root, dir))
    .filter((x) => x.endsWith(".json"))
    .sort()) {
    const value = parse(
      JSON.parse(fs.readFileSync(path.join(root, dir, f), "utf8")),
    );
    if (map.has(value.id))
      throw new InputError("Duplicate ID " + value.id + " in " + f);
    map.set(value.id, value);
  }
  return map;
}
export function resolveProfiles(raw: unknown[]) {
  const declarations = new Map<
    string,
    ReturnType<typeof profileDefinition.parse>
  >();
  for (const value of raw) {
    const item = profileDefinition.parse(value);
    if (declarations.has(item.id))
      throw new InputError("Duplicate profile " + item.id);
    declarations.set(item.id, item);
  }
  const resolved = new Map<string, Profile>();
  for (const child of ordered(
    declarations,
    [...declarations.keys()],
    (x) => x.extends,
  )) {
    const parents = child.extends.map((id) => resolved.get(id)!);
    const inherited: Record<string, unknown> = {};
    for (const key of [
      "template",
      "kind",
      "install",
      "validation",
      "support",
    ] as const) {
      const choices = new Map(
        parents.map((p) => [JSON.stringify(p[key]), p[key]] as const),
      );
      if (choices.size > 1 && child[key] === undefined)
        throw new InputError(
          "Conflicting " +
            key +
            " in " +
            child.id +
            " from " +
            child.extends.join(", "),
        );
      inherited[key] = child[key] ?? choices.values().next().value;
    }
    for (const key of ["packs", "agents", "markers"] as const) {
      inherited[key] = [
        ...new Set([
          ...parents.flatMap((p) => [...p[key]]),
          ...(child[key] ?? []),
        ]),
      ];
    }
    for (const key of ["tools", "checks"] as const) {
      const items = new Map<string, unknown>();
      const local = new Set<string>();
      for (const value of child[key] ?? []) {
        const name = "id" in value ? value.id : value.name;
        if (local.has(name))
          throw new InputError(
            "Duplicate " + key + " " + name + " in " + child.id,
          );
        local.add(name);
      }
      for (const group of [...parents, child])
        for (const value of group[key] ?? []) {
          const name = "id" in value ? value.id : value.name;
          if (
            items.has(name) &&
            JSON.stringify(items.get(name)) !== JSON.stringify(value)
          )
            throw new InputError(
              "Incompatible " + key + " " + name + " in " + child.id,
            );
          items.set(name, value);
        }
      inherited[key] = [...items.values()];
    }
    resolved.set(child.id, profile.parse({ ...inherited, id: child.id }));
  }
  return resolved;
}
export const profiles = () =>
  resolveProfiles([...records("profiles", profileDefinition.parse).values()]);
export function ordered<T>(
  items: Map<string, T>,
  ids: string[],
  deps: (v: T) => string[],
) {
  const seen = new Set<string>(),
    active = new Set<string>(),
    result: T[] = [];
  function visit(id: string) {
    if (active.has(id))
      throw new InputError("Dependency cycle: " + [...active, id].join(" -> "));
    if (seen.has(id)) return;
    const v = items.get(id);
    if (!v)
      throw new InputError(
        "Unknown dependency " + id + " from " + [...active].join("/"),
      );
    active.add(id);
    deps(v).forEach(visit);
    active.delete(id);
    seen.add(id);
    result.push(v);
  }
  ids.forEach(visit);
  return result;
}
export function sortChecks(checks: Check[]) {
  const m = new Map(checks.map((x) => [x.id, x]));
  if (m.size !== checks.length) throw new InputError("Duplicate check ID");
  return ordered(m, [...m.keys()], (x) => x.dependsOn);
}
export function resolve(c: Config) {
  const p = profiles().get(c.profile);
  if (!p) throw new InputError("Unknown profile " + c.profile);
  if (
    c.project.kind !== p.kind ||
    c.agents.some((a) => !p.agents.includes(a)) ||
    (c.toolchains.java && !p.id.startsWith("java-"))
  )
    throw new InputError("Incompatible project kind, agent or toolchain");
  const packs = ordered(
    records("packs", pack.parse),
    p.packs,
    (x) => x.extends,
  );
  const rules = new Map<string, Rule>(),
    lineage: Record<string, string[]> = {};
  for (const layer of packs)
    for (const r of layer.rules) {
      const old = rules.get(r.id);
      if (
        old &&
        JSON.stringify(old) !== JSON.stringify(r) &&
        !c.overrides.some((o) => o.target === r.id)
      )
        throw new InputError(
          "Conflicting definitions for " + r.id + " in " + layer.id,
        );
      rules.set(r.id, r);
      (lineage[r.id] ??= []).push(layer.id);
    }
  const changed = new Set<string>();
  for (const o of c.overrides) {
    const r = rules.get(o.target);
    if (!r || changed.has(o.target))
      throw new InputError("Unknown or repeated override " + o.target);
    changed.add(o.target);
    rules.set(o.target, { ...r, body: o.body });
  }
  const checks = sortChecks(p.checks),
    ids = new Set(checks.map((v) => v.id));
  for (const r of rules.values()) {
    if (
      r.conflictsWith.some((id) => rules.has(id)) ||
      r.checkRefs.some((id) => !ids.has(id)) ||
      (r.verificationKind === "mechanical" && !r.checkRefs.length)
    )
      throw new InputError("Incompatible rule/check binding " + r.id);
  }
  for (const k of checks)
    if (k.ruleRefs.some((id) => !rules.has(id)))
      throw new InputError("Unknown rule in " + k.id);
  return { profile: p, rules: [...rules.values()], lineage, checks };
}
