import { spawn } from "node:child_process";

const [command, ...args] = process.argv.slice(2);
if (!command || (process.platform === "win32" && /\.(cmd|bat)$/i.test(command))) {
  throw new Error("Configure a native executable launcher, not a Windows batch file");
}
const environment = { ...process.env };
delete environment.ELECTRON_RUN_AS_NODE;
delete environment.VSCODE_DEV;
// The editor is a separate interactive application, not a timed Core exec child.
const child = spawn(command, args, { detached: true, stdio: "ignore", windowsHide: false, env: environment });
await new Promise((resolve, reject) => { child.once("spawn", resolve); child.once("error", reject); });
child.unref();
console.log(JSON.stringify({ requested: true }));
