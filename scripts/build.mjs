import { build } from "esbuild";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  check,
  config,
  pack,
  profile,
  profileDefinition,
  rule,
  snapshot,
} from "../packages/core/src/config/model.ts";
import { reportSchema } from "../packages/core/src/config/report.ts";
const result = await build({
  entryPoints: ["packages/cli/src/main.ts"],
  outfile: "dist/acs.mjs",
  bundle: true,
  metafile: true,
  platform: "node",
  target: "node24",
  format: "esm",
  banner: {
    js: "#!/usr/bin/env node\nimport {createRequire as __createRequire} from 'node:module'; const require=__createRequire(import.meta.url);",
  },
});
mkdirSync("schemas", { recursive: true });
for (const [name, schema] of Object.entries({
  config,
  pack,
  profile,
  profileDefinition,
  rule,
  check,
  snapshot,
  report: reportSchema,
})) {
  writeFileSync(
    "schemas/" + name + ".json",
    JSON.stringify(z.toJSONSchema(schema), null, 2) + "\n",
  );
}
const packages = new Set();
for (const input of Object.keys(result.metafile.inputs)) {
  if (!input.includes("node_modules/")) continue;
  let dir = path.dirname(input);
  while (dir.includes("node_modules")) {
    if (
      existsSync(path.join(dir, "package.json")) &&
      JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")).name
    ) {
      packages.add(dir);
      break;
    }
    dir = path.dirname(dir);
  }
}
const notices = [];
for (const dir of [...packages].sort()) {
  const p = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  const names = readdirSync(dir).filter(
    (n) =>
      /^(license|licence|copying|notice)([. -]|$)/i.test(n) &&
      statSync(path.join(dir, n)).isFile(),
  );
  if (!names.length && p.name === "saxes") {
    notices.push(readFileSync("licenses/upstream/saxes-6.0.0-LICENSE", "utf8"));
    continue;
  }
  if (!names.length) throw Error("Missing bundled license text: " + p.name);
  notices.push(
    [
      p.name + " " + p.version,
      ...names.map((n) => readFileSync(path.join(dir, n), "utf8")),
    ].join("\n"),
  );
}
writeFileSync("dist/third-party.txt", notices.join("\n\n"));
