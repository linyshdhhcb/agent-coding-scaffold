import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.ts";
test("create, list and reject blank title", async () => {
  const api = app();
  try {
    assert.equal(
      (
        await api.inject({
          method: "POST",
          url: "/tasks",
          payload: { title: " one " },
        })
      ).statusCode,
      201,
    );
    assert.deepEqual((await api.inject("/tasks")).json(), ["one"]);
    assert.equal(
      (
        await api.inject({
          method: "POST",
          url: "/tasks",
          payload: { title: " " },
        })
      ).statusCode,
      400,
    );
  } finally {
    await api.close();
  }
});
