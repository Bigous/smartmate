import { readFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
export function configuredLayout(config) {
  const layout=JSON.parse(readFileSync(join(root,"layouts/smart-mate.json"),"utf8"));
  function visit(node) {
    if(node.content?.mod?.startsWith("smart-mate-")) node.content.props={...config,...node.content.props};
    for(const child of node.children??[]) visit(child);
  }
  visit(layout);
  return layout;
}
