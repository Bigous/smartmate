import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex, Input, InputState, Editor, EditorState } from "gpui-base";
import { focused, spaces, panes, machines, terminals, shared, props, theme, exec,
  checking, setShared, readTextFile, appHome, settings, window, nextCommand, run } from "herdr";
import { resolveTarget, sameTarget, fileAction, argumentChunks } from "./target.js";

import { rememberEntry } from "./tasks.js";

export default class SmartMateTools extends View {
  message = "";
  git = null;
  loaded = null;
  code = null;
  busy = false;
  contextRecord = null;
  contextKey = "";
  init(_props, cx) {
    this.path = InputState.new({ placeholder: "Relative file path, e.g. README.md" });
    this.findQuery=InputState.new({placeholder:"Find files by name or relative path"});
    this.findQuery.on("submit",(_e,cx)=>cx.spawn(taskCx=>this.findFiles(taskCx)));
    this.line = InputState.new({ placeholder: "Line" }); this.line.set_value("1");
    this.note = InputState.new({ placeholder: "Review note for the inspected revision" });
    try{
      const saved=JSON.parse(localStorage.getItem("editor-draft")??"null");
      if(saved?.loaded&&typeof saved.value==="string"){
        this.loaded=saved.loaded;
        const prefix=saved.loaded.target?.folder+"/";
        this.path.set_value(saved.inputPath??(saved.loaded.path.startsWith(prefix)?saved.loaded.path.slice(prefix.length):saved.loaded.path));
        this.createEditor(saved.value);
      }
    }catch{}
    this.path.on("submit",(_e,context)=>context.spawn(taskCx=>this.file("read",taskCx)));
    if (checking()) return;
    cx.timer.every(3000, timerCx => {
      if (window()?.visible !== false) this.loadContext(timerCx);
    });
    cx.spawn(async taskCx => {
      for (;;) {
        const command = await nextCommand();
        if (command === "readme") { this.path.set_value("README.md"); await this.file("read", taskCx); }
        if (command === "git") await this.gitRefresh(taskCx);
        if (command === "save") await this.file("save", taskCx);
        if (command === "code") await this.openFile(taskCx);
        if (command === "health") await this.health(taskCx);
        if(command==="find"){this.finding=true;this.findQuery.focus();taskCx.notify();}
        if(command==="focus"){
          const section=shared("smartmate.toolSection")??"edit";
          if(section==="edit")(this.code??this.path).focus();
          else if(section==="review")this.note.focus();
          try{this.message="Editing on "+this.target().alias;}catch(error){this.message=error.message;}
          taskCx.notify();
        }
      }
    });
  }
  rememberFile(target,path,pin=false){
    const scope=JSON.stringify([target.machine,target.folder,target.home??null,target.taskId??null]);
    setShared("smartmate.savedEntries",rememberEntry(shared("smartmate.savedEntries")??[],{kind:"file",scope,id:path,label:path.startsWith(target.folder+"/")?path.slice(target.folder.length+1):path},pin));
  }
  persistDraft(){
    if(this.loaded&&this.code)localStorage.setItem("editor-draft",JSON.stringify({loaded:this.loaded,value:this.code.value(),inputPath:this.path.value()}));
    else localStorage.removeItem("editor-draft");
  }
  createEditor(value){
    this.code?.release();
    this.code=EditorState.new({language:this.loaded?.path?.split(".").pop()??"txt",value,readonly:false});
    this.code.on("change",(_e,cx)=>{this.persistDraft();cx.notify();});
  }
  discard(){if(this.loaded)this.createEditor(this.loaded.text);this.persistDraft();this.message="Local edits discarded.";}
  loadContext(cx) {
    let target;
    try { target = this.target(); } catch { return; }
    const key = `${target.machine}:${target.folder}:${target.taskId}`;
    if (this.contextLoading) return;
    this.contextLoading = true;
    cx.spawn(async taskCx => {
      try {
        const text = await readTextFile(`${target.folder}/.smartmate/context.json`, { on: target.machine });
        const record = text ? JSON.parse(text) : null;
        if (record && (record.schema_version !== 1 || record.machine !== target.machine
            || record.worktree !== target.folder || (record.taskId && record.taskId !== target.taskId))) {
          throw new Error("Attachment manifest does not match this worker");
        }
        if (sameTarget(target, this.target())) { this.contextRecord = record; this.contextKey = key; }
      } catch { this.contextRecord = null; this.contextKey = ""; }
      finally { this.contextLoading = false; taskCx.notify(); }
    });
  }
  target() {
    return resolveTarget({ focus: focused(), spaces: spaces(), panes: panes(), machines: machines(),
      terminals: terminals(), snapshot: shared("smartmate.snapshot") }, props() ?? {});
  }
  async operation(cx, work) {
    if (checking() || this.busy) return;
    this.busy = true;
    cx.notify();
    try { await work(); }
    catch (error) { this.message = error.message; }
    finally { this.busy = false; cx.notify(); }
  }
  async file(action, cx) {
    await this.operation(cx, async () => {
      const target = this.target();
      if (action === "read" && this.loaded && this.code.value() !== this.loaded.text) {
        throw new Error("Save or discard the local draft before loading another file.");
      }
      if (action === "save" && (!this.loaded || !sameTarget(this.loaded.target, target))) {
        throw new Error("Selected worker changed; return to the original worktree before saving.");
      }
      const source = await readTextFile(`${appHome()}/mods/smart-mate-tools/fileops.py`);
      const request = { action, root: target.folder, path: action === "save" ? this.loaded.path : this.path.value(),
        ...(action === "save" ? { expected_hash: this.loaded.hash, text: this.code.value() } : {}) };
      if (!request.path || /[\x00-\x1f\x7f]/.test(request.path)) throw new Error("Enter a valid file path.");
      if (!sameTarget(target, this.target())) throw new Error("Worker context changed.");
      const result = await exec("python3", ["-c", source, ...argumentChunks(JSON.stringify(request))], { on: target.machine, timeout: 10000 });
      const data = JSON.parse(result.stdout || "{}");
      if (data.conflict) throw new Error("File changed remotely. Your local draft is preserved; compare before retrying.");
      if (result.code !== 0) throw new Error(data.error ?? "File operation failed");
      if (action === "read") {
        this.loaded = { ...data, target };
        this.path.set_value(data.path.startsWith(target.folder+"/")?data.path.slice(target.folder.length+1):data.path);
        this.createEditor(data.text);this.rememberFile(target,data.path);
      } else {
        this.loaded = { ...this.loaded, hash: data.hash, text: this.code.value() };
      }
      this.persistDraft();
      this.message = action === "read" ? "File loaded; save checks the source revision." : "File saved; previous content preserved in an edit backup.";
    });
  }
  async findFiles(cx){
    await this.operation(cx,async()=>{
      const target=this.target(),query=this.findQuery.value();this.fileMatches=null;this.message="Searching Git files…";cx.notify();
      const source=await readTextFile(appHome()+"/mods/smart-mate-tools/fileops.py");
      if(!sameTarget(target,this.target()))throw new Error("Worker context changed before search.");
      const result=await exec("python3",["-c",source,...argumentChunks(JSON.stringify({action:"search",root:target.folder,query}))],{on:target.machine,timeout:10000});
      const data=JSON.parse(result.stdout||"{}");
      if(result.code!==0||data.error)throw new Error(data.error??"File search failed");
      if(!sameTarget(target,this.target())||data.root!==target.folder)throw new Error("Worker changed during search. Search again.");
      this.fileMatches={target,...data};this.message=data.truncated?"Showing at most 100 matches from a bounded Git inventory. Narrow the search.":data.paths.length+" matching file(s).";
    });
  }
  async openMatch(match,path,code,cx){
    if(!sameTarget(match.target,this.target())){this.message="Search belongs to another worker. Search again.";cx.notify();return;}
    if(!code){this.path.set_value(path);await this.file("read",cx);if(this.loaded?.path===match.target.folder+"/"+path)this.finding=false;return;}
    await this.operation(cx,async()=>{
      const target=this.target(),action=fileAction(target,target.folder+"/"+path);
      const result=await exec("node",[appHome()+"/mods/smart-mate-tools/launch-code.mjs",action.command,...action.args],{timeout:15000});
      if(result.code!==0)throw new Error("VS Code launcher failed");
      this.rememberFile(target,target.folder+"/"+path);this.message="File launch requested in VS Code.";
    });
  }
  async gitRefresh(cx) {
    await this.operation(cx, async () => {
      const target = this.target(), options = { on: target.machine, cwd: target.folder, timeout: 15000 };
      const revision = await exec("git", ["rev-parse", "HEAD"], options);
      if (revision.code !== 0) throw new Error("No Git revision at this folder");
      const diff = await exec("git", ["-c", "core.quotePath=false", "diff", "--stat"], options);
      const status = await exec("git", ["-c", "core.quotePath=false", "status", "--short", "--untracked-files=no"], options);
      const pr = await exec("gh", ["pr", "view", "--json", "number,url,title,state,headRefOid,statusCheckRollup"], options).catch(() => null);
      if (!sameTarget(target, this.target())) throw new Error("Worker changed during Git refresh");
      this.git = { revision: revision.stdout.trim(), diff: diff.stdout.slice(0, 8000),
        status: status.stdout.slice(0, 4000), target,
        pr: pr?.code === 0 ? JSON.parse(pr.stdout) : null };
      this.message = "Git metadata refreshed.";
    });
  }
  async openFile(cx) {
    await this.operation(cx, async () => {
      const target = this.target();
      if (!this.loaded || !sameTarget(this.loaded.target, target)) throw new Error("Load a file from this worker first.");
      const action = fileAction(target, this.loaded.path, Number(this.line.value()));
      await exec("node", [`${appHome()}/mods/smart-mate-tools/launch-code.mjs`, action.command, ...action.args], { timeout: 15000 });
      this.message = "Remote file launch requested in VS Code.";
    });
  }
  async openPR(cx) {
    await this.operation(cx, async () => {
      if (!this.git || !sameTarget(this.git.target, this.target())) throw new Error("Refresh Git for the selected worker first.");
      const url = this.git.pr?.url;
      if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/[0-9]+$/.test(url ?? "")) throw new Error("No verified GitHub pull request URL available.");
      const platform = window()?.platform;
      const command = platform === "windows" ? "rundll32.exe" : platform === "macos" ? "open" : "xdg-open";
      await exec(command, platform === "windows" ? ["url.dll,FileProtocolHandler", url] : [url]);
      this.message = "Pull request browser launch requested.";
    });
  }
  async saveReview(cx) {
    await this.operation(cx, async () => {
      const target = this.target();
      if (!this.git || !sameTarget(this.git.target, target)) throw new Error("Refresh Git for this worker before preparing feedback.");
      const source = await readTextFile(`${appHome()}/mods/smart-mate-tools/review.py`);
      const request = { root: target.folder, revision: this.git.revision, note: this.note.value(),
        file: this.loaded && sameTarget(this.loaded.target, target) ? this.loaded.path : null,
        line: Number(this.line.value()) };
      const result = await exec("python3", ["-c", source, JSON.stringify(request)], { on: target.machine, timeout: 10000 });
      const record = JSON.parse(result.stdout || "{}");
      if (result.code !== 0) throw new Error(record.error ?? "Cannot prepare review draft");
      this.message = `Local review draft saved for ${record.revision.slice(0, 12)}.`;
    });
  }
  async runbook(entry, cx) {
    await this.operation(cx, async () => {
      const target = this.target();
      // Commands come only from personal configuration, never from a remote artifact manifest.
      const configured = props()?.taskContext;
      if (!configured || configured.machine !== target.machine || configured.worktree !== target.folder
          || (configured.taskId && configured.taskId !== target.taskId)
          || !configured.runbooks?.includes(entry) || !Array.isArray(entry.argv)
          || !entry.argv.length || !entry.argv.every(argument => typeof argument === "string")) {
        throw new Error("Runbook is not configured for this worktree");
      }
      const result = await exec(entry.argv[0], entry.argv.slice(1), { on: target.machine, cwd: target.folder, timeout: 60000 });
      this.message = `${entry.label}: exit ${result.code}\n${result.stdout.slice(0, 2000)}`;
    });
  }
  async health(cx) {
    await this.operation(cx, async () => {
      const target = this.target();
      const result = await exec("python3", ["-c", "import os,shutil,json; d=shutil.disk_usage('.'); print(json.dumps({'load1':os.getloadavg()[0],'free_gib':round(d.free/2**30,1)}))"],
        { on: target.machine, cwd: target.folder, timeout: 5000 });
      if (result.code !== 0) throw new Error("Executor health unavailable");
      const status = JSON.parse(result.stdout);
      this.message = `${target.machine}: load ${status.load1} · ${status.free_gib} GiB free`;
    });
  }
  render() {
    const t=theme();
    const section=shared("smartmate.toolSection")??"edit";
    const titles={edit:"Editor",review:"Review",data:"Data",artifacts:"Artifacts"};
    let target,error;
    try{target=this.target();}catch(e){error=e.message;}
    const fileEntries=target?(shared("smartmate.savedEntries")??[]).filter(item=>item.kind==="file"&&item.scope===JSON.stringify([target.machine,target.folder,target.home??null,target.taskId??null])):[];
    const dirty=Boolean(this.loaded&&this.code&&this.code.value()!==this.loaded.text);
    const editable=Boolean(target&&this.loaded&&sameTarget(target,this.loaded.target));
    const button=(id,label,action,primary=false,disabled=false)=>h_flex().id(id).h(28).px(9).gap(5).items_center().justify_center().self_start().flex_none().rounded(4)
      .bg(primary?t.selected:t.raised).text_color(this.busy||disabled?t.dim:primary?t.accent:t.foreground).text_size(11)
      .hover(el=>el.bg(t.hover)).disabled(this.busy||disabled).accessibility_label(label)
      .on_click((_e,cx)=>{
        if(target){try{if(!sameTarget(target,this.target()))throw new Error("Worker context changed. Review the selected task first.");}
          catch(error){this.message=error.message;cx.notify();return;}}
        cx.spawn(taskCx=>action(taskCx));
      }).child(label);
    const field=state=>Input.new(state).h(30).px(8).rounded(4).bg(t.background).border_1().border_color(t.input).text_size(12).text_color(t.foreground);
    const key=target?target.machine+":"+target.folder+":"+target.taskId:"";
    const manifest=this.contextKey===key&&this.contextRecord?this.contextRecord:props()?.taskContext;
    const bound=target&&manifest?.worktree===target.folder&&manifest?.machine===target.machine&&(!manifest.taskId||manifest.taskId===target.taskId);
    const empty=(icon,title,body)=>v_flex().flex_1().min_h(0).p(20).gap(10).items_center().justify_center()
      .child(svg("mods/smart-mate-chrome/"+icon+".svg").size(28).text_color(t.dim))
      .child(div().text_size(13).text_color(t.muted).child(title))
      .child(div().text_size(11).text_color(t.dim).child(body));
    let content;
    if(section==="edit"&&this.finding){
      const matches=this.fileMatches,valid=matches&&target&&sameTarget(matches.target,target);
      content=v_flex().flex_1().min_h(0).gap(8).px(12).py(10)
        .child(button("find-back","← Back to editor",async cx=>{this.finding=false;cx.notify();}))
        .child(field(this.findQuery))
        .child(button("find-submit","Search files",cx=>this.findFiles(cx),true,!target))
        .child(div().text_size(10).text_color(t.muted).whitespace_normal().child("Git-tracked and nonignored untracked files. Search stays inside the selected worktree; symlinks outside it are excluded."))
        .child(v_flex().flex_1().min_h(0).gap(7).overflow_y_scrollbar()
          .when(Boolean(valid),el=>el.children(matches.paths.map((path,index)=>v_flex().gap(4).p(6).bg(t.chrome).flex_none()
            .child(div().text_size(11).whitespace_normal().child(path))
            .child(h_flex().gap(5).flex_wrap()
              .child(button("find-open-"+index,"Open here",cx=>this.openMatch(matches,path,false,cx)))
              .child(button("find-code-"+index,"VS Code",cx=>this.openMatch(matches,path,true,cx)))))))
          .when(Boolean(matches)&&!valid,el=>el.child(div().text_size(11).child("Worker changed. Search again."))));
    }else if(section==="edit"){
      content=v_flex().flex_1().min_h(0).gap(8).px(12).py(10)
        .child(button("find-files","Find files…",async cx=>{this.finding=true;this.findQuery.focus();cx.notify();}))
        .child(div().text_size(10).text_color(t.muted).child("PATH IN WORKTREE"))
        .child(field(this.path))
        .when(fileEntries.length>0,el=>el.child(v_flex().gap(4).flex_none().max_h(130).overflow_y_scrollbar()
          .children(fileEntries.map((item,index)=>
            button("file-recent-"+index,(item.pinned?"★ ":"")+item.label,async cx=>{this.path.set_value(item.id);await this.file("read",cx);}).truncate()))))
        .child(h_flex().gap(6).flex_wrap().items_center()
          .child(button("smartmate-load","Open",cx=>this.file("read",cx),true))
          .when(Boolean(this.loaded),el=>el.child(button("smartmate-save","Save",cx=>this.file("save",cx),false,!dirty||!editable)))
          .child(div().flex_1())
          .when(Boolean(this.loaded),el=>el.child(div().text_size(10).text_color(dirty?t.blocked:t.muted).child(dirty?"Unsaved":"Saved"))))
        .when(Boolean(this.code),el=>el
          .child(div().flex_1().min_h(0).rounded(4).overflow_hidden().bg(t.background)
            .child(Editor.new(this.code).size_full().font_family(settings().font_family).text_size(12)))
          .child(h_flex().gap(6).flex_wrap().items_center()
            .child(div().text_size(10).text_color(t.muted).child("Line"))
            .child(field(this.line).w(50))
            .child(button("smartmate-copy-reference","Copy file reference",async cx=>{
              const current=this.target();
              if(!this.loaded||!sameTarget(this.loaded.target,current))return;
              const line=Number(this.line.value());
              if(!Number.isSafeInteger(line)||line<1||line>10000000){
                this.message="Enter a valid line number.";cx.notify();return;
              }
              cx.write_to_clipboard(this.loaded.path.slice(current.folder.length+1)+":"+line);
              this.message="File reference copied.";cx.notify();
            },false,!editable))
            .child(button("file-pin","Pin / unpin file",async cx=>{this.rememberFile(this.loaded.target,this.loaded.path,true);cx.notify();},false,!editable))
            .child(button("smartmate-file-code","VS Code",cx=>this.openFile(cx)))
            .child(div().flex_1())
            .child(button("smartmate-discard","Discard edits",async cx=>{this.discard();cx.notify();},false,!dirty)))
          .when(!editable,body=>body.child(div().text_size(10).text_color(t.blocked).child("Draft belongs to another worker. Return before saving."))))
        .when(!this.code,el=>el.child(empty("edit","Open a file","Enter a relative path, then press Enter.")));
    }else if(section==="review"){
      const valid=this.git&&target&&sameTarget(this.git.target,target);
      content=v_flex().flex_1().min_h(0).px(12).py(10).gap(12)
        .child(h_flex().gap(8).items_center().child(button("smartmate-git-refresh","Refresh Git",cx=>this.gitRefresh(cx),true))
          .when(Boolean(valid),el=>el.child(div().text_size(10).text_color(t.muted).tooltip(this.git.revision).child(this.git.revision.slice(0,12)))))
        .when(Boolean(valid),el=>el.child(v_flex().flex_1().min_h(0).overflow_y_scrollbar().gap(12)
          .child(div().text_size(10).text_color(t.muted).child("CHANGES"))
          .child(div().text_size(11).font_family(settings().font_family).child(this.git.diff||this.git.status||"No tracked changes."))
          .child(div().text_size(10).text_color(t.muted).child("PULL REQUEST"))
          .child(div().text_size(11).text_color(t.muted).child(this.git.pr?"#"+this.git.pr.number+" · "+this.git.pr.state:"No pull request linked."))
          .when(Boolean(this.git.pr),body=>body.child(button("smartmate-pr-open","Open pull request",cx=>this.openPR(cx))))
          .child(div().h(1).bg(t.border))
          .child(div().text_size(10).text_color(t.muted).child("REVISION-BOUND DRAFT"))
          .child(field(this.note))
          .child(button("smartmate-review-save","Save draft",cx=>this.saveReview(cx)))
          .child(div().text_size(10).text_color(t.dim).child("Saved to this worktree. Publication is separate."))))
        .when(!valid,el=>el.child(empty("review","Review this revision","Refresh to load changes and pull request metadata.")));
    }else if(section==="data"){
      content=v_flex().flex_1().min_h(0).px(12).py(12).gap(12).overflow_y_scrollbar()
        .when(Boolean(bound&&manifest.data),el=>el
          .child(h_flex().gap(8).items_center().child(svg("mods/smart-mate-chrome/data.svg").size(18).text_color(t.accent))
            .child(div().text_size(13).font_semibold().child(manifest.data.engine)))
          .child(div().text_size(12).child(manifest.data.profile))
          .child(div().text_size(10).text_color(t.muted).child("Runs on "+(manifest.data.executor??"unspecified executor")))
          .child(div().h(1).bg(t.border))
          .child(div().text_size(10).text_color(t.muted).child("SCOPE"))
          .child(div().text_size(11).child(manifest.data.scope))
          .child(div().text_size(10).text_color(t.muted).child("RECORDED RESULT"))
          .child(div().text_size(11).text_color(t.muted).child(manifest.data.outcome))
          .when(Boolean(props()?.dbxLauncher),body=>body.child(button("smartmate-dbx-open","Open DBX Desktop",cx=>this.operation(cx,async()=>{
            await exec(props().dbxLauncher,[],{timeout:15000});this.message="DBX launch requested; select the recorded profile.";
          }),true))))
        .when(!bound||!manifest.data,el=>el.child(empty("data","No database linked","Data profiles follow the selected task.")))
        .child(div().h(1).bg(t.border))
        .child(button("smartmate-health","Check workspace host",cx=>this.health(cx)))
        .children(bound?(props()?.taskContext?.runbooks??[]).map((entry,index)=>button("smartmate-runbook-"+index,entry.label,cx=>this.runbook(entry,cx))):[]);
    }else{
      content=v_flex().flex_1().min_h(0).p(12).gap(8)
        .child(empty("artifacts","Artifacts moved","Use the unified task artifact viewer from the toolbar."))
        .child(button("smartmate-artifacts-moved","Open unified Artifacts",()=>run("smart-mate-chrome.artifacts")));
    }
    return v_flex().id("smartmate-tools").size_full().min_h(0).min_w(0).bg(t.surface).text_color(t.foreground)
      .child(h_flex().h(40).px(12).flex_none().items_center().gap(8).border_b(1).border_color(t.border)
        .child(div().text_size(13).font_semibold().child(titles[section]??"Artifacts"))
        .child(div().flex_1())
        .child(div().id("smartmate-tools-close").size(26).text_size(18).text_color(t.muted).tooltip("Close panel")
          .on_click(()=>run("smart-mate-chrome."+section)).child("×")))
      .when(!target,el=>el.child(div().px(12).py(7).text_size(10).text_color(t.blocked).child(error)))
      .child(content)
      .child(div().h(24).px(12).flex_none().border_t(1).border_color(t.border).text_size(10).text_color(t.muted).truncate()
        .tooltip(this.message||"").child(this.busy?"Working…":this.message||""));
  }
  close(){this.persistDraft();this.code?.release();this.path.release();this.line.release();this.note.release();this.findQuery.release();}
}
