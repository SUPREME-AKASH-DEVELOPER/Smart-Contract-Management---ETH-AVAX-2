import type { ReactNode } from "react";
import { average, grade, MOST_ROWS, type Card } from "./card";
import { Seal, type SealState } from "./Seal";

/** The card itself. With onChange it's a form; without, it's a printed card. */
export function ReportCard({ card, onChange, seal, children }: { card: Card; onChange?: (c: Card) => void; seal: SealState; children?: ReactNode }) {
  const avg = average(card), rows = card.rows, set = (p: Partial<Card>) => onChange?.({ ...card, ...p }), row = (i: number, p: Partial<Card["rows"][0]>) => set({ rows: rows.map((r, k) => (k === i ? { ...r, ...p } : r)) });
  const text = (label: string, value: string, key: "name" | "school" | "year", cls: string, max: number) => onChange ? <input aria-label={label} placeholder={label} className={`write ${cls}`} value={value} maxLength={max} onChange={(e) => set({ [key]: e.target.value })} autoComplete="off" /> : <p className={cls}>{value}</p>;
  return (
    <div className="relative mx-auto w-full max-w-[38rem]">
      <div className="paper p-plum absolute inset-0 rotate-[2.2deg] rounded-[5px] shadow-card" /><div className="paper p-purple absolute inset-0 -rotate-[1.4deg] rounded-[5px] shadow-card" />
      <article aria-label="Report card" className="paper p-beige on-paper relative rounded-[4px] p-5 pb-8 shadow-card sm:p-9 sm:pb-10">
        <div className="absolute inset-2.5 rounded-[3px] border-2 border-[#a78d63]/60 sm:inset-3.5" aria-hidden="true" />
        <div className="relative">
          {text("School", card.school, "school", "text-center font-serif text-[1.45rem] leading-tight sm:text-[1.9rem]", 60)}
          <div className="mt-1 flex items-center justify-center gap-2 text-lg"><span>Report card,</span>{onChange ? <input aria-label="School year" placeholder="year" className="write w-[8.6rem] font-semibold" value={card.year} maxLength={20} onChange={(e) => set({ year: e.target.value })} autoComplete="off" /> : <b className="font-semibold">{card.year || "no year"}</b>}</div>
          <div className="mt-5 border-b-2 border-[#a78d63] pb-1">{text("Student’s name", card.name, "name", "font-hand text-[1.75rem] leading-snug text-violet sm:text-[2.1rem]", 60)}</div>
          <table className="mt-3 w-full table-fixed"><colgroup><col /><col className="w-[4.4rem]" />{onChange && <col className="w-9" />}</colgroup><caption className="sr-only">Marks out of 100</caption><thead className="sr-only"><tr><th>Subject</th><th>Mark</th>{onChange && <th>Remove</th>}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-[#c7b48f]"><td className="w-full py-0.5">{onChange ? <input aria-label={`Subject ${i + 1}`} placeholder="Subject" className="write text-lg" value={r.subject} maxLength={40} onChange={(e) => row(i, { subject: e.target.value })} autoComplete="off" /> : <span className="flex min-h-11 items-center text-lg">{r.subject}</span>}</td>
              <td className="py-0.5">{onChange ? <input aria-label={`Mark for ${r.subject || `subject ${i + 1}`}`} inputMode="numeric" className="write w-[4.2rem] text-right font-hand text-[1.7rem] text-rose" value={r.mark ?? ""} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 3); row(i, { mark: v ? Math.min(100, Number(v)) : null }); }} autoComplete="off" /> : <span className="block w-[4.2rem] text-right font-hand text-[1.7rem] leading-none text-rose">{r.mark}</span>}</td>
              {onChange && <td><button type="button" className="grid h-11 w-9 place-items-center text-[#6d5a45] hover:text-rose disabled:opacity-0" disabled={rows.length < 2} aria-label={`Remove ${r.subject || `subject ${i + 1}`}`} onClick={() => set({ rows: rows.filter((_, k) => k !== i) })}><svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button></td>}</tr>)}</tbody>
          </table>
          <div className="mt-2 flex min-h-11 items-center">{onChange && rows.length < MOST_ROWS && <button type="button" className="link" onClick={() => set({ rows: [...rows, { subject: "", mark: null }] })}>Add a subject</button>}</div>
          <div className="mt-3 flex items-end justify-between gap-2 sm:gap-4">
            <div><p className="text-lg">Average</p><p className="flex items-baseline gap-2.5 font-hand sm:gap-4 text-rose"><span className="text-[3.2rem] leading-[1.05]">{avg ?? "–"}</span><span className="ringed text-[2rem] leading-none">{grade(avg) || "–"}</span></p></div>
            <div className="relative -mb-14 -mr-3 w-[min(9.5rem,38vw)] shrink-0 sm:-mb-[4.5rem] sm:-mr-14 sm:w-[12.5rem]">{seal !== "none" && <svg viewBox="0 0 200 270" className="absolute inset-x-0 top-[22%] w-full" aria-hidden="true"><path d="M62 60L34 250l30-20 22 28 24-190Z" fill="#5a209f" /><path d="M138 60l32 184-30-16-20 28-26-190Z" fill="#7a35c9" /></svg>}<Seal state={seal} letter={(card.school.trim()[0] ?? "A").toUpperCase()} className="relative w-full" /></div>
          </div>
          {children}
        </div>
      </article>
    </div>
  );
}
