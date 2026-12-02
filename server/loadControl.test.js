import { test } from "node:test";
import assert from "node:assert/strict";
import { createReadCache, concurrencyLimit } from "./loadControl.js";
import { EventEmitter } from "node:events";

test("catalog reads coalesce and invalidate after changes", async () => {
  const cache = createReadCache();
  let calls = 0;
  const loader = async () => ++calls;
  assert.deepEqual(await Promise.all(Array.from({ length: 100 }, () => cache.get("temples", loader))), Array(100).fill(1));
  assert.equal(calls, 1);
  cache.clear();
  assert.equal(await cache.get("temples", loader), 2);
});

test("failed catalog reads can retry", async () => {
  const cache = createReadCache();
  await assert.rejects(cache.get("temples", () => { throw new Error("offline"); }));
  assert.equal(await cache.get("temples", () => "online"), "online");
});

test("expired catalog entries refresh", async () => {
  const cache = createReadCache(-1);
  await cache.get("models", () => 1);
  assert.equal(await cache.get("models", () => 2), 2);
});

test("concurrency limit rejects overflow and releases each slot only once", () => {
  const limit = concurrencyLimit(1);
  const response = () => Object.assign(new EventEmitter(), {
    set() {}, status(code) { this.code = code; return this; }, json() {},
  });
  let admitted = 0;
  const first = response();
  limit({}, first, () => admitted++);
  const overflow = response();
  limit({}, overflow, () => admitted++);
  assert.equal(overflow.code, 503);
  first.emit("finish");
  first.emit("close");
  limit({}, response(), () => admitted++);
  const stillFull = response();
  limit({}, stillFull, () => admitted++);
  assert.equal(stillFull.code, 503);
  assert.equal(admitted, 2);
});
