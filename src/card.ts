import { keccak256, stringToHex, type Hex } from "viem";

export type Row = { subject: string; mark: number | null };
export type Card = { name: string; school: string; year: string; rows: Row[]; secret: string };
export const MOST_ROWS = 8;
// eslint-disable-next-line no-control-regex -- control and invisible direction characters are exactly what it removes
const tidy = (s: unknown, n: number) => String(s ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const mark = (m: unknown) => { const n = typeof m === "number" ? m : typeof m === "string" && m.trim() ? Number(m) : NaN; return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null; };
export const newSecret = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Reads a card from anywhere (a form, a file, a link) into one tidy shape, or null if it isn't one. */
export function readCard(x: unknown): Card | null {
  const c = x as Partial<Card> | null; if (!c || typeof c !== "object" || !Array.isArray(c.rows) || !/^[\da-f]{32}$/.test(String(c.secret))) return null;
  return { name: tidy(c.name, 60), school: tidy(c.school, 60), year: tidy(c.year, 20), rows: c.rows.slice(0, MOST_ROWS).map((r) => ({ subject: tidy(r?.subject, 40), mark: mark(r?.mark) })).filter((r) => r.subject || r.mark !== null), secret: c.secret! };
}
/** What still needs filling in, or an empty string when the card is ready. */
export function missing(c: Card): string { const t = readCard(c)!; return !t.name ? "Add the student’s name." : !t.school ? "Add the school’s name." : !t.rows.length ? "Add at least one subject." : t.rows.some((r) => !r.subject) ? "One of the marks has no subject." : t.rows.some((r) => r.mark === null) ? "One of the subjects has no mark." : ""; }
/**
 * The fingerprint that goes on the chain. Every letter and mark counts, always in the same order.
 * The secret number makes it impossible to find a mark by trying all hundred of them.
 */
export function fingerprint(c: Card): Hex { const t = readCard(c)!; return keccak256(stringToHex(JSON.stringify(["academic-record/1", t.name, t.school, t.year, t.rows.map((r) => [r.subject, r.mark]), t.secret]))); }
export const average = (c: Card) => { const m = c.rows.flatMap((r) => (r.mark === null ? [] : [r.mark])); return m.length ? Math.round((m.reduce((a, b) => a + b, 0) / m.length) * 10) / 10 : null; };
export const grade = (n: number | null) => (n === null ? "" : n >= 90 ? "A+" : n >= 80 ? "A" : n >= 70 ? "B" : n >= 60 ? "C" : n >= 40 ? "D" : "F");

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
/** The whole card travels in the part of the link after #, which is never sent to a server. */
export const toLink = (c: Card) => { const t = readCard(c)!; return b64(JSON.stringify([t.name, t.school, t.year, t.rows.map((r) => [r.subject, r.mark]), t.secret])); };
export function fromLink(h: string): Card | null { try { const s = atob(h.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/")), [name, school, year, rows, secret] = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)))); return readCard({ name, school, year, rows: rows.map(([subject, m]: [string, number]) => ({ subject, mark: m })), secret }); } catch { return null; } }
export const toFile = (c: Card) => JSON.stringify({ kind: "academic-record/1", ...readCard(c) }, null, 2) + "\n";
export function fromFile(s: string): Card | null { try { const j = JSON.parse(s); return j.kind === "academic-record/1" ? readCard(j) : null; } catch { return null; } }

export const sample = (): Card => ({ name: "Meera Iyer", school: "Riverside School", year: "2025 to 2026", rows: [{ subject: "Mathematics", mark: 78 }, { subject: "Physics", mark: 84 }, { subject: "Hindi", mark: 91 }, { subject: "History", mark: 67 }, { subject: "Computer science", mark: 95 }], secret: newSecret() });
