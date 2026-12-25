import { Common, Hardfork, Mainnet } from "@ethereumjs/common";
import { createEVM, type EVM } from "@ethereumjs/evm";
import { SimpleStateManager } from "@ethereumjs/statemanager";
import { Account, Address, bytesToHex, hexToBytes } from "@ethereumjs/util";
import { keccak256, stringToHex, toHex, type Hex } from "viem";

/** The one function every wallet offers, so the app can't tell this from a real one. */
export type Provider = { request(q: { method: string; params?: unknown }): Promise<unknown> };
export type Tx = { from: Hex; to?: Hex; data: Hex; at: number };
type Log = { address: Hex; topics: Hex[]; data: Hex; blockNumber: Hex; transactionHash: Hex; transactionIndex: Hex; blockHash: Hex; logIndex: Hex; removed: false };
export const PRACTICE = 31337;

/**
 * A blockchain for one. It runs the real compiled contract in a real Ethereum virtual machine, inside this tab.
 * Only the transactions are saved. Playing them again in order gives back exactly the same state.
 */
export async function practiceNode(accounts: Hex[], past: Tx[] = [], onTx: (all: Tx[]) => void = () => {}): Promise<Provider & { txs: Tx[] }> {
  const common = new Common({ chain: Mainnet, hardfork: Hardfork.Shanghai }), stateManager = new SimpleStateManager({ common }), evm: EVM = await createEVM({ common, stateManager });
  for (const a of accounts) await stateManager.putAccount(new Address(hexToBytes(a)), new Account(0n, 10n ** 20n));
  const txs: Tx[] = [], receipts = new Map<string, Record<string, unknown>>(), logs: Log[] = [];
  const env = (at: number, n: number) => ({ header: { timestamp: BigInt(at), number: BigInt(n), coinbase: new Address(new Uint8Array(20)), difficulty: 0n, prevRandao: new Uint8Array(32), gasLimit: 30_000_000n, baseFeePerGas: 0n, getBlobGasPrice: () => 1n } });
  const run = (t: Tx, n: number) => evm.runCall({ caller: new Address(hexToBytes(t.from)), origin: new Address(hexToBytes(t.from)), to: t.to ? new Address(hexToBytes(t.to)) : undefined, data: hexToBytes(t.data), gasLimit: 10_000_000n, gasPrice: 0n, block: env(t.at, n) as never });
  const fail = (data: Uint8Array) => Object.assign(new Error("execution reverted"), { code: 3, data: bytesToHex(data) });

  async function send(t: Tx) {
    await stateManager.checkpoint(); const n = txs.length + 1, r = await run(t, n);
    if (r.execResult.exceptionError) { await stateManager.revert(); throw fail(r.execResult.returnValue); }
    await stateManager.commit(); txs.push(t);
    const hash = keccak256(stringToHex(`${n}:${t.from}:${t.to}:${t.data}`)), block = keccak256(hash), num = toHex(n);
    const mine = (r.execResult.logs ?? []).map(([a, topics, d], i): Log => ({ address: bytesToHex(a), topics: topics.map((x) => bytesToHex(x)), data: bytesToHex(d), blockNumber: num, transactionHash: hash, transactionIndex: "0x0", blockHash: block, logIndex: toHex(i), removed: false })); logs.push(...mine);
    receipts.set(hash, { transactionHash: hash, transactionIndex: "0x0", blockHash: block, blockNumber: num, from: t.from, to: t.to ?? null, contractAddress: t.to ? null : (r.createdAddress?.toString() ?? null), gasUsed: toHex(r.execResult.executionGasUsed), cumulativeGasUsed: toHex(r.execResult.executionGasUsed), effectiveGasPrice: "0x0", logs: mine, logsBloom: `0x${"0".repeat(512)}`, status: "0x1", type: "0x2" });
    return hash;
  }
  for (const t of past) await send(t);
  let queue: Promise<unknown> = Promise.resolve(); const inTurn = <T,>(f: () => Promise<T>): Promise<T> => { const p = queue.then(f, f); queue = p.catch(() => {}); return p; };
  const now = () => Math.max(Math.floor(Date.now() / 1000), txs.at(-1)?.at ?? 0);
  return { txs, async request({ method, params }) {
    const [p] = (params ?? []) as [unknown];
    switch (method) {
      case "eth_chainId": return toHex(PRACTICE);
      case "eth_accounts": case "eth_requestAccounts": return accounts;
      case "eth_blockNumber": return toHex(txs.length);
      case "eth_getBlockByNumber": { const n = String(p).startsWith("0x") ? Number(p) : txs.length; return { number: toHex(n), timestamp: toHex(txs[n - 1]?.at ?? 0), hash: keccak256(toHex(n)), transactions: [] }; }
      case "eth_getCode": return bytesToHex(await stateManager.getCode(new Address(hexToBytes(p as Hex))));
      case "eth_getTransactionReceipt": return receipts.get(p as string) ?? null;
      case "eth_getLogs": { const f = p as { address?: Hex; fromBlock?: Hex }; return logs.filter((l) => (!f.address || l.address.toLowerCase() === f.address.toLowerCase()) && (!f.fromBlock?.startsWith("0x") || BigInt(l.blockNumber) >= BigInt(f.fromBlock))); }
      case "eth_call": return inTurn(async () => { const c = p as { from?: Hex; to?: Hex; data?: Hex; input?: Hex }; await stateManager.checkpoint(); try { const r = await run({ from: c.from ?? accounts[0], to: c.to, data: c.data ?? c.input ?? "0x", at: now() }, txs.length + 1); if (r.execResult.exceptionError) throw fail(r.execResult.returnValue); return bytesToHex(r.execResult.returnValue); } finally { await stateManager.revert(); } });
      case "eth_sendTransaction": return inTurn(async () => { const c = p as { from: Hex; to?: Hex; data: Hex }; if (!accounts.some((a) => a.toLowerCase() === c.from.toLowerCase())) throw Object.assign(new Error("Unknown account"), { code: 4100 }); const h = await send({ from: c.from, to: c.to, data: c.data, at: now() }); onTx(txs); return h; });
      default: throw Object.assign(new Error(`${method} isn’t part of the practice chain`), { code: 4200 });
    }
  } };
}
