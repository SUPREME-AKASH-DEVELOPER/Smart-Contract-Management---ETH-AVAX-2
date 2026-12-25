// Compiles the contract into src/chain/contract.ts. With --check it only says whether that file is up to date.
import { readFile, writeFile } from "node:fs/promises";
import solc from "solc";
const name = "AcademicRecords", out = "src/chain/contract.ts";
export async function compile() {
  const source = await readFile(`contracts/${name}.sol`, "utf8");
  const r = JSON.parse(solc.compile(JSON.stringify({ language: "Solidity", sources: { [name]: { content: source } }, settings: { evmVersion: "shanghai", optimizer: { enabled: true, runs: 500 }, metadata: { bytecodeHash: "none" }, outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } } })));
  for (const e of r.errors ?? []) console.error(e.formattedMessage); if (r.errors?.some((e) => e.severity === "error")) process.exit(1);
  const c = r.contracts[name][name]; return `// Written by npm run compile. Don't edit it by hand.\nexport const abi = ${JSON.stringify(c.abi)} as const;\nexport const bytecode = "0x${c.evm.bytecode.object}" as const;\n`;
}
if (process.argv[1]?.endsWith("compile.mjs")) {
  const code = await compile();
  if (process.argv.includes("--check")) { if ((await readFile(out, "utf8")) !== code) { console.error("src/chain/contract.ts is out of date. Run npm run compile."); process.exit(1); } console.log("The compiled contract is up to date."); }
  else { await writeFile(out, code); console.log(`Wrote ${out}, ${code.length} characters`); }
}
