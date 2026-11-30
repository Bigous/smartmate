// Generated from src/tasks.js by scripts/build.mjs.
export function taskSources(config,machine){
  const seen=new Set();
  return [config.firstmate,...(config.firstmateHomes??[])].filter(source=>{
    if(!machine||source?.machine!==machine||!source.home?.startsWith("/"))return false;
    const key=sourceIdentity(source);if(seen.has(key))return false;seen.add(key);return true;
  });
}
export function taskSource(config, machine, selection={}) {
  if (!machine) return null;
  const sources=taskSources(config,machine);
  return sources.find(source=>source.home===selection[machine])??sources[0]??null;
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

export const taskGroups = [
  ["attention", "Needs attention"], ["in_progress", "In progress"],
  ["queued", "Queued"], ["completed", "Completed"],
];

function matches(snapshot, config) {
  return Boolean(config && snapshot?.machine === config.machine && snapshot.home === config.home);
}

export function fleetFresh(snapshot, config, now = Date.now()) {
  return matches(snapshot, config) && !snapshot.error && snapshot.fleet?.schema === "fm-fleet-snapshot.v1"
    && snapshot.fleet.fm_home === config.home
    && now - snapshot.receivedAt >= 0 && now - snapshot.receivedAt < 90000;
}

// Backlog-only rows are work records, never evidence of a live worker.
export function taskBoard(fleetSnapshot, runtimeSnapshot, config) {
  const official = matches(fleetSnapshot, config) && fleetSnapshot.fleet?.fm_home === config.home
    && fleetSnapshot.fleet.schema === "fm-fleet-snapshot.v1" ? fleetSnapshot.fleet : null;
  const runtime = matches(runtimeSnapshot, config) ? runtimeSnapshot.tasks ?? [] : [];
  if (!official) return { official: false, rows: runtime.map(task => ({
    id: task.id, title: task.id, status: task.status, stateSource: "Core activity",
    group: needsAttention(task, config) ? "attention" : "in_progress",
      branch: task.branch, worktree: task.worktree, backend: task.backend, generation: task.spawn_gen,
    reason: task.reason, runtimeOnly: true,
  })), warnings: ["Official backlog unavailable. Showing verified metadata coverage only."] };
  const rows = new Map(), tasks = new Map((official.tasks ?? []).map(task => [task.id, task]));
  const warnings = [];
  if (official.inventory?.valid === false) warnings.push(official.inventory.reason || "Firstmate inventory is incomplete.");
  if (official.inventory?.unstructured) warnings.push(`${official.inventory.unstructured} unstructured records are not classified.`);
  if (official.truncated) warnings.push("The snapshot is limited; additional records were omitted.");
  if (official.secondmate_count) warnings.push(`${official.secondmate_count} registered secondmate homes are outside this local-home view.`);
  function add(backlog, task) {
    const id = backlog?.id ?? task?.id;
    if (typeof id !== "string" || !id) return;
    const activity = runtime.find(item => item.id === id);
    const current = task?.current_state ?? {};
    const state = current.state ?? "unknown";
    const decisions = task?.hints?.open_decisions ?? [];
    const held = ["blocked", "dated", "aged"].includes(backlog?.hold_bucket);
    const discrepancy = backlog?.state === "done" && task && !["unknown", "done"].includes(state);
    let group;
    if (discrepancy) group = "attention";
    else if (backlog?.state === "done") group = "completed";
    else if (backlog?.captain_actionable || decisions.length || task?.hints?.pending_decision
      || (!held && ["blocked", "failed"].includes(state))) group = "attention";
    else if (held || backlog?.state === "queued" || backlog?.current_role === "held") group = "queued";
    else if (state === "done") group = "completed";
    else if (["working", "parked", "paused"].includes(state)) group = "in_progress";
    else if (activity?.verified) group = "in_progress";
    else group = "attention";
    rows.set(id, {
      id, title: backlog?.title || id, group, status: state,
      stateSource: current.source || "No current worker observation", generation: task?.spawn_gen,
      activity: activity?.status,
      stateDetail: current.detail, backend: task?.backend ?? activity?.backend,
      project: backlog?.repo || task?.project, kind: backlog?.kind || task?.kind,
      branch: task?.branch ?? activity?.branch, worktree: task?.paths?.worktree?.path ?? activity?.worktree,
      report: task?.paths?.report?.present ? task.paths.report.path : backlog?.report_path,
      pr: task?.pr?.url || backlog?.pr_url, prHead: task?.pr?.head,
      backlogState: backlog?.state, role: backlog?.current_role,
      holdKind: backlog?.hold_kind, holdBucket: backlog?.hold_bucket,
      holdReason: backlog?.hold_reason, holdUntil: backlog?.hold_until,
      holdAge: backlog?.hold_age_days,
      blockers: backlog?.unresolved_blocker_ids ?? [], dependencies: backlog?.blocked_by_ids ?? [],
      decisions, context: backlog?.body_excerpt,
      reason: discrepancy ? "Backlog completion conflicts with the current worker state."
        : !task && backlog?.requires_child_metadata && backlog?.state === "in_flight" ? "In-flight record has no worker metadata."
        : group === "attention" && !decisions.length && !backlog?.captain_actionable && state === "unknown"
          ? "Current worker state is unknown; inspect before acting." : null,
      completion: backlog?.state === "done" ? "Recorded complete in backlog; merge and deployment are separate evidence."
        : state === "done" ? "Worker reports done; delivery and merge are not verified by this view." : null,
    });
  }
  for (const backlog of official.backlog?.records ?? []) {
    if (backlog.structured !== true) continue;
    add(backlog, tasks.get(backlog.id));
  }
  for (const task of tasks.values()) if (!rows.has(task.id)) add(null, task);
  return { official: true, rows: [...rows.values()], warnings, generated: official.generated };
}

export function boardAddress(row, runtimeSnapshot, config, now = Date.now()) {
  const task = runtimeSnapshot?.tasks?.find(item => item.id === row?.id);
  // Never redirect a card from an older worktree generation to a reused task ID.
  if (!task || !row.worktree || task.worktree !== row.worktree || task.backend !== row.backend) return null;
  if (row.generation && task.spawn_gen !== row.generation) return null;
  return taskAddress(task, runtimeSnapshot, config, now);
}

export function safePrUrl(value) {
  return typeof value === "string" && /^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?\/[^\s\\]*$/.test(value) ? value : null;
}

export function filterTasks(rows, query = "", project = "") {
  const fold = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  return rows.filter(row => (!project || row.project === project)
    && terms.every(term => fold([row.id, row.title, row.branch, row.project].join(" ")).includes(term)));
}

export const sourceIdentity = config => config ? JSON.stringify([config.machine,config.home]) : "";
export const attentionKey = row => JSON.stringify([row.id,row.generation??null,row.holdReason??null,row.decisions??[],row.reason??null,row.status]);
export function attentionSummary(fleet,runtime,config,seen={},now=Date.now()) {
  if(!fleetFresh(fleet,config,now))return {fresh:false,count:0,unseen:0,keys:[]};
  const keys=taskBoard(fleet,runtime,config).rows.filter(row=>row.group==="attention").map(attentionKey);
  const previous=new Set(seen[sourceIdentity(config)]?.keys??[]);
  return {fresh:true,count:keys.length,unseen:keys.filter(key=>!previous.has(key)).length,keys};
}

export function reviewBaseline(board,now=Date.now()) {
  return {at:now,rows:board.rows.map(row=>({id:row.id,title:row.title,group:row.group,attention:attentionKey(row)}))};
}
export function catchupChanges(board,baseline) {
  if(!baseline)return [];
  const before=new Map((baseline.rows??[]).map(row=>[row.id,row])),now=new Set(board.rows.map(row=>row.id));
  const changes=[];
  for(const row of board.rows){
    const previous=before.get(row.id);
    if(!previous)changes.push({id:row.id,title:row.title,kind:"New task"});
    else if(previous.group!==row.group)changes.push({id:row.id,title:row.title,kind:row.group==="completed"?"Recorded complete":row.group==="attention"?"Needs attention":"Group changed: "+row.group.replaceAll("_"," ")});
    else if(row.group==="attention"&&previous.attention!==attentionKey(row))changes.push({id:row.id,title:row.title,kind:"Attention updated"});
  }
  if(board.official&&!board.warnings.length)for(const row of before.values())if(!now.has(row.id))changes.push({id:row.id,title:row.title,kind:"No longer in inventory",removed:true});
  return changes;
}

export function consolidatedHomes(cache,config,machine,runtime,now=Date.now()){
  return taskSources(config,machine).map(source=>{
    const snapshot=cache?.[sourceIdentity(source)],board=taskBoard(snapshot,runtime,source);
    return {source,fresh:fleetFresh(snapshot,source,now),error:snapshot?.error,
      rows:board.rows.map(row=>({...row,key:JSON.stringify([source.machine,source.home,row.id]),origin:source})),warnings:board.warnings};
  });
}

export function artifactTaskFor(board,runtime,config,focus,preferred=null,now=Date.now()){
  if(!config)return null;
  const selected=board.rows.find(row=>row.id===preferred&&(!row.origin||sourceIdentity(row.origin)===sourceIdentity(config)));
  if(selected)return selected;
  if(!config||!usableSnapshot(runtime,config.machine,config.home,now)||!focus?.terminal)return null;
  return board.rows.find(row=>boardAddress(row,runtime,config,now)===focus.terminal)??null;
}

export function logicalPanel(body,toolSection="edit",taskView="tasks"){
  if(body?.active==="tasks")return taskView==="artifacts"?"artifacts":"tasks";
  if(body?.active==="tools")return toolSection;
  return body?.active??null;
}

// Explicit observations are advisory; stale or different-generation evidence never becomes current.
export function attentionItems(rows, observations={}, now=Date.now()) {
  return rows.flatMap(row=>{
    const observed=observations[row.id];
    const current=observed&&observed.generation===row.generation&&observed.worktree===row.worktree&&now-observed.at>=0&&now-observed.at<90000;
    const reasons=[];
    if(row.group==='attention')reasons.push(row.holdKind==='captain'?'Answer requested':row.blockers?.length?'Blocked dependencies':'Task needs attention');
    if(row.status==='failed')reasons.push('Worker reported failure');
    if(current&&observed.validationPr===JSON.stringify([row.pr,row.prHead])&&now-(observed.validationAt??observed.at)<90000&&observed.validationFailed)reasons.push('Validation or PR checks failed');
    if(current&&now-(observed.jobsAt??observed.at)<90000&&observed.failedJobs?.length)reasons.push(observed.failedJobs.length+' failed runbook job(s)');
    return reasons.length?[{...row,reasons}]:[];
  });
}

export function savedEntryKey(entry){return JSON.stringify([entry.kind,entry.scope,entry.id]);}
export function rememberEntry(entries,entry,pin=false){
  const key=savedEntryKey(entry),old=entries.find(item=>savedEntryKey(item)===key);
  const next={...entry,pinned:pin?!old?.pinned:Boolean(old?.pinned),at:Date.now()};
  const all=[next,...entries.filter(item=>savedEntryKey(item)!==key)];
  return [...all.filter(item=>item.pinned).slice(0,30),...all.filter(item=>!item.pinned).slice(0,30)];
}

export function connectionHealth(source, machine, runtime, fleet, now=Date.now()) {
  const timestamp=value=>Number.isFinite(value)&&value>0&&now>=value?new Date(value).toISOString():'No valid successful observation';
  if(!source)return {state:'unconfigured',label:'No Firstmate source',detail:'Select a configured remote workspace.',identityAt:null,fleetAt:null};
  const identity=runtime?.machine===source.machine&&runtime?.home===source.home?runtime:null;
  const official=fleet?.machine===source.machine&&fleet?.home===source.home?fleet:null;
  const common={identityAt:timestamp(identity?.receivedAt),fleetAt:timestamp(official?.receivedAt)};
  if(!machine||machine.layout!=='ready')return {...common,state:'disconnected',label:'Executor / Core disconnected',detail:'Herdr reports '+(machine?.layout??'no connection')+'. This does not identify whether VPN, SSH or Core failed. Check Settings > Machines.'};
  if(identity?.error)return {...common,state:'identity-error',label:'Core connected · identity read failed',detail:identity.error};
  if(official?.error)return {...common,state:'firstmate-error',label:'Core connected · Firstmate read failed',detail:official.error};
  if(!usableSnapshot(identity,source.machine,source.home,now)||!fleetFresh(official,source,now))return {...common,state:'stale',label:'Core connected · task data stale',detail:'Identity requires a successful read within 20 seconds; the official snapshot within 90 seconds. Refresh to retry.'};
  return {...common,state:'ready',label:'Core connected · task data recent',detail:'Recent observations only; connection status does not prove coordinator readiness or job success.'};
}
