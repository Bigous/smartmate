export function taskSource(config, machine) {
  if (!machine) return null;
  return [config.firstmate, ...(config.firstmateHomes ?? [])]
    .find(source => source?.machine === machine) ?? null;
}

export function needsAttention(task, config) {
  return task.status === "blocked" || !task.verified || task.backend !== "hc"
    || task.session !== config.session;
}

export function usableSnapshot(snapshot, machine, home, now = Date.now()) {
  return snapshot?.machine === machine && snapshot?.home === home
    && !snapshot.error && now - snapshot.receivedAt >= 0
    && now - snapshot.receivedAt < 20000;
}

export function taskAddress(task, snapshot, config, now = Date.now()) {
  if (!usableSnapshot(snapshot, config.machine, config.home, now)
      || !task?.verified || task.backend !== "hc" || task.session !== config.session
      || !/^t[0-9a-z]+$/.test(task.terminal)) return null;
  return `${config.machine}/${task.terminal}`;
}
