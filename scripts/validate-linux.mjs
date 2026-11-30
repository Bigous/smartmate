import { readFileSync, writeFileSync } from "node:fs";
import { call } from "./lab.mjs";

const fixture = JSON.parse(readFileSync(".local/fixture.json", "utf8"));
const files = call("git", ["ls-files", "--cached", "--others", "--exclude-standard"]).split(/\r?\n/).filter(Boolean);
if (files.some(file => file.startsWith(".local/") || file === "config.local.json" || file.endsWith("gpui-kit.d.ts"))) {
  throw new Error("Private/generated file in source package");
}
writeFileSync(".local/source-files.txt", files.join("\n") + "\n");
call("tar", ["-cf", ".local/source-validation.tar", "-T", ".local/source-files.txt"]);
const directory = fixture.root + "/source-validation-" + Date.now();
const unpack = "import io,sys,tarfile,pathlib; p=pathlib.Path(sys.argv[1]); p.mkdir(); tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read())).extractall(p,filter='data')";
call("hc", ["exec", "-i", "--on", "smartmate-validation", "python3", "-c", unpack, directory],
  { input: readFileSync(".local/source-validation.tar") });
const inventory = JSON.parse(readFileSync(".local/executor-inventory.json", "utf8"));
const node = inventory.processes.find(process => process.executable.endsWith("/bin/node"))?.executable;
if (!node) throw new Error("No inventoried Linux Node executable");
call("hc", ["exec", "--on", "smartmate-validation", "--cwd", directory, node, "scripts/build.mjs"]);
const output = call("hc", ["exec", "--on", "smartmate-validation", "--cwd", directory, node, "--test",
  "tests/target.test.js", "tests/board.test.js", "tests/install.test.js", "tests/launch.test.js", "tests/layout.test.js"], { timeout: 30000 });
writeFileSync(".local/linux-unit-tests.txt", output);
console.log(output.split("\n").filter(line => /^# (tests|pass|fail|duration)/.test(line)).join("\n"));
