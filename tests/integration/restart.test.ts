import { expect, it } from "vitest";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
it("recovers a real CLI process interrupted after writing a managed entry", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "acs-restart-")),
    dir = path.join(scratch, "project"),
    cli = path.resolve("dist/acs.mjs");
  const launch = (args: string[], preload?: string) =>
    spawnSync(
      process.execPath,
      [...(preload ? ["--require", preload] : []), cli, ...args, "--json"],
      { cwd: scratch, encoding: "utf8", timeout: 20000 },
    );
  try {
    expect(launch(["init", dir, "--profile", "go-http-service"]).status).toBe(
      0,
    );
    const cfg = path.join(dir, ".acs/config.yaml"),
      entry = path.join(dir, "AGENTS.md"),
      original = fs.readFileSync(entry, "utf8");
    fs.writeFileSync(
      cfg,
      fs
        .readFileSync(cfg, "utf8")
        .replace("workflow: standard", "workflow: small"),
    );
    const hook = path.join(scratch, "interrupt.cjs");
    fs.writeFileSync(
      hook,
      "const fs=require('node:fs'),path=require('node:path'),rename=fs.renameSync;fs.renameSync=(a,b)=>{rename(a,b);if(path.resolve(b)===path.resolve('project','AGENTS.md'))process.exit(72);};",
    );
    expect(launch(["update", dir, "--apply"], hook).status).toBe(72);
    expect(fs.readFileSync(entry, "utf8")).toContain("workflows/small");
    expect(fs.existsSync(path.join(dir, ".acs/transaction.json"))).toBe(true);
    expect(launch(["recover", dir, "--apply"]).status).toBe(0);
    expect(fs.readFileSync(entry, "utf8")).toBe(original);
    expect(launch(["update", dir, "--apply"]).status).toBe(0);
    expect(fs.readFileSync(entry, "utf8")).toContain("workflows/small");
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});
