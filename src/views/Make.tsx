import { useEffect, useMemo, useState } from "react";
import { fileName, save } from "../save";
import { fingerprint, missing, readCard, sample, toFile, toLink, type Card } from "../card";
import { short, useChain } from "../chain/useChain";
import type { State } from "../chain/records";
import { ReportCard } from "../ReportCard";
import type { SealState } from "../Seal";

const KEY = "records:draft"; type Draft = { card: Card; sealed: Card | null };
const FIRST: Card = { ...sample(), secret: "0".repeat(32) };
export default function Make() {
  const chain = useChain(), [draft, setDraft] = useState<Draft>({ card: FIRST, sealed: null }), [on, setOn] = useState<{ fp: string; state: State } | null>(null), [busy, setBusy] = useState(false), [said, setSaid] = useState("");
  useEffect(() => { let d: Draft | null = null; try { const j = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (j && readCard(j.card)) d = { card: j.card, sealed: j.sealed && readCard(j.sealed) }; } catch { /* start fresh */ } setDraft(d ?? { card: sample(), sealed: null }); }, []);
  const put = (d: Draft) => { setDraft(d); setSaid(""); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* not kept */ } };
  const { card, sealed } = draft, fp = useMemo(() => fingerprint(card), [card]), { api, turn, ready } = chain;
  useEffect(() => { let off = false; if (api && ready) api.check(fp).then((state) => { if (!off) setOn({ fp, state }); }, () => { if (!off) setOn(null); }); return () => { off = true; }; }, [api, ready, fp, turn]);
  const now = on?.fp === fp ? on.state : undefined, was = sealed ? fingerprint(sealed) : "", changed = !!sealed && was !== fp;
  const state: SealState = changed ? "cracked" : now?.cancelledAt ? "cancelled" : now || (sealed && now === undefined) ? "whole" : "none";
  const seal = async () => { const need = missing(card); if (need) return setSaid(need); setBusy(true); setSaid(chain.mode === "wallet" ? "Confirm it in your wallet." : ""); const why = await chain.act((r, me) => r.seal(me, fp)); setBusy(false); if (why) setSaid(why); else put({ card, sealed: readCard(card) }); };
  const copy = async () => { try { await navigator.clipboard.writeText(`${location.origin}/check#${toLink(card)}`); setSaid("Copied. The link holds the whole card, so only send it to people who may see it."); } catch { setSaid("Your browser didn’t allow copying. Download the card instead."); } };
  return (
    <section className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-x-16 pb-24 pt-6 lg:grid-cols-[1fr_minmax(0,40rem)] lg:grid-rows-[auto_1fr] lg:pt-12">
      <h1 className="big mb-9 lg:mb-0">A report card nobody can quietly change</h1>
      <div className="order-3 mt-16 lg:order-none lg:mt-0">
        <div aria-live="polite">
          {state === "none" && <><p className="lead">Fill in the card and press the seal onto it. The chain keeps a fingerprint of the card, not the name or the marks.</p><button className="btn mt-7" onClick={seal} disabled={busy || !ready}>{busy ? "Sealing…" : ready ? "Seal this card" : "Warming the wax…"}</button><p className="mt-3 text-soft">Sealing as {chain.nameOf(chain.me)}.</p></>}
          {state === "whole" && <><p className="lead"><b className="text-ink">Sealed{now ? ` by ${chain.nameOf(now.school)}` : ""}.</b> Now try to cheat: change any mark on the card.</p><div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2"><button className="btn" onClick={() => save(`${fileName(card.name)}-report-card.json`, toFile(card))}>Download the card</button><button className="link" onClick={copy}>Copy a link to it</button><button className="link" onClick={() => put({ card: { ...sample(), school: card.school, year: card.year }, sealed: null })}>Make another</button></div></>}
          {state === "cracked" && <><p className="lead"><b className="text-ink">The seal is broken.</b> This card isn’t the one that was sealed, and the contract has never seen this version.</p><div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2"><button className="btn" onClick={() => put({ card: sealed!, sealed })}>Put it back</button><button className="link" onClick={() => put({ card: { ...card, secret: sample().secret }, sealed: null })}>Make it a new card</button></div></>}
          {state === "cancelled" && <><p className="lead"><b className="text-ink">Cancelled.</b> The card is genuine, but the school has withdrawn it.</p><button className="btn mt-7" onClick={() => put({ card: { ...card, secret: sample().secret }, sealed: null })}>Make a corrected card</button></>}
          <p className="mt-4 max-w-[44ch] font-semibold text-pink">{said || chain.trouble}</p>
        </div>
        <dl className="mt-6 text-soft"><dt>Fingerprint of the card as it is now</dt><dd className="font-mono text-ink">{short(fp)}</dd></dl>
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1"><ReportCard card={card} seal={state} onChange={(c) => put({ card: c, sealed })} /></div>
    </section>
  );
}
