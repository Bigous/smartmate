// Generated from src/preview-dock.js by scripts/build.mjs.
export const previewRequests = "smartmate.dockedPreviews";

export function openDockedPreview(source, request, host) {
  const { panes, run, shared, setShared } = host;
  const existing = panes().find(pane => pane.tab === source.tab && pane.mod === "smart-mate-preview");
  const requests = shared(previewRequests) ?? {};
  const previous = Object.entries(requests).filter(([tab]) => tab !== source.tab);
  const next = { ...request, dockTab: source.tab, sourcePane: source.pane, id: Date.now() + "-" + Math.random() };
  setShared(previewRequests, Object.fromEntries([...previous, [source.tab, next]].slice(-24)));
  if (!existing) {
    run("pane.split", { direction: "right", pane: source.pane, mod: "smart-mate-preview", props: next });
    run("pane.focus", { pane: source.pane });
  }
}
