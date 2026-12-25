/** A wax seal: whole, cracked in two, or cancelled. The edge is uneven because wax is. */
export type SealState = "none" | "whole" | "cracked" | "cancelled";
const N = 26, edge = (() => { const p = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, r = 88 + Math.sin(i * 2.7) * 4.5 + Math.cos(i * 1.3) * 4 + (i % 9 === 4 ? 7 : 0); return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; }); let d = `M${p[0]}`; for (let i = 0; i < N; i++) { const [a, b, c, e] = [-1, 0, 1, 2].map((k) => p[(i + k + N) % N]); d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((n) => n.toFixed(1)).join(" ")}`; } return `${d}Z`; })();
const CRACK = [[92, -10], [104, 28], [84, 58], [108, 88], [90, 116], [112, 146], [96, 176], [106, 212]];
export function Seal({ state, letter, className = "" }: { state: SealState; letter: string; className?: string }) {
  if (state === "none") return <svg viewBox="0 0 200 200" className={className} aria-hidden="true"><circle cx="100" cy="100" r="82" fill="none" stroke="#8b7652" strokeWidth="2.5" strokeDasharray="7 9" strokeLinecap="round" /></svg>;
  const dead = state === "cancelled", [a, b, c] = dead ? ["#a29aa8", "#6a6271", "#453f4b"] : ["#e0608f", "#a62e60", "#651537"], id = dead ? "d" : "w";
  const wax = <g><path d={edge} fill={`url(#wax-${id})`} /><circle cx="100" cy="100" r="66" fill={`url(#dip-${id})`} /><circle cx="100" cy="100" r="66" fill="none" stroke={c} strokeOpacity=".75" strokeWidth="3" /><path d="M42 131a66 66 0 0 0 116 0" fill="none" stroke={a} strokeWidth="3" /><circle cx="100" cy="100" r="55" fill="none" stroke={c} strokeOpacity=".5" strokeWidth="2" strokeDasharray="1.5 6" strokeLinecap="round" /><path d="M28 78C34 50 54 30 82 23" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" /><text x="100" y="128" textAnchor="middle" fontFamily="Young Serif, serif" fontSize="80" fill={c} fillOpacity=".85">{letter}</text><text x="101.500" y="130" textAnchor="middle" fontFamily="Young Serif, serif" fontSize="80" fill="none" stroke={a} strokeOpacity=".65" strokeWidth="1.200">{letter}</text></g>;
  const side = (left: boolean) => `M${left ? "-20 -20" : "220 -20"}L${CRACK.map((p) => p.join(" ")).join("L")}L${left ? "-20 220" : "220 220"}Z`;
  return (
    <svg viewBox="0 0 200 200" className={`seal ${state} ${className}`} aria-hidden="true" overflow="visible">
      <defs><radialGradient id={`wax-${id}`} cx=".34" cy=".26" r=".95"><stop stopColor={a} /><stop offset=".45" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient><radialGradient id={`dip-${id}`} cx=".66" cy=".74" r=".95"><stop stopColor={a} stopOpacity=".9" /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient><clipPath id="left"><path d={side(true)} /></clipPath><clipPath id="right"><path d={side(false)} /></clipPath></defs>
      {state === "cracked" ? <><g className="half l"><g clipPath="url(#left)">{wax}</g></g><g className="half r"><g clipPath="url(#right)">{wax}</g></g><g fill={b} className="crumbs"><path d="M100 196l7 3-4 7-7-4ZM118 204l5 1-1 5-6-1ZM88 208l4 0 1 4-5 1Z" /></g></> : wax}
      {dead && <path d="M34 150L166 50" stroke="#1d1420" strokeWidth="11" strokeLinecap="round" />}
    </svg>
  );
}
