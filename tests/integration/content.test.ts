import { it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { resolveProfiles } from "../../packages/core/src/catalog/catalog.ts";
const source = (file: string) => fs.readFileSync(path.resolve(file), "utf8");
it("merges inherited profiles and rejects cycles, unknown IDs and incompatible checks", () => {
  const base = JSON.parse(source("profiles/go-http-service.json")),
    child = { id: "child", extends: [base.id] };
  expect(resolveProfiles([base, child]).get("child")?.checks).toEqual(
    base.checks,
  );
  expect(() =>
    resolveProfiles([
      { id: "a", extends: ["b"] },
      { id: "b", extends: ["a"] },
    ]),
  ).toThrow(/cycle/);
  expect(() => resolveProfiles([child])).toThrow(/Unknown/);
  expect(() => resolveProfiles([base, base])).toThrow(/Duplicate/);
  expect(() =>
    resolveProfiles([
      base,
      { ...child, checks: [{ ...base.checks[0], timeoutMs: 1 }] },
    ]),
  ).toThrow(/Incompatible/);
});
it("ensures referenced Godot resources exist", () => {
  const root = "templates/godot-2d/";
  for (const p of ["project.godot", "main.tscn", "tests/test_counter.gd"]) {
    const matches = [...source(root + p).matchAll(/res:\/\/([^"\s)]+)/g)];
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches)
      expect(fs.statSync(root + m[1]).isFile()).toBe(true);
  }
});
it("resolves Unity script GUID and assembly references", () => {
  const root = "templates/unity-2d/Assets/";
  const guid = source(root + "Runtime/Counter.cs.meta").match(
    /guid: ([a-f0-9]{32})/,
  )?.[1];
  expect(guid).toBeTruthy();
  expect(source(root + "Scenes/Counter.unity")).toContain("guid: " + guid);
  expect(
    JSON.parse(source(root + "Tests/TasksGame.Tests.asmdef")).references,
  ).toContain(JSON.parse(source(root + "Runtime/TasksGame.asmdef")).name);
});
it("resolves the serialized Cocos script ID and build scene UUID", () => {
  const root = "templates/cocos-2d/assets/";
  const uuid = JSON.parse(source(root + "Counter.ts.meta")).uuid.replaceAll(
    "-",
    "",
  );
  const short =
    uuid.slice(0, 2) + Buffer.from(uuid.slice(2), "hex").toString("base64");
  const scene = JSON.parse(source(root + "Counter.scene"));
  expect(scene.some((x: { __type__: string }) => x.__type__ === short)).toBe(
    true,
  );
  const sceneId = JSON.parse(source(root + "Counter.scene.meta")).uuid;
  expect(scene[1]._id).toBe(sceneId);
  expect(source("profiles/cocos-2d.json")).toContain("startScene=" + sceneId);
});
