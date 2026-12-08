import test from "node:test";
import assert from "node:assert/strict";
import { isHexAddress, parseHexQuantity, RpcError } from "../src/rpc.ts";
import { formatSample, makeSample, runWatch } from "../src/watcher.ts";

const ADDRESS = "0x" + "a".repeat(40);

test("validates hex addresses", () => {
  assert.equal(isHexAddress(ADDRESS), true);
  assert.equal(isHexAddress("0x123"), false);
  assert.equal(isHexAddress("0x" + "z".repeat(40)), false);
});

test("parses hex quantities", () => {
  assert.equal(parseHexQuantity("0x0"), 0n);
  assert.equal(parseHexQuantity("0x10"), 16n);
  assert.throws(() => parseHexQuantity("10"), RpcError);
});

test("accepts a zero balance", () => {
  const sample = makeSample(ADDRESS, null, 0n, new Date("2024-01-01T00:00:00.000Z"));
  assert.equal(sample.balance, "0");
  assert.equal(sample.delta, "0");
});

test("computes deltas between samples", () => {
  const first = makeSample(ADDRESS, null, 100n, new Date("2024-01-01T00:00:00.000Z"));
  const second = makeSample(ADDRESS, 100n, 75n, new Date("2024-01-01T00:00:05.000Z"));
  assert.equal(first.delta, "0");
  assert.equal(second.delta, "-25");
  assert.equal(second.observedAt, "2024-01-01T00:00:05.000Z");
});

test("serializes one JSONL record", () => {
  const line = formatSample(makeSample(ADDRESS, null, 1n, new Date("2024-01-01T00:00:00.000Z")));
  assert.equal(line.endsWith("\n"), true);
  const parsed = JSON.parse(line) as { balance: string; delta: string };
  assert.equal(parsed.balance, "1");
  assert.equal(parsed.delta, "0");
});

test("emits the requested number of samples", async () => {
  const values = [10n, 15n, 12n];
  const chunks: string[] = [];
  let index = 0;
  await runWatch(
    { address: ADDRESS, url: "http://localhost:8545", intervalMs: 1, iterations: 3 },
    async () => values[index++] ?? 0n,
    (chunk) => chunks.push(chunk),
  );
  assert.equal(chunks.length, 3);
  const deltas = chunks.map((chunk) => (JSON.parse(chunk) as { delta: string }).delta);
  assert.deepEqual(deltas, ["0", "5", "-3"]);
});
