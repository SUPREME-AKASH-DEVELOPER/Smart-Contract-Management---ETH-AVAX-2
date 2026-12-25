import { BaseError, ContractFunctionRevertedError, createPublicClient, custom, decodeEventLog, encodeDeployData, encodeFunctionData, isAddress, isAddressEqual, zeroAddress, type Hex } from "viem";
import { abi, bytecode } from "./contract";
import type { Provider } from "./node";

const WHY: Record<string, string> = {
  NotRegistrar: "Only the registrar can add or remove a school.", NotASchool: "This account isn’t an approved school, so the contract refused the seal.", NotYourCard: "Only the school that sealed this card, or the registrar, can cancel it.",
  EmptyCard: "There’s no card to seal.", AlreadySealed: "This exact card is already sealed.", NeverSealed: "This card was never sealed.", AlreadyCancelled: "This card is already cancelled.",
};
/** Turns whatever the chain or the wallet threw into a sentence. */
export function explain(e: unknown): string {
  const list: { code?: number; message?: string }[] = []; for (let x = e as { cause?: unknown } | undefined, i = 0; x && i < 9; x = x.cause as never, i++) list.push(x as never);
  const r = e instanceof BaseError ? (e.walk((x) => x instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null) : null; if (r?.data?.errorName && WHY[r.data.errorName]) return WHY[r.data.errorName];
  if (list.some((x) => x.code === 4001 || /user (rejected|denied)/i.test(x.message ?? ""))) return "You cancelled it in your wallet.";
  if (list.some((x) => /insufficient funds/i.test(x.message ?? ""))) return "This account has no test coins to pay the fee. A faucet gives them out for free.";
  return "The chain didn’t accept that. Try again in a moment.";
}
export type State = { school: Hex; sealedAt: number; cancelledAt: number } | null;
export type Entry = { kind: "sealed" | "cancelled" | "school"; card?: Hex; who: Hex; allowed?: boolean; block: number; at?: number };

/** The contract, as the app uses it. Works the same on the practice chain and through a wallet. */
export function records(provider: Provider, address: Hex, since = 0n) {
  const chain = createPublicClient({ transport: custom(provider as never, { retryCount: 0 }) }), at = { address, abi } as const;
  const write = async (from: Hex, functionName: "seal" | "cancel" | "setSchool", args: never) => {
    // Ask first, so a refusal comes with its reason and costs nothing.
    await chain.simulateContract({ ...at, functionName, args, account: from } as never);
    return done(provider, (await provider.request({ method: "eth_sendTransaction", params: [{ from, to: address, data: encodeFunctionData({ abi, functionName, args } as never) }] })) as Hex);
  };
  return { address,
    seal: (from: Hex, card: Hex) => write(from, "seal", [card] as never), cancel: (from: Hex, card: Hex) => write(from, "cancel", [card] as never), setSchool: (from: Hex, who: Hex, ok: boolean) => write(from, "setSchool", [who, ok] as never),
    async check(card: Hex): Promise<State> { const [school, a, b] = await chain.readContract({ ...at, functionName: "check", args: [card] }); return isAddressEqual(school, zeroAddress) ? null : { school, sealedAt: Number(a), cancelledAt: Number(b) }; },
    registrar: () => chain.readContract({ ...at, functionName: "registrar" }), isSchool: (who: Hex) => chain.readContract({ ...at, functionName: "isSchool", args: [who] }),
    async history(): Promise<Entry[]> {
      const raw = (await provider.request({ method: "eth_getLogs", params: [{ address, fromBlock: `0x${since.toString(16)}`, toBlock: "latest" }] })) as { topics: [Hex, ...Hex[]]; data: Hex; blockNumber: Hex }[];
      const list = raw.map((l): Entry => { const e = decodeEventLog({ abi, topics: l.topics, data: l.data }), block = Number(l.blockNumber); return e.eventName === "Sealed" ? { kind: "sealed", card: e.args.card, who: e.args.school, block } : e.eventName === "Cancelled" ? { kind: "cancelled", card: e.args.card, who: e.args.by, block } : { kind: "school", who: e.args.school, allowed: e.args.allowed, block }; }).reverse();
      const times = new Map<number, number>(); await Promise.all([...new Set(list.slice(0, 40).map((x) => x.block))].map(async (n) => { const b = (await provider.request({ method: "eth_getBlockByNumber", params: [`0x${n.toString(16)}`, false] }).catch(() => null)) as { timestamp?: Hex } | null; if (b?.timestamp) times.set(n, Number(b.timestamp)); }));
      return list.map((x) => ({ ...x, at: times.get(x.block) }));
    } };
}
export type Records = ReturnType<typeof records>;
type Receipt = { status: Hex; contractAddress: Hex | null; blockNumber: Hex; gasUsed: Hex };
async function done(provider: Provider, hash: Hex): Promise<Receipt> {
  for (let i = 0; i < 120; i++) { const r = (await provider.request({ method: "eth_getTransactionReceipt", params: [hash] })) as Receipt | null; if (r) { if (r.status !== "0x1") throw new Error("The transaction failed."); return r; } await new Promise((ok) => setTimeout(ok, i < 5 ? 400 : 1500)); }
  throw new Error("The network is slow. Look in your wallet to see what happened.");
}
/** Puts a new copy of the contract on the chain. Whoever sends it becomes the registrar. */
export async function deploy(provider: Provider, from: Hex) { const r = await done(provider, (await provider.request({ method: "eth_sendTransaction", params: [{ from, data: encodeDeployData({ abi, bytecode }) }] })) as Hex); return { address: r.contractAddress!, block: BigInt(r.blockNumber) }; }
export async function isRecords(provider: Provider, address: string) { if (!isAddress(address)) return false; try { await records(provider, address).registrar(); return true; } catch { return false; } }
