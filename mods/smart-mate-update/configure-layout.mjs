import { readFileSync } from "node:fs";
import { join } from "node:path";

export function configuredLayout(config, root) {
  const layout=JSON.parse(readFileSync(join(root,"layouts/smart-mate.json"),"utf8"));
  function visit(node) {
    if(node.content?.mod?.startsWith("smart-mate-")) node.content.props={...config,...node.content.props};
    for(const child of node.children??[]) visit(child);
  }
  visit(layout);
  return layout;
}
