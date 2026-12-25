import { useState, type ReactNode } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { ChainProvider, NETS, PEOPLE, useChain } from "./chain/useChain";
import { Dialog, Meta } from "./ui";
import Check from "./views/Check";
import Ledger from "./views/Ledger";
import Make from "./views/Make";

function Switch() {
  const c = useChain(), [open, setOpen] = useState(false), [said, setSaid] = useState(""), [busy, setBusy] = useState(false), [at, setAt] = useState("");
  const go = async (f: () => Promise<string | void>, close = false) => { setBusy(true); setSaid(""); const why = await f(); setBusy(false); if (why) setSaid(why); else if (close) setOpen(false); };
  return <>
    <button className="chip" onClick={() => { setSaid(""); setOpen(true); }}><span className="h-2.5 w-2.5 rounded-full bg-iris" />{c.net ? NETS[c.net].name : "Practice chain"}<span className="hidden text-soft sm:inline">{c.nameOf(c.me)}</span></button>
    {open && <Dialog title={c.mode === "practice" ? "The practice chain" : NETS[c.net!].name} onClose={() => setOpen(false)}>
      {c.mode === "practice" ? <><p className="text-lg">This is the real contract, running in an Ethereum virtual machine inside this tab. It’s free, and only this browser can see it.</p>
        <fieldset className="mt-5"><legend className="font-bold">Seal cards as</legend>{PEOPLE.map((p, i) => <label key={p.who} className="flex min-h-[3.2rem] cursor-pointer items-center gap-3 border-b border-rule"><input type="radio" name="me" className="h-5 w-5 accent-[#5a209f]" checked={c.me === p.who} onChange={() => c.setMe(p.who)} /><span><b>{p.name}</b> <span className="text-soft">{["the registrar", "another school", "tries it without permission"][i]}</span></span></label>)}</fieldset>
        <h3 className="mt-7 font-serif text-xl">Use a test network</h3><p className="mt-1">With a wallet on Sepolia or Avalanche Fuji, other people can check your cards. Test coins are free.</p><div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2"><button className="btn" disabled={busy} onClick={() => go(c.connect)}>Connect a wallet</button><button className="link" disabled={busy} onClick={() => go(c.wipe, true)}>Empty the practice chain</button></div></>
        : <>{c.api ? <p className="text-lg">You’re connected, and the app is using a contract on this network.</p> : <><p className="text-lg">You’re connected. Now put your own copy of the contract on this network, or use one that’s already there.</p><button className="btn mt-5" disabled={busy} onClick={() => go(c.found, true)}>{busy ? "Waiting…" : "Create my contract"}</button><form className="mt-6" onSubmit={(e) => { e.preventDefault(); void go(() => c.use(at), true); }}><label htmlFor="at" className="font-bold">Contract address</label><input id="at" className="field mt-2" value={at} onChange={(e) => setAt(e.target.value)} placeholder="0x…" autoComplete="off" /><button className="link mt-2" disabled={busy}>Use this contract</button></form></>}<button className="link mt-4" onClick={() => go(c.practise, true)}>Back to the practice chain</button></>}
      <p role="status" className="mt-4 font-semibold text-rose">{said}</p>
    </Dialog>}
  </>;
}
const item = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-11 items-center font-semibold underline-offset-8 hover:underline ${isActive ? "underline decoration-pink decoration-2" : ""}`;
const Shell = ({ children }: { children: ReactNode }) => (
  <div className="paper p-table flex min-h-screen flex-col" style={{ backgroundSize: "60rem auto, 100% 100%" }}>
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-pink focus:px-4 focus:py-2 focus:text-night">Skip to content</a>
    <header className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4"><Link to="/" className="flex min-h-11 items-center gap-2.5 font-serif text-[1.3rem]"><img src="/icon.svg" alt="" width="36" height="36" className="h-9 w-9" />Academic Records</Link><nav aria-label="Main" className="order-3 flex w-full gap-x-6 sm:order-none sm:ml-auto sm:w-auto"><NavLink to="/" end className={item}>Make a card</NavLink><NavLink to="/check" className={item}>Check one</NavLink><NavLink to="/chain" className={item}>The chain</NavLink></nav><Switch /></header>
    <main id="main" className="flex flex-1 flex-col">{children}</main>
    <footer className="wrap flex flex-wrap justify-between gap-x-8 gap-y-2 py-7 text-soft"><p>A learning project, not a replacement for a school’s own records.</p><p>Made by <a className="font-semibold text-ink underline underline-offset-4" href="https://akash-portfolio-ashy.vercel.app/">Akash Lakhwan</a>. Code on <a className="font-semibold text-ink underline underline-offset-4" href="https://github.com/SUPREME-AKASH-DEVELOPER/Smart-Contract-Management---ETH-AVAX-2">GitHub</a>.</p></footer>
  </div>
);
const Lost = () => <section className="wrap grid flex-1 place-content-center justify-items-start gap-5 py-20"><h1 className="big">No such record</h1><p className="text-xl text-soft">There’s no page at this address.</p><Link className="btn" to="/">Make a card</Link></section>;
export const Pages = () => <ChainProvider><Shell><Meta /><Routes><Route path="/" element={<Make />} /><Route path="/check" element={<Check />} /><Route path="/chain" element={<Ledger />} /><Route path="*" element={<Lost />} /></Routes></Shell></ChainProvider>;
