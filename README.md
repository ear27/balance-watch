# balance-watch

Poll an Ethereum JSON-RPC endpoint for an address balance and print each sample as one JSONL line. The first record has a zero delta; later deltas are decimal wei differences.

Run with Node 22:

```sh
node --experimental-strip-types ./src/cli.ts 0xabc --rpc http://localhost:8545 --interval 5000 --count 3
```

The default endpoint is `http://localhost:8545`. `--count` is optional; without it the watcher polls until interrupted.
