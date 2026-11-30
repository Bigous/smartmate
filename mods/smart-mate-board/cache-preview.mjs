import {mkdirSync,readFileSync,writeFileSync,existsSync,lstatSync,appendFileSync,unlinkSync} from "node:fs";
import {resolve,join,relative,isAbsolute} from "node:path";
import {createHash,randomUUID} from "node:crypto";

const [appHome,sha,mode,...rest]=process.argv.slice(2);
if(!appHome||!/^[a-f0-9]{64}$/.test(sha??""))throw Error("Invalid preview cache identity");
const root=resolve(appHome);let directory=root;
for(const part of ["data","smartmate","previews"]){directory=join(directory,part);if(existsSync(directory)&&lstatSync(directory).isSymbolicLink())throw Error("Symbolic cache directory refused");mkdirSync(directory,{recursive:true});}
if(mode==="begin"){
  const ticket=randomUUID();writeFileSync(join(directory,sha+"."+ticket+".b64"),"",{flag:"wx"});console.log(JSON.stringify({ticket}));process.exit(0);
}
let base64=mode;
if(["append","finish","abort"].includes(mode)){
  const [ticket,index,chunk]=rest;
  if(!/^[a-f0-9-]{36}$/.test(ticket??""))throw Error("Invalid cache transfer ticket");
  const part=join(directory,sha+"."+ticket+".b64");
  if(lstatSync(part).isSymbolicLink())throw Error("Symbolic transfer refused");
  if(mode==="abort"){unlinkSync(part);console.log("{}");process.exit(0);}
  if(mode==="append"){
    const at=Number(index)*12000,current=readFileSync(part,"utf8");
    if(!Number.isSafeInteger(at)||at<0||typeof chunk!=="string"||chunk.length>12000||!/^[A-Za-z0-9+/=]*$/.test(chunk)||at+chunk.length>700000)throw Error("Invalid preview chunk");
    if(current.length===at)appendFileSync(part,chunk);
    else if(current.slice(at,at+chunk.length)!==chunk)throw Error("Preview transfer position changed");
    console.log("{}");process.exit(0);
  }
  base64=readFileSync(part,"utf8");unlinkSync(part);
}
const bytes=Buffer.from(base64??"","base64");
if(bytes.length>512*1024||createHash("sha256").update(bytes).digest("hex")!==sha)throw Error("Preview bytes do not match their hash");
const path=join(directory,sha+".png");
if(existsSync(path)){if(lstatSync(path).isSymbolicLink()||!readFileSync(path).equals(bytes))throw Error("Modified preview cache preserved");}
else writeFileSync(path,bytes,{flag:"wx"});
const rel=relative(root,path);if(rel.startsWith("..")||isAbsolute(rel))throw Error("Cache escapes app home");
console.log(JSON.stringify({path:rel.replaceAll("\\","/")}));
