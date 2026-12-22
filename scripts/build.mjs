import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPixelArt } from "./build-pixel-art.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export function build() {
  buildPixelArt();
  for(const mod of ["smart-mate-files","smart-mate-chrome"]){
    writeFileSync(join(root,"mods",mod,"LICENSE-APACHE-2.0.txt"),readFileSync(join(root,"licenses/Apache-2.0.txt")));
    writeFileSync(join(root,"mods",mod,"LICENSE-LUCIDE-FEATHER.txt"),readFileSync(join(root,"licenses/Lucide-Feather.txt")));
    writeFileSync(join(root,"mods",mod,"NOTICE.md"),readFileSync(join(root,"licenses/herdr-module-notice.md")));
  }
  const source = "// Generated from src/context.js by scripts/build.mjs.\n" + readFileSync(join(root, "src/context.js"), "utf8");
  for (const mod of ["smart-mate-context", "smart-mate-tools", "smart-mate-chrome", "smart-mate-board", "smart-mate-terminal-links"]) {
    mkdirSync(join(root,"mods",mod),{recursive:true});
    writeFileSync(join(root, "mods", mod, "target.js"), source);
    if (mod !== "smart-mate-terminal-links")
      writeFileSync(join(root, "mods", mod, "launch-code.mjs"), readFileSync(join(root, "src/launch-code.mjs")));
  }
  for(const mod of ["smart-mate-fleet","smart-mate-board"]) {
    writeFileSync(join(root,"mods",mod,"sprites.js"),"// Generated from src/sprites.js.\n"+readFileSync(join(root,"src/sprites.js"),"utf8"));
  }
  for(const mod of ["smart-mate-context","smart-mate-board"]) {
    writeFileSync(join(root,"mods",mod,"snapshot.py"),"# Generated from src/firstmate_snapshot.py.\n"+readFileSync(join(root,"src/firstmate_snapshot.py"),"utf8"));
  }
  writeFileSync(join(root,"mods/smart-mate-context/fleet.py"),"# Generated from src/firstmate_fleet.py.\n"+readFileSync(join(root,"src/firstmate_fleet.py"),"utf8"));
  const tasks="// Generated from src/tasks.js by scripts/build.mjs.\n"+readFileSync(join(root,"src/tasks.js"),"utf8");
  for(const [mod,name] of [["smart-mate-board","model.js"],["smart-mate-chrome","tasks.js"],["smart-mate-context","tasks.js"],["smart-mate-tools","tasks.js"]])
    writeFileSync(join(root,"mods",mod,name),tasks);
  writeFileSync(join(root,"mods/smart-mate-board/actions.py"),"# Generated from src/firstmate_actions.py.\n"+readFileSync(join(root,"src/firstmate_actions.py"),"utf8"));
  for(const mod of ["smart-mate-file-menu","smart-mate-preview"])
    writeFileSync(join(root,"mods",mod,"launch-code.mjs"),readFileSync(join(root,"src/launch-code.mjs")));
  const previewDock = "// Generated from src/preview-dock.js by scripts/build.mjs.\n" + readFileSync(join(root, "src/preview-dock.js"), "utf8");
  for (const mod of ["smart-mate-files", "smart-mate-preview", "smart-mate-terminal-links"])
    writeFileSync(join(root, "mods", mod, "preview-dock.js"), previewDock);
  writeFileSync(join(root,"mods/smart-mate-board/preview-io.js"),
    "// Generated from mods/smart-mate-preview/io.js by scripts/build.mjs.\n"+readFileSync(join(root,"mods/smart-mate-preview/io.js"),"utf8"));
  writeFileSync(join(root,"mods/smart-mate-board/history.py"),"# Generated from src/firstmate_history.py.\n"+readFileSync(join(root,"src/firstmate_history.py"),"utf8"));
  writeFileSync(join(root,"mods/smart-mate-board/resources.py"),"# Generated from src/firstmate_resources.py.\n"+readFileSync(join(root,"src/firstmate_resources.py"),"utf8"));
  writeFileSync(join(root,"mods/smart-mate-board/runbooks.py"),"# Generated from task resource guards and src/firstmate_runbooks.py.\n"+readFileSync(join(root,"src/firstmate_resources.py"),"utf8").split('if __name__=="__main__":')[0]+readFileSync(join(root,"src/firstmate_runbooks.py"),"utf8"));
  writeFileSync(join(root,"mods/smart-mate-board/delivery.py"),"# Generated from resource guards and src/firstmate_delivery.py.\n"+readFileSync(join(root,"src/firstmate_resources.py"),"utf8").split('if __name__=="__main__":')[0]+readFileSync(join(root,"src/firstmate_delivery.py"),"utf8"));
  writeFileSync(join(root,"mods/smart-mate-board/previews.py"),"# Generated from task resource guards and src/firstmate_previews.py.\n"+readFileSync(join(root,"src/firstmate_resources.py"),"utf8").split('if __name__=="__main__":')[0]+readFileSync(join(root,"src/firstmate_previews.py"),"utf8"));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
