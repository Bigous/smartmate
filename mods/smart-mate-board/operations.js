import { exec, appHome, readTextFile } from "herdr";

export async function firstmateAction(source,request,currentSource){
  if(!source?.machine||!source.home)throw new Error("Select a configured Firstmate source");
  const adapter=["delivery_git","delivery_diff"].includes(request.action)?"delivery":request.action==="preview_check"?"previews":request.action.startsWith("runbook_")?"runbooks":request.action==="history"?"history":["resources","resource_preview","resource_gallery","resource_document"].includes(request.action)?"resources":"actions";
  const code=await readTextFile(`${appHome()}/mods/smart-mate-board/${adapter}.py`);
  if(!code)throw new Error("Firstmate action adapter unavailable");
  if(currentSource){const current=currentSource();if(current?.machine!==source.machine||current?.home!==source.home)throw new Error("Selected Firstmate source changed");}
  const payload=JSON.stringify({...request,home:source.home,machine:source.machine,session:source.session}),chunks=[];
  let chunk="";for(const character of payload){chunk+=character;if(chunk.length>=4000){chunks.push(chunk);chunk="";}}
  if(chunk)chunks.push(chunk);
  const result=await exec("python3",["-c",code,source.home,...chunks],{on:source.machine,timeout:55000});
  if(result.code!==0)throw new Error("Action outcome unconfirmed; inspect Firstmate before retrying");
  const value=JSON.parse(result.stdout);
  if(!value.ok)throw new Error(value.error??"Firstmate action failed");
  if(value.home!==source.home)throw new Error("Response home mismatch");
  return value;
}
