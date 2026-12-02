const group = (items, identity, value) => {
  const groups = new Map();
  for (const item of items) {
    const key = identity(item);
    const values = groups.get(key) ?? [];
    values.push(value(item));
    groups.set(key, values);
  }
  return [...groups].map(([key, values]) => [key, JSON.stringify(values.sort())]).sort();
};

export function deliveryObservation(result) {
  const pr = result.review?.pr;
  return {
    at: result.at,
    head: result.git?.head ?? null,
    pr: pr?.url ?? null,
    checks: pr?.checks?.length && !pr.checks_omitted
      ? group(pr.checks, item => item.name, item => item.bucket) : null,
    artifacts: result.resources && !result.resources.warnings?.length && Array.isArray(result.resources.items)
      ? group(result.resources.items.filter(item => item.kind !== "report"), item => item.key,
        item => item.sha256).map(([key, hash]) => [key, hash, result.resources.items.find(item => item.key === key)?.name ?? key]) : null,
  };
}

export function deliveryDifferences(before, after, git) {
  if (!before) return ["No reviewed delivery yet."];
  const lines = [];
  if (before.head && after.head && before.head !== after.head) {
    if (git?.base === before.head && Array.isArray(git.commits)) {
      lines.push(...git.commits.map(commit => "Commit · " + commit));
      if (git.commits_truncated) lines.push("Showing the latest 30 new commits.");
    } else lines.push("Git revision changed · " + before.head.slice(0, 12) + " → " + after.head.slice(0, 12));
  }
  for (const [field, label] of [["checks", "Check"], ["artifacts", "Artifact"]]) {
    if (!before[field] || !after[field]) {
      lines.push(label + " comparison unavailable.");
      continue;
    }
    const oldItems = field === "checks" && before.pr !== after.pr ? [] : before[field];
    const previous = new Map(oldItems.map(item => [item[0], item]));
    for (const item of after[field]) {
      const [key, value, name = key] = item;
      const old = previous.get(key);
      if (!old) lines.push(label + " added · " + name);
      else if (old[1] !== value) {
        const outcomes = field === "checks" ? " · " + JSON.parse(old[1]).join(", ") + " → " + JSON.parse(value).join(", ") : "";
        lines.push(label + " changed · " + name + outcomes);
      }
      previous.delete(key);
    }
    // Empty check rollups can be transient while GitHub is scheduling jobs.
    if (field === "artifacts") for (const item of previous.values()) lines.push("Artifact removed · " + item[2]);
  }
  return lines.length ? lines : ["No differences in the compared evidence."];
}
