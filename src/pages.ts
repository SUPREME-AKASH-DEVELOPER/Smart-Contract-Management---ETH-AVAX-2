export const SITE = "";
export const PAGES: Record<string, { title: string; description: string; hidden?: boolean }> = {
  "/": { title: "Academic Records: a report card that can't be quietly changed", description: "Fill in a report card, press a wax seal onto it, then change one mark and watch the seal crack. A smart contract keeps the proof and never the names." },
  "/check": { title: "Check a report card | Academic Records", description: "Open a sealed report card and find out if it's the one the school issued, if it was changed, or if it was cancelled." },
  "/chain": { title: "What the chain knows | Academic Records", description: "Every seal and cancellation the contract has recorded, and the schools that are allowed to make them. No names, no marks." },
};
