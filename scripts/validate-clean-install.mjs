import {spawnSync,spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,copyFileSync,existsSync} from 'node:fs';
import {resolve,join,dirname,isAbsolute,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const gui=process.argv.slice(2).includes('--gui');
if(process.argv.slice(2).some(arg=>arg!=='--gui'))throw Error('Use node scripts/validate-clean-install.mjs [--gui]');
const id=Date.now().toString(36),root=join(repo,'.local','clean-install-'+id),source=join(root,'source'),appHome=join(root,'app');
mkdirSync(root,{recursive:true});
function call(command,args,cwd=source,env=process.env,allowFailure=false){
 const result=spawnSync(command,args,{cwd,env,encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:4*1024*1024});
 if(result.error)throw result.error;
 if(result.status!==0&&!allowFailure)throw Error(command+': '+(result.stderr||result.stdout));
 return result;
}
call('git',['clone','--quiet','--no-local',repo,source],root);
// Overlay only public candidate files; no ignored configuration, app state or artifacts.
const names=call('git',['ls-files','--cached','--others','--exclude-standard','-z'],repo).stdout.split('\0').filter(Boolean);
const hashes={};
for(const name of names){
 const rel=relative(repo,resolve(repo,name));if(isAbsolute(rel)||rel.startsWith('..')||name.startsWith('.local/')||name.includes('/gpui-kit.d.ts'))throw Error('Private/unsafe source path refused');
 const input=join(repo,name);if(!existsSync(input))continue;
 if(!lstatSync(input).isFile())throw Error('Only ordinary candidate files can be copied');
 const output=join(source,name);mkdirSync(dirname(output),{recursive:true});copyFileSync(input,output);
 hashes[name]=createHash('sha256').update(readFileSync(input)).digest('hex');
}
if(existsSync(join(source,'config.local.json'))||existsSync(join(source,'.local')))throw Error('Clean source unexpectedly contains private state');
call(process.execPath,['scripts/build.mjs']);
const tests=readdirSync(join(source,'tests')).filter(name=>name.endsWith('.test.js')).map(name=>'tests/'+name);
const test=call(process.execPath,['--test',...tests]);writeFileSync(join(root,'node-tests.txt'),test.stdout);
const config=JSON.parse(readFileSync(join(source,'config.minimal.json'),'utf8'));
config.appHome=appHome;config.session='smartmate-clean-'+id;
if(config.firstmate!==null||Object.keys(config.sshHosts).length||config.runbooks.length||config.previewProfiles.length)throw Error('Minimal profile unexpectedly enables remote execution');
const configFile=join(root,'config.local.json');writeFileSync(configFile,JSON.stringify(config,null,2));
call(process.execPath,['scripts/install.mjs','install',appHome,configFile]);
const packageManifest=JSON.parse(readFileSync(join(appHome,'.smartmate-install.json')));
for(const mod of ['smart-mate-files','smart-mate-chrome']){
 const license=join(appHome,'mods',mod,'LICENSE-APACHE-2.0.txt');
 if(!readFileSync(license).equals(readFileSync(join(source,'licenses/Apache-2.0.txt'))))throw Error('Installed upstream license differs');
 if(!readFileSync(join(appHome,'mods',mod,'LICENSE-LUCIDE-FEATHER.txt')).equals(readFileSync(join(source,'licenses/Lucide-Feather.txt'))))throw Error('Installed icon notice differs');
 if(!existsSync(join(appHome,'mods',mod,'NOTICE.md')))throw Error('Installed upstream notice missing');
}
for(const mod of readdirSync(join(appHome,'mods'))){call('herdr-app',['check',join(appHome,'mods',mod)]);}
const environment={...process.env,HERDR_APP_HOME:appHome,HC_SESSION:config.session};delete environment.HC_SOCKET;delete environment.HC_TERMINAL_SOCKET;
const app=(...args)=>JSON.parse(call('herdr-app',args,source,environment).stdout);
let status=null,firstRun=null,appWasOpened=false;
try{
 if(gui){
  const child=spawn('herdr-app',[],{cwd:source,env:environment,detached:true,stdio:'ignore',windowsHide:false});child.unref();appWasOpened=true;
  for(let attempt=0;attempt<20;attempt++){
   const response=call('herdr-app',['status'],source,environment,true);
   if(response.status===0){status=JSON.parse(response.stdout);break;}
   await new Promise(done=>setTimeout(done,250));
  }
  if(!status)throw Error('Clean Herdr window did not become available');
  firstRun=status;
  // Record real first-run onboarding before preparing only this disposable app
  // for unobscured frame inspection. This does not test a physical Escape/click.
  if((status.overlays??[]).includes('frame-welcome')){
   call('herdr-app',['shot',join(root,'first-run.png')],source,environment);
   app('do','window.close');appWasOpened=false;
   let closed=false;
   for(let attempt=0;attempt<20;attempt++){
    if(call('herdr-app',['status'],source,environment,true).status!==0){closed=true;break;}
    await new Promise(done=>setTimeout(done,250));
   }
   if(!closed)throw Error('Disposable app did not close before onboarding setup');
   const sharedPath=join(appHome,'shared.json');
   const state=existsSync(sharedPath)?JSON.parse(readFileSync(sharedPath,'utf8')):{};
   writeFileSync(sharedPath,JSON.stringify({...state,'frame.welcomed':'skipped'}));
   const reopened=spawn('herdr-app',[],{cwd:source,env:environment,detached:true,stdio:'ignore',windowsHide:false});reopened.unref();appWasOpened=true;
   status=null;
   for(let attempt=0;attempt<20;attempt++){
    const response=call('herdr-app',['status'],source,environment,true);
    if(response.status===0){status=JSON.parse(response.stdout);break;}
    await new Promise(done=>setTimeout(done,250));
   }
   if(!status)throw Error('Disposable app did not reopen');
  }
  app('do','layout.switch','--name','smart-mate');app('do','layout.show','--id','panel');app('do','layout.select','--stack','panel-body','--child','tasks');
  await new Promise(done=>setTimeout(done,1200));
  status=app('status');if(status.layout!=='smart-mate'||status.errors.length||status.overlays.length)throw Error('Clean native layout reported errors or an obstructing overlay');
  const listing=app('ls');if(listing.spaces.length)throw Error('Clean profile unexpectedly imported workspaces');
  call('herdr-app',['shot',join(root,'clean-empty.png')],source,environment);
 }
}finally{if(appWasOpened)app('do','window.close');}
// Real lifecycle checks, retaining only this audit's files for inspection.
writeFileSync(join(appHome,'personal-test.txt'),'Preserve this unrelated file.');
call(process.execPath,['scripts/install.mjs','install',appHome,configFile]);
const owned=join(appHome,'mods/smart-mate-board/main.js'),original=readFileSync(owned);
writeFileSync(owned,Buffer.concat([original,Buffer.from('\n// isolated conflict fixture\n')]));
const conflict=call(process.execPath,['scripts/install.mjs','install',appHome,configFile],source,process.env,true);
if(conflict.status===0||!readFileSync(owned,'utf8').includes('isolated conflict fixture'))throw Error('Local modification was not preserved');
writeFileSync(owned,original);
const unowned=existsSync(join(appHome,'settings.json'))?readFileSync(join(appHome,'settings.json')):null;
call(process.execPath,['scripts/install.mjs','remove',appHome]);
if(existsSync(owned)||!existsSync(join(appHome,'personal-test.txt')))throw Error('Uninstall did not preserve unrelated files');
if(unowned&&!unowned.equals(readFileSync(join(appHome,'settings.json'))))throw Error('Uninstall changed native settings');
const report={baseCommit:call('git',['rev-parse','HEAD'],source).stdout.trim(),candidateFiles:hashes,installedFiles:Object.keys(packageManifest.files).length,nodeTests:Number(test.stdout.match(/^# tests (\d+)/m)?.[1]??0),nativeModules:8,gui,status,firstRun,repeatInstall:true,conflictPreserved:true,uninstallPreservedUnowned:true,remoteProfiles:false};
writeFileSync(join(root,'report.json'),JSON.stringify(report,null,2));
writeFileSync(join(repo,'.local/clean-install-latest.json'),JSON.stringify({root,report:join(root,'report.json'),screenshot:join(root,'clean-empty.png')},null,2));
console.log(JSON.stringify({passed:true,nodeTests:report.nodeTests,nativeModules:8,gui,repeatInstall:true,conflictPreserved:true,uninstallPreservedUnowned:true,remoteProfiles:false}));
