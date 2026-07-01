#!/usr/bin/env node
import { parseArgs } from "node:util";
import { getBalance, isHexAddress } from "./rpc.ts";
import { runWatch } from "./watcher.ts";

function usage(): string {
  return [
    "usage: wwatch <address> --rpc <url> [--interval <ms>] [--count <n>]",
    "",
    "  --rpc       JSON-RPC endpoint (default: http://localhost:8545)",
    "  --interval  polling interval in milliseconds (default: 5000)",
    "  --count     number of samples before exit (default: unbounded)",
  ].join("\n");
}

function positiveInteger(value: string | undefined, fallback: number, label: string): number {
  if (value === undefined) {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }
  return parsed;
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      rpc: { type: "string", default: "http://localhost:8545" },
      interval: { type: "string" },
      count: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(usage());
    return;
  }
  const address = positionals[0];
  if (!address || !isHexAddress(address)) {
    console.error("a 20-byte hex address is required");
    process.exitCode = 2;
    return;
  }
  const intervalMs = positiveInteger(values.interval, 5000, "interval");
  const iterations = values.count === undefined ? undefined : positiveInteger(values.count, 0, "count");
  const rpcUrl = values.rpc ?? "http://localhost:8545";
  try {
    await runWatch(
      { address, url: rpcUrl, intervalMs, iterations, timeoutMs: 5000 },
      (target, requestId) => getBalance({ url: rpcUrl, timeoutMs: 5000 }, target, requestId),
      (chunk) => process.stdout.write(chunk),
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : "watch failed");
    process.exitCode = 1;
  }
}

await main();
