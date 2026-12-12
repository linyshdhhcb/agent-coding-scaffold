import fs from "node:fs";
import path from "node:path";
import { execa } from "execa";
const root = process.cwd(),
  profile = process.argv[2],
  cli = path.join(root, "dist/acs.mjs");
const choices = JSON.parse(
  (await execa(process.execPath, [cli, "profiles", "list", "--json"])).stdout,
);
if (!choices.some((p) => p.id === profile))
  throw Error("Choose an ID from acs profiles list.");
const parent = path.join(root, ".acs-dev", "validation");
fs.mkdirSync(parent, { recursive: true });
const dir = fs.mkdtempSync(path.join(parent, profile + "-"));
async function run(command, args) {
  const result = await execa(
    process.execPath,
    [cli, command, dir, ...args, "--json"],
    { cwd: root, reject: false },
  );
  fs.writeFileSync(
    path.join(parent, path.basename(dir) + "-" + command + ".json"),
    result.stdout + "\n",
  );
  console.log(command, result.exitCode, path.relative(root, dir));
  return result.exitCode ?? 4;
}
const init = await run("init", [
  "--profile",
  profile,
  "--agents",
  "codex,claude,generic",
]);
if (init !== 0) process.exitCode = init;
else {
  const toolPaths = {};
  for (const name of ["godot", "unity", "cocos"])
    if (process.env["ACS_" + name.toUpperCase()])
      toolPaths[name] = process.env["ACS_" + name.toUpperCase()];
  if (Object.keys(toolPaths).length)
    fs.writeFileSync(
      path.join(dir, ".acs/local.json"),
      JSON.stringify({ toolPaths }),
    );
  const install = await run("install", []);
  await run("doctor", []);
  const verify = await run("verify", ["--preset", "ci"]);
  process.exitCode = verify || install;
}
