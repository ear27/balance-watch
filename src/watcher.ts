import { getBalance } from "./rpc.ts";
import type { RpcOptions } from "./rpc.ts";

export interface WatchOptions extends RpcOptions {
  address: string;
  intervalMs: number;
  iterations?: number;
}

export interface BalanceSample {
  address: string;
  balance: string;
  delta: string;
  observedAt: string;
}

export type BalanceReader = (address: string, requestId: number) => Promise<bigint>;

export function makeSample(
  address: string,
  previous: bigint | null,
  current: bigint,
  observedAt: Date = new Date(),
): BalanceSample {
  const delta = previous === null ? 0n : current - previous;
  return {
    address,
    balance: current.toString(),
    delta: delta.toString(),
    observedAt: observedAt.toISOString(),
  };
}

export function formatSample(sample: BalanceSample): string {
  return `${JSON.stringify(sample)}\n`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runWatch(
  options: WatchOptions,
  readBalance: BalanceReader,
  write: (chunk: string) => void,
): Promise<void> {
  let previous: bigint | null = null;
  let requestId = 1;
  for (let index = 0; options.iterations === undefined || index < options.iterations; index += 1) {
    const current = await readBalance(options.address, requestId);
    requestId += 1;
    write(formatSample(makeSample(options.address, previous, current)));
    previous = current;
    const more = options.iterations === undefined || index + 1 < options.iterations;
    if (more) {
      await sleep(options.intervalMs);
    }
  }
}

export function defaultReader(options: RpcOptions): BalanceReader {
  return (address: string, requestId: number) => getBalance(options, address, requestId);
}
