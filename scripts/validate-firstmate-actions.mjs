import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const file=process.argv[2];
if(!file)throw new Error("Usage: node scripts/validate-firstmate-actions.mjs PERSONAL_CONFIG_JSON");
const config=JSON.parse(readFileSync(resolve(file),"utf8"));
if(!config.firstmate?.machine||!config.firstmate?.home?.startsWith("/"))throw new Error("An explicit remote Firstmate source is required");
// The selected installation supplies tools/code only. All writes occur under a
// newly created remote TemporaryDirectory; no existing task is answered.
const result=spawnSync("hc",["exec","--on",config.firstmate.machine,"python3","-c",
  readFileSync(join(root,"tests/firstmate_actions_contract.py"),"utf8"),
  readFileSync(join(root,"src/firstmate_actions.py"),"utf8"),config.firstmate.home],
  {encoding:"utf8",timeout:120000,maxBuffer:2*1024*1024,windowsHide:true});
if(result.error)throw result.error;
if(result.status!==0)throw new Error(result.stderr||"Isolated action contract failed");
const proof=JSON.parse(result.stdout);
for(const key of ["close","release","stale_token_rejected","away_release_refused","isolated_home"])
  if(proof[key]!==true)throw new Error("Contract proof incomplete: "+key);
mkdirSync(join(root,".local"),{recursive:true});
writeFileSync(join(root,".local/decision-contract-proof.json"),JSON.stringify(proof,null,2));
console.log("Isolated upstream captain-hold close/release, stale token and away refusal passed.");
