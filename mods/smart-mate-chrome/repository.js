export function firstmateRepository(origin, projectRoot, names = ["firstmate"]) {
  const candidate = origin.trim()
    ? origin.trim().replace(/\/+$/, "").split(/[/:\\]/).at(-1)
    : projectRoot.trim().replace(/[\\/]+$/, "").split(/[\\/]/).at(-1);
  const normalized = candidate?.replace(/\.git$/i, "").toLowerCase();
  return Array.isArray(names) && names.some(name => typeof name === "string" && name.toLowerCase() === normalized);
}

export const firstmatePanel = id => id === "tasks" || id === "artifacts";
