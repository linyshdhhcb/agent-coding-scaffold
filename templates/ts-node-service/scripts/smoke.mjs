import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const p = spawn(process.execPath, [process.argv[2]], {
  env: { ...process.env, PORT: "0" },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  const url = await new Promise((resolve, reject) => {
    p.once("error", reject);
    p.once("exit", (c) => reject(Error("exited " + c)));
    let text = "";
    p.stdout.on("data", (b) => {
      text += b;
      const m = text.match(/http:\/\/127\.0\.0\.1:\d+(?=\s)/);
      if (m) resolve(m[0]);
    });
  });
  assert.deepEqual(await (await fetch(url + "/tasks")).json(), []);
  console.log("HTTP_SMOKE_OK");
} finally {
  if (p.exitCode === null && p.signalCode === null) {
    const done = once(p, "exit");
    p.kill();
    await done;
  }
}
