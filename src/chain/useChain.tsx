import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Hex } from "viem";
import type { Provider, Tx } from "./node";
import type { Records } from "./records";

export const PEOPLE: { who: Hex; name: string }[] = [{ who: "0x1111111111111111111111111111111111111111", name: "Riverside School" }, { who: "0x2222222222222222222222222222222222222222", name: "Hill School" }, { who: "0x3333333333333333333333333333333333333333", name: "A stranger" }];
export const NETS: Record<number, { name: string; site: string }> = { 11155111: { name: "Sepolia", site: "https://sepolia.etherscan.io" }, 43113: { name: "Avalanche Fuji", site: "https://testnet.snowtrace.io" } };
type Mode = "practice" | "wallet"; type Wallet = Provider & { on?(e: string, f: () => void): void; removeListener?(e: string, f: () => void): void };
type Chain = { mode: Mode; ready: boolean; trouble: string; api: Records | null; me: Hex; setMe(a: Hex): void; net?: number; turn: number; act(f: (r: Records, me: Hex) => Promise<unknown>): Promise<string>; practise(): Promise<void>; connect(): Promise<string>; found(): Promise<string>; use(address: string): Promise<string>; wipe(): Promise<void>; nameOf(a: string): string };
const Ctx = createContext<Chain | null>(null); export const useChain = () => useContext(Ctx)!;
const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } }, write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* nothing is kept in a private window */ } };
const TXS = "records:practice", AT = (n: number) => `records:contract:${n}`;
export const short = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`;

export function ChainProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("practice"), [api, setApi] = useState<Records | null>(null), [me, setMe] = useState<Hex>(PEOPLE[0].who), [net, setNet] = useState<number>(), [ready, setReady] = useState(false), [trouble, setTrouble] = useState(""), [turn, setTurn] = useState(0), provider = useRef<Provider | null>(null);
  // The virtual machine and the contract code load after the page is on screen.
  const lib = useCallback(() => Promise.all([import("./node"), import("./records")]), []);
  const practise = useCallback(async () => {
    setReady(false); setTrouble("");
    try {
      const [{ practiceNode }, { deploy, records }] = await lib(); let past = read<Tx[]>(TXS) ?? [], node; const keep = (t: Tx[]) => write(TXS, t);
      try { node = await practiceNode(PEOPLE.map((p) => p.who), past, keep); } catch { past = []; node = await practiceNode(PEOPLE.map((p) => p.who), [], keep); }
      if (!past.length) await deploy(node, PEOPLE[0].who); const r = (await node.request({ method: "eth_getLogs", params: [{ fromBlock: "0x1" }] })) as { address: Hex }[];
      provider.current = node; setApi(records(node, r[0].address)); setMode("practice"); setNet(undefined); setMe(PEOPLE[0].who); setReady(true); setTurn((n) => n + 1);
    } catch { setTrouble("The practice chain didn’t start. Reload the page to try again."); }
  }, [lib]);
  useEffect(() => { void practise(); }, [practise]);

  const open = useCallback(async (n: number, address: Hex, since: bigint) => { const [, { records }] = await lib(); write(AT(n), { address, since: String(since) }); setApi(records(provider.current!, address, since)); setReady(true); setTurn((x) => x + 1); }, [lib]);
  const connect = useCallback(async () => {
    const w = (window as { ethereum?: Wallet }).ethereum; if (!w) return "There’s no wallet in this browser. Install one such as MetaMask, or stay on the practice chain.";
    const [, { explain, isRecords }] = await lib();
    try {
      const [who] = (await w.request({ method: "eth_requestAccounts" })) as Hex[], n = Number(await w.request({ method: "eth_chainId" }));
      if (!NETS[n]) return "Switch your wallet to Sepolia or Avalanche Fuji first. Both are test networks, so nothing here costs real money.";
      provider.current = w; setMode("wallet"); setNet(n); setMe(who); setApi(null); setReady(false); const known = read<{ address: Hex; since: string }>(AT(n)); if (known && (await isRecords(w, known.address))) await open(n, known.address, BigInt(known.since)); return "";
    } catch (e) { return explain(e); }
  }, [lib, open]);
  useEffect(() => { const w = (window as { ethereum?: Wallet }).ethereum; if (mode !== "wallet" || !w?.on) return; const again = () => void connect().then((why) => { if (why) void practise(); }); w.on("accountsChanged", again); w.on("chainChanged", again); return () => { w.removeListener?.("accountsChanged", again); w.removeListener?.("chainChanged", again); }; }, [mode, connect, practise]);

  const value = useMemo<Chain>(() => ({ mode, ready, trouble, api, me, setMe, net, turn, practise, connect,
    async act(f) { if (!api) return "The chain isn’t ready yet."; const [, { explain }] = await lib(); try { await f(api, me); setTurn((n) => n + 1); return ""; } catch (e) { return explain(e); } },
    async found() { const [, { deploy, explain }] = await lib(); try { const d = await deploy(provider.current!, me); await open(net!, d.address, d.block); return ""; } catch (e) { return explain(e); } },
    async use(address) { const [, { isRecords }] = await lib(); if (!(await isRecords(provider.current!, address.trim()))) return "There’s no Academic Records contract at that address on this network."; const top = BigInt((await provider.current!.request({ method: "eth_blockNumber" })) as string); await open(net!, address.trim() as Hex, top > 2000n ? top - 2000n : 0n); return ""; },
    async wipe() { try { localStorage.removeItem(TXS); } catch { /* nothing was kept */ } await practise(); },
    nameOf: (a) => (mode === "practice" ? PEOPLE.find((p) => p.who === a.toLowerCase())?.name : undefined) ?? short(a) }), [mode, ready, trouble, api, me, net, turn, practise, connect, lib, open]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
