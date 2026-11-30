import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {resolve,join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {spawn,spawnSync} from "node:child_process";
import {install} from "./install.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const stateFile=join(root,".local/gallery-demo.json");
function call(command,args,env={}){
  const environment={...process.env,...env};if(env.HC_SESSION){delete environment.HC_SOCKET;delete environment.HC_TERMINAL_SOCKET;}
  const result=spawnSync(command,args,{cwd:root,env:environment,encoding:"utf8",windowsHide:true,timeout:60000,maxBuffer:4*1024*1024});
  if(result.error)throw result.error;if(result.status!==0)throw Error(result.stderr||result.stdout||"Gallery command failed");return result.stdout.trim();
}
const [action,file]=process.argv.slice(2);
if(action==="prepare"){
  if(!file)throw Error("Usage: node scripts/gallery-demo.mjs prepare PERSONAL_CONFIG_JSON");
  if(existsSync(stateFile))throw Error("Existing gallery receipt retained; inspect it before making another demo");
  if(existsSync(join(root,".local/gallery-app")))throw Error("Existing gallery app files retained; choose a fresh owned demo directory first");
  const personal=JSON.parse(readFileSync(resolve(file),"utf8")),machine=personal.firstmate?.machine;
  const target=personal.sshHosts?.[machine];if(!machine||!target)throw Error("An explicit existing Core machine and SSH mapping are required");
  const namespace="smartmate-gallery-"+Date.now().toString(36);
  const fixture=JSON.parse(call("hc",["exec","--on",machine,"python3","-c",readFileSync(join(root,"scripts/gallery_fixture.py"),"utf8"),namespace]));
  const appHome=join(root,".local/gallery-app"),session=namespace+"-client";
  const config={appHome,session,launcher:"code",sshHosts:{"demo-server":"demo-server"},firstmate:{machine:"demo-server",home:fixture.home,session:namespace,label:"Fictional demonstration"},firstmateHomes:[],runbooks:[],previewProfiles:[]};
  install(appHome,config);
  writeFileSync(join(appHome,"settings.json"),JSON.stringify({appearance:"dark",zoom:1.05,sounds:{enabled:false}},null,2));
  writeFileSync(join(appHome,"window.json"),JSON.stringify({state:"windowed",bounds:[40,40,1536,864]},null,2));
  writeFileSync(join(appHome,"shared.json"),JSON.stringify({"frame.welcomed":"skipped",layout:"smart-mate"}));
  const state={namespace,appHome,session,sourceMachine:machine,target,fixture};mkdirSync(dirname(stateFile),{recursive:true});writeFileSync(stateFile,JSON.stringify(state,null,2));
  call("hc",["machine","add",target,"--name","demo-server","--session",namespace],{HC_SESSION:session});
  console.log("Owned fictional gallery session prepared; private receipt is .local/gallery-demo.json.");
}else{
  if(!existsSync(stateFile))throw Error("Prepare the gallery fixture first");
  const state=JSON.parse(readFileSync(stateFile,"utf8"));
  if(!state.namespace.startsWith("smartmate-gallery-")||resolve(state.appHome)!==join(root,".local/gallery-app"))throw Error("Unexpected gallery ownership");
  const env={HERDR_APP_HOME:state.appHome,HC_SESSION:state.session};
  if(action==="open"){
    const environment={...process.env,...env};delete environment.HC_SOCKET;delete environment.HC_TERMINAL_SOCKET;
    const child=spawn("herdr-app",[],{cwd:root,env:environment,detached:true,stdio:"ignore",windowsHide:false});child.unref();console.log("Gallery window requested.");
  }else if(action==="refresh"){
    state.fixture=JSON.parse(call("hc",["exec","--on",state.sourceMachine,"python3","-c",readFileSync(join(root,"scripts/gallery_refresh.py"),"utf8"),JSON.stringify(state.fixture)]));
    writeFileSync(stateFile,JSON.stringify(state,null,2));console.log("Owned fictional gallery terminals refreshed.");
  }else if(action==="app")console.log(call("herdr-app",process.argv.slice(3),env));
  else if(action==="capture")console.log(call("herdr-app",["shot",resolve(file??join(root,"preview.png"))],env));
  else if(action==="close")console.log(call("herdr-app",["do","window.close"],env));
  else if(action==="cleanup"){
    const code=`import json,os,pathlib,subprocess,sys,shutil\ns=json.loads(sys.argv[1]);root=pathlib.Path(s['root'])\nassert s['session'].startswith('smartmate-gallery-') and (root/'.smartmate-gallery-owner').read_text()==s['session']\nenv={k:v for k,v in os.environ.items() if k not in ('HC_SOCKET','HC_TERMINAL_SOCKET')};env['HC_SESSION']=s['session']\ncandidate=pathlib.Path.home()/'.local/bin/hc'\nbinary=str(candidate) if candidate.is_file() else shutil.which('hc')\nassert binary\nfor address in s['terminals']:\n r=subprocess.run([binary,'get',address,'--json'],env=env,capture_output=True,text=True)\n if r.returncode:continue\n d=json.loads(r.stdout)\n assert d.get('labels',{}).get('smartmate.gallery')==s['session']\n subprocess.run([binary,'kill',address],env=env,capture_output=True)\n subprocess.run([binary,'rm',address],env=env,capture_output=True)\nprint('Owned gallery terminals stopped; fixture files retained.')`;
    console.log(call("hc",["exec","--on",state.sourceMachine,"python3","-c",code,JSON.stringify(state.fixture)]));
  }else throw Error("Use prepare, refresh, open, app, capture, close or cleanup");
}
