export function fileLaunch(target,spaces,panes,browse){
  const space=spaces.find(space=>space.active);
  if(!space||space.id!==target.space||(space.machine??null)!==(target.machine??null))throw new Error("File workspace changed; reopen its menu");
  const pane=panes.find(pane=>pane.pane===target.pane);
  const root=browse?.pane===pane?.pane&&browse?.space===space.id&&browse?.machine===(space.machine??null)
    &&typeof browse?.path==="string"?browse.path:pane?.cwd??space.folder;
  if(root!==target.root)throw new Error("File folder changed; reopen its menu");
  const full=target.full;
  const separator=/^[A-Za-z]:[\\/]|^\\\\/.test(root)?"\\":"/";
  const normalizedRoot=root.replace(/[\\/]+$/,"");
  if(typeof full!=="string"||!full.startsWith(normalizedRoot+separator)||/[\x00-\x1f\x7f]/.test(full)||full.split(/[\\/]/).includes(".."))throw new Error("Invalid clicked file path");
  const command=target.launcher??"code";
  if(typeof command!=="string"||!command.trim()||/[\x00-\x1f\x7f]/.test(command))throw new Error("Configure a local VS Code launcher");
  const args=["--reuse-window"];
  if(target.machine){
    const alias=target.sshHosts?.[target.machine];
    if(typeof alias!=="string"||!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(alias))throw new Error("Configure this machine's SSH alias");
    if(!full.startsWith("/"))throw new Error("A remote Linux path is required");
    args.push("--remote",`ssh-remote+${alias}`);
  }
  args.push(full);return {command,args};
}
