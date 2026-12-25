import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { fingerprint, fromFile, fromLink, toLink, type Card } from "../card";
import type { State } from "../chain/records";
import { short, useChain } from "../chain/useChain";
import { ReportCard } from "../ReportCard";

const day = (s: number) => new Date(s * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export default function Check() {
  const { hash } = useLocation(), go = useNavigate(), chain = useChain(), { api, ready, turn } = chain, [card, setCard] = useState<Card | null>(null), [state, setState] = useState<State | undefined>(undefined), [said, setSaid] = useState(""), [over, setOver] = useState(false), pick = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!hash) { setCard(null); return; } const c = fromLink(hash); setCard(c); setSaid(c ? "" : "That link doesn’t hold a whole card. Part of it may be missing."); }, [hash]);
  useEffect(() => { let off = false; setState(undefined); if (card && api && ready) api.check(fingerprint(card)).then((s) => { if (!off) setState(s); }, () => { if (!off) setSaid("The chain didn’t answer. Try again in a moment."); }); return () => { off = true; }; }, [card, api, ready, turn]);
  const take = async (f?: File) => { if (!f) return; const c = f.size < 50_000 ? fromFile(await f.text()) : null; if (!c) { setSaid("That isn’t a report card from this site. Choose the .json file you were given."); return; } setSaid(""); go({ pathname: "/check", hash: toLink(c) }); };
  const input = <input ref={pick} type="file" accept=".json,application/json" className="hidden" tabIndex={-1} aria-hidden="true" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />;
  if (!card) return (
    <section className="wrap grid flex-1 grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-10 pb-20 pt-6 lg:grid-cols-[1fr_minmax(0,38rem)]">
      <div><h1 className="big">Is this card real?</h1><p className="lead">Open the file or the link the school gave you. The card never leaves your device. Only its fingerprint is looked up.</p><p role="status" className="mt-4 font-semibold text-pink">{said}</p></div>
      <div className={`paper p-purple on-dark grid min-h-[21rem] place-items-center rounded-[6px] p-8 text-center shadow-card transition-transform ${over ? "scale-[1.02]" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
        <div className="grid h-full w-full place-content-center justify-items-center gap-5 rounded-[4px] border-2 border-dashed border-white/45 p-6"><p className="font-serif text-[1.9rem] leading-tight">Drop a card here</p><button className="btn" onClick={() => pick.current?.click()}>Choose a file</button>{input}</div>
      </div>
    </section>);
  const v = state === undefined ? null : !state ? { t: "Not the sealed card", s: "none" as const } : state.cancelledAt ? { t: "Real, but cancelled", s: "cancelled" as const } : { t: "This card is real", s: "whole" as const };
  return (
    <section className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-x-16 gap-y-14 pb-24 pt-6 lg:grid-cols-[1fr_minmax(0,40rem)] lg:pt-12">
      <div aria-live="polite">
        <h1 className="big">{v ? v.t : "Looking it up…"}</h1>
        {state && !state.cancelledAt && <p className="lead">{chain.nameOf(state.school)} sealed exactly this card on {day(state.sealedAt)}. Nothing on it has changed since.</p>}
        {state && !!state.cancelledAt && <p className="lead">{chain.nameOf(state.school)} sealed this card on {day(state.sealedAt)} and it was withdrawn on {day(state.cancelledAt)}. Ask the school for the new one.</p>}
        {state === null && <p className="lead">Either something on it was changed after sealing, or it was never sealed on this chain. The contract can’t tell which.{chain.mode === "practice" && " The practice chain is only in your own browser, so cards sealed on another computer won’t be found here."}</p>}
        <p className="mt-4 text-soft">Fingerprint <span className="font-mono text-ink">{short(fingerprint(card))}</span></p>
        <button className="btn mt-7" onClick={() => pick.current?.click()}>Check another</button>{input}<p role="status" className="mt-4 font-semibold text-pink">{said}</p>
      </div>
      <ReportCard card={card} seal={v?.s === "none" ? "cracked" : (v?.s ?? "none")} />
    </section>
  );
}
