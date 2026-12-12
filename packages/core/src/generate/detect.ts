import fs from "node:fs";

import { read, safe, walk } from "./files.ts";
import type { Config, Check } from "../config/model.ts";
export function inventory(dir: string) {
  const dirPath = safe(dir, ".github/workflows");
  return {
    instructions: ["AGENTS.md", "CLAUDE.md", "AGENT-GUIDE.md"].filter(
      (n) => read(dir, n) !== null,
    ),
    ci: fs.existsSync(dirPath)
      ? fs
          .readdirSync(dirPath)
          .filter((n) => /\.ya?ml$/i.test(n))
          .map((n) => ".github/workflows/" + n)
      : [],
    markers: [
      "go.mod",
      "pom.xml",
      "build.gradle",
      "build.gradle.kts",
      "pyproject.toml",
      "package.json",
      "tsconfig.json",
      "project.godot",
      "ProjectSettings/ProjectVersion.txt",
    ].filter((n) => read(dir, n) !== null),
  };
}
export function existingGo(dir: string, c: Config) {
  if (
    c.profile !== "go-http-service" ||
    read(dir, "go.mod") === null ||
    (read(dir, "cmd/tasks/main.go") !== null &&
      read(dir, "internal/tasks/http.go") !== null)
  )
    return false;
  if (!/^go\s+1\.(?:2[4-9]|[3-9][0-9])\b/m.test(read(dir, "go.mod")!))
    return false;
  const files = walk(
    dir,
    new Set([
      ".git",
      ".acs",
      ".github",
      "vendor",
      "node_modules",
      "target",
      "dist",
      "build",
    ]),
  );
  return (
    files.some((f) => f.endsWith("_test.go")) &&
    files.some(
      (f) => f.endsWith(".go") && (read(dir, f) || "").includes('"net/http"'),
    )
  );
}
export function existingGoChecks(checks: Check[]): Check[] {
  return checks
    .filter((k) => k.id !== "smoke")
    .map((k) => {
      if (k.id === "format")
        return { ...k, command: { ...k.command, args: ["-l", "."] } };
      if (k.id === "build")
        return {
          ...k,
          command: { ...k.command, args: ["build", "./..."] },
          evidence: [{ kind: "exit" }],
        };
      return k;
    });
}
