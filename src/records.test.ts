// @vitest-environment node
import { execFileSync } from "node:child_process";
import { beforeEach, describe, expect, it } from "vitest";
import { average, fingerprint, fromFile, fromLink, missing, newSecret, readCard, sample, toFile, toLink } from "./card";
import { practiceNode, type Provider, type Tx } from "./chain/node";
import { deploy, explain, isRecords, records, type Records } from "./chain/records";

const [reg, school, stranger] = [1, 2, 3].map((n) => `0x${String(n).repeat(40)}` as const);
let node: Provider & { txs: Tx[] }, r: Records; const why = (p: Promise<unknown>) => p.then(() => "nothing went wrong", explain);
beforeEach(async () => { node = await practiceNode([reg, school, stranger]); r = records(node, (await deploy(node, reg)).address); });
describe("the contract", () => {
  it("matches the Solidity in this repository", () => expect(execFileSync("node", ["scripts/compile.mjs", "--check"]).toString()).toMatch(/up to date/));
  it("seals a card and remembers who and when", async () => { const f = fingerprint(sample()), t = Math.floor(Date.now() / 1000); expect(await r.check(f)).toBeNull(); await r.seal(reg, f); const s = await r.check(f); expect(s?.school.toLowerCase()).toBe(reg); expect(s!.sealedAt).toBeGreaterThanOrEqual(t); expect(s!.cancelledAt).toBe(0); });
  it("refuses anyone who isn't an approved school", async () => { const f = fingerprint(sample()); expect(await why(r.seal(stranger, f))).toMatch(/isn’t an approved school/); expect(await r.check(f)).toBeNull(); });
  it("only lets the registrar choose schools", async () => { const f = fingerprint(sample()); expect(await why(r.setSchool(stranger, stranger, true))).toMatch(/Only the registrar/); await r.setSchool(reg, school, true); await r.seal(school, f); await r.setSchool(reg, school, false); expect(await why(r.seal(school, fingerprint(sample())))).toMatch(/isn’t an approved/); expect((await r.check(f))?.cancelledAt).toBe(0); });
  it("won't seal twice, or seal nothing", async () => { const f = fingerprint(sample()); await r.seal(reg, f); expect(await why(r.seal(reg, f))).toMatch(/already sealed/); expect(await why(r.seal(reg, `0x${"0".repeat(64)}`))).toMatch(/no card/); });
  it("lets only the school or the registrar cancel, once", async () => { const a = fingerprint(sample()), b = fingerprint(sample()); await r.setSchool(reg, school, true); await r.seal(school, a); await r.seal(reg, b); expect(await why(r.cancel(stranger, a))).toMatch(/Only the school/); expect(await why(r.cancel(school, b))).toMatch(/Only the school/); await r.cancel(reg, a); expect((await r.check(a))!.cancelledAt).toBeGreaterThan(0); expect(await why(r.cancel(school, a))).toMatch(/already cancelled/); expect(await why(r.cancel(reg, fingerprint(sample())))).toMatch(/never sealed/); expect(await why(r.seal(school, a))).toMatch(/already sealed/); });
  it("lists what happened, newest first", async () => { const f = fingerprint(sample()); await r.seal(reg, f); await r.cancel(reg, f); const h = await r.history(); expect(h.map((x) => x.kind)).toEqual(["cancelled", "sealed", "school"]); expect(h[0].card).toBe(f); expect(h[0].at).toBeGreaterThan(1.7e9); });
  it("never puts a name or a mark on the chain", async () => { const c = sample(); await r.seal(reg, fingerprint(c)); const hex = JSON.stringify(node.txs); for (const s of [c.name, c.school, c.secret, "Mathematics"]) expect(hex).not.toContain(Buffer.from(s).toString("hex")); });
  it("comes back the same after a reload", async () => { const f = fingerprint(sample()); await r.seal(reg, f); const again = records(await practiceNode([reg, school, stranger], JSON.parse(JSON.stringify(node.txs))), r.address); expect(await again.check(f)).toEqual(await r.check(f)); expect(await isRecords(node, r.address)).toBe(true); expect(await isRecords(node, stranger)).toBe(false); expect(await isRecords(node, "0x12")).toBe(false); });
});
describe("the card", () => {
  const c = { ...sample(), secret: "0".repeat(32) };
  it("changes its fingerprint when anything changes", () => { const all = [c, { ...c, name: "Meera Iyar" }, { ...c, year: "2024" }, { ...c, secret: "1".repeat(32) }, { ...c, rows: c.rows.map((x, i) => (i ? x : { ...x, mark: 79 })) }, { ...c, rows: [...c.rows].reverse() }, { ...c, rows: c.rows.slice(1) }]; expect(new Set(all.map(fingerprint)).size).toBe(all.length); });
  it("ignores stray spaces and different ways to type the same letter", () => { expect(fingerprint({ ...c, name: "  Meera   Iyer " })).toBe(fingerprint(c)); expect(fingerprint({ ...c, name: "Rene\u0301" })).toBe(fingerprint({ ...c, name: "Ren\u00e9" })); });
  it("can't be confused by moving text between boxes", () => expect(fingerprint({ ...c, name: 'A","B', school: "C" })).not.toBe(fingerprint({ ...c, name: "A", school: 'B","C' })));
  it("survives a link and a file", () => { const x = { ...c, name: "मीरा अय्यर 🎓" }; expect(fingerprint(fromLink(`#${toLink(x)}`)!)).toBe(fingerprint(x)); expect(fingerprint(fromFile(toFile(x))!)).toBe(fingerprint(x)); });
  it("turns away things that aren't cards", () => { for (const s of ["", "{}", "[1]", "null", '{"kind":"academic-record/1","rows":3}', "not json"]) { expect(fromFile(s)).toBeNull(); expect(fromLink(s)).toBeNull(); } expect(readCard({ rows: [], secret: "short" })).toBeNull(); });
  it("keeps marks sensible and says what's missing", () => { const x = readCard({ ...c, rows: [{ subject: "A", mark: 400 }, { subject: "B", mark: -3 }, { subject: "C", mark: "61.6" }, { subject: "", mark: null }] })!; expect(x.rows.map((y) => y.mark)).toEqual([100, 0, 62]); expect(average(x)).toBe(54); expect(missing(c)).toBe(""); expect(missing({ ...c, name: " " })).toMatch(/name/); expect(missing({ ...c, rows: [{ subject: "A", mark: null }] })).toMatch(/no mark/); expect(newSecret()).toMatch(/^[\da-f]{32}$/); });
});
