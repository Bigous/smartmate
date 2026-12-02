import { fileURLToPath } from "node:url";
import { configuredLayout as configure } from "../mods/smart-mate-update/configure-layout.mjs";

export function configuredLayout(config) {
  return configure(config, fileURLToPath(new URL("../", import.meta.url)));
}
