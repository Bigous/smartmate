import http from "node:http";
import https from "node:https";

const url=new URL(process.argv[2]);
if(!["http:","https:"].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw Error("Invalid configured preview URL");
const result=await new Promise(resolve=>{
  const request=(url.protocol==="https:"?https:http).get(url,{timeout:4000},response=>{
    const result={reachable:true,status:response.statusCode,contentType:response.headers["content-type"]??null,observedAt:Date.now()};
    response.destroy();resolve(result);
  });
  request.on("timeout",()=>request.destroy(new Error("Preview timeout")));
  request.on("error",error=>resolve({reachable:false,error:error.code??error.message,observedAt:Date.now()}));
});
console.log(JSON.stringify(result));
