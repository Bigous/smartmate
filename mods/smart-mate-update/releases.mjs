const api = "https://api.github.com/repos/Bigous/smartmate";
export const repository = "https://github.com/Bigous/smartmate.git";
export const validCommit = value => typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
const validTag = value => typeof value === "string" && /^v?\d+\.\d+\.\d+(?:[.+-][A-Za-z0-9.-]+)?$/.test(value);

async function github(path, optional = false) {
  const response = await fetch(api + path, {
    headers: {Accept:"application/vnd.github+json", "User-Agent":"SmartMate-Desktop"},
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (optional && response.status === 404) return null;
  if (!response.ok) throw new Error("GitHub release lookup failed (" + response.status + ").");
  return response.json();
}

export async function findUpdate(installed, request = github, {log = true} = {}) {
  if (!validCommit(installed?.commit)) return null;
  const release = await request("/releases/latest", true);
  if (!release || release.draft || release.prerelease || !validTag(release.tag_name)) return null;
  const tag = release.tag_name;
  const {sha:head} = await request("/commits/" + encodeURIComponent(tag));
  if (!validCommit(head) || head === installed.commit) return null;
  const path = "/compare/" + installed.commit + "..." + head;
  const first = await request(path + "?per_page=" + (log ? 100 : 1) + "&page=1", true);
  if (first?.status !== "ahead" || first.behind_by !== 0 || first.ahead_by < 1) return null;
  const result = {installed, latest:{tag, commit:head}, total:first.total_commits};
  if (!log) return result;

  const history = [...first.commits];
  // Keep network and UI work bounded for clients several releases behind.
  for (let page = 2; page <= 5 && history.length < first.total_commits; page++) {
    const next = await request(path + "?per_page=100&page=" + page);
    if (!next.commits?.length) break;
    history.push(...next.commits);
  }
  return {
    ...result,
    commits: history.map(item => ({
      commit: item.sha.slice(0, 8),
      subject: item.commit.message.split(/\r?\n/,1)[0].slice(0, 250),
    })).reverse(),
  };
}

export async function reviewUpdate(installed, reviewedHead, lookup = findUpdate) {
  const release = await lookup(installed, undefined, {log:false});
  if (release?.latest.commit === reviewedHead) return { release };
  const candidate = release ? await lookup(installed) : null;
  return {
    stage: "superseded",
    candidate,
    message: candidate
      ? "The latest published version changed. Review the refreshed changes, then apply the update."
      : "There is no newer published version available.",
  };
}
