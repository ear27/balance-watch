export interface RpcOptions {
  url: string;
  timeoutMs?: number;
}

interface RpcErrorBody {
  code?: number;
  message?: string;
}

interface RpcPayload {
  jsonrpc?: string;
  id?: number;
  result?: unknown;
  error?: RpcErrorBody;
}

export class RpcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RpcError";
  }
}

export function isHexAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value);
}

export function parseHexQuantity(value: unknown): bigint {
  if (typeof value !== "string" || !/^0x[0-9a-fA-F]+$/.test(value)) {
    throw new RpcError("invalid balance quantity");
  }
  return BigInt(value);
}

export async function getBalance(
  options: RpcOptions,
  address: string,
  requestId: number,
): Promise<bigint> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 5000);
  try {
    const response = await fetch(options.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: requestId,
        method: "eth_getBalance",
        params: [address, "latest"],
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new RpcError(`rpc http ${response.status}`);
    }
    const payload = (await response.json()) as RpcPayload;
    if (payload.error) {
      throw new RpcError(payload.error.message ?? "rpc error");
    }
    return parseHexQuantity(payload.result);
  } catch (error) {
    if (error instanceof RpcError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new RpcError("rpc timeout");
    }
    throw new RpcError(error instanceof Error ? error.message : "rpc failure");
  } finally {
    clearTimeout(timer);
  }
}
