import { useEffect, useState } from "react";
import type { Hex } from "viem";
import type { Entry } from "../chain/records";
import { NETS, PEOPLE, short, useChain } from "../chain/useChain";
import { Dialog } from "../ui";

const when = (s?: number) => (s ? new Date(s * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
export default function Ledger() {
  const chain = useChain(), { api, ready, turn, mode, net, me } = chain, [list, setList] = useState<Entry[] | null>(null), [boss, setBoss] = useState(""), [said, setSaid] = useState(""), [who, setWho] = useState(""), [busy, setBusy] = useState(false), [ask, setAsk] = useState<Entry | null>(null);
  useEffect(() => { let off = false; if (!api || !ready) { setList(null); return; } api.history().then((l) => { if (!off) setList(l); }, () => { if (!off) { setList([]); setSaid("The network wouldn’t list the past. Checking and sealing still work."); } }); api.registrar().then((r) => { if (!off) setBoss(r.toLowerCase()); }, () => {}); return () => { off = true; }; }, [api, ready, turn]);
  const run = async (f: Parameters<typeof chain.act>[0], ok: string) => { setBusy(true); setSaid(mode === "wallet" ? "Confirm it in your wallet." : ""); setSaid((await chain.act(f)) || ok); setBusy(false); };
  const cancelled = new Set((list ?? []).filter((e) => e.kind === "cancelled").map((e) => e.card)), schools = [...(list ?? [])].reverse().reduce((m, e) => (e.kind === "school" ? m.set(e.who.toLowerCase(), !!e.allowed) : m), new Map<string, boolean>()), iAmBoss = boss === me.toLowerCase();
  return (
    <section className="wrap pb-20 pt-6 lg:pt-12">
      <h1 className="big max-w-[11ch]">What the chain knows</h1><p className="lead">Fingerprints, schools and times. No names and no marks, because nothing on a public chain can ever be taken back.</p>
      <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="paper p-beige on-paper rounded-[4px] p-5 shadow-card sm:p-9"><h2 className="text-3xl">Ledger</h2>
          {!list ? <p className="mt-4" role="status">{mode === "wallet" && !api ? "Choose a contract first, with the button at the top." : "Reading the chain…"}</p> : <ol className="mt-4">{list.map((e, i) => <li key={i} className="grid min-h-[4.2rem] grid-cols-[2.6rem_1fr_auto] items-center gap-x-4 border-t border-[#c7b48f] py-2"><span className="grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: e.kind === "sealed" ? "#96305a" : e.kind === "cancelled" ? "#4b4751" : "#5a209f" }}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={e.kind === "sealed" ? "M5 13l4 4L19 7" : e.kind === "cancelled" ? "M6 6l12 12M18 6L6 18" : "M4 20V10l8-5 8 5v10M10 20v-6h4v6"} /></svg></span>
            <span className="min-w-0"><b className="block leading-snug">{e.kind === "school" ? `${chain.nameOf(e.who)} ${e.allowed ? "may seal cards" : "may no longer seal cards"}` : <>{e.kind === "sealed" ? "Sealed" : "Cancelled"} <span className="font-mono font-normal">{short(e.card!)}</span></>}</b><span className="text-soft">{e.kind !== "school" && `${chain.nameOf(e.who)}, `}block {e.block}{e.at ? `, ${when(e.at)}` : ""}</span></span>
            {e.kind === "sealed" && !cancelled.has(e.card) && (iAmBoss || e.who.toLowerCase() === me.toLowerCase()) && <button className="link" disabled={busy} onClick={() => setAsk(e)}>Cancel</button>}</li>)}</ol>}
        </div>
        <div className="paper p-purple on-dark rounded-[4px] p-6 shadow-card sm:p-8"><h2 className="text-3xl">Schools</h2><p className="mt-2 leading-relaxed">Only approved schools can seal, and only the registrar can approve one.</p>
          <ul className="mt-4">{[...(mode === "practice" ? PEOPLE.map((p) => p.who as string) : schools.keys())].map((a) => <li key={a} className="flex min-h-[3.4rem] items-center justify-between gap-4 border-t border-white/25 py-1"><span><b className="block leading-snug">{chain.nameOf(a)}</b><span>{a === boss ? "Registrar, approved" : schools.get(a) ? "Approved" : "Not approved"}</span></span>{a !== boss && <button className="link" disabled={busy || !ready} onClick={() => run((r, m) => r.setSchool(m, a as Hex, !schools.get(a)), schools.get(a) ? "Removed." : "Approved.")}>{schools.get(a) ? "Remove" : "Approve"}</button>}</li>)}</ul>
          {mode === "wallet" && api && <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (/^0x[\da-fA-F]{40}$/.test(who.trim())) void run((r, m) => r.setSchool(m, who.trim() as Hex, true), "Approved."); else setSaid("A school’s address starts with 0x and has 40 characters after it."); }}><label htmlFor="sch" className="font-semibold">School’s address</label><input id="sch" className="field mt-2" value={who} onChange={(e) => setWho(e.target.value)} placeholder="0x…" autoComplete="off" /><button className="btn mt-3" disabled={busy}>Approve</button></form>}
          <p role="status" className="mt-4 min-h-[1.6em] font-semibold text-pink">{said}</p>
        </div>
      </div>
      <p className="mt-8 text-soft">Contract {api ? net && NETS[net] ? <a className="font-mono text-ink underline underline-offset-4" href={`${NETS[net].site}/address/${api.address}`}>{short(api.address)}</a> : <span className="font-mono text-ink">{short(api.address)}</span> : "not chosen"} on {net ? NETS[net].name : "the practice chain in this browser"}.</p>
      {ask && <Dialog title="Cancel this card?" onClose={() => setAsk(null)}><p className="text-lg">Anyone who checks card <span className="font-mono">{short(ask.card!)}</span> will see that it was withdrawn. A cancelled card can’t be sealed again.</p><div className="mt-6 flex flex-wrap items-center gap-6"><button className="btn" onClick={() => { const c = ask.card!; setAsk(null); void run((r, m) => r.cancel(m, c), "Cancelled."); }}>Cancel the card</button><button className="link" onClick={() => setAsk(null)}>Keep it</button></div></Dialog>}
    </section>
  );
}
