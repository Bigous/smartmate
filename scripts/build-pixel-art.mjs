import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const destination = join(root, "mods/smart-mate-fleet/art");
const palette = { o:"#152332", h:"#283c4b", s:"#e7bb8c", c:"#be8067", w:"#e9edda",
  t:"#4bada3", d:"#286778", g:"#e0ad55", b:"#51465b", r:"#d47763", e:"#172a38" };
const crew = [
  "      hhhh      ", "    hhhhhhhh    ", "   hggggggggh   ", "  gggggggggggg  ",
  "   hssssssssh   ", "   hssesesssh   ", "    ssssssss    ", "     ssccss     ",
  "    dwwwwwwd    ", "   dtttwwtttd   ", "  sstttwwtttss  ", "  sstttwwtttss  ",
  "   dtttggtttd   ", "    dddddddd    ", "    ddd  ddd    ", "    ddd  ddd    ",
  "    bbb  bbb    ", "   bbbb  bbbb   ",
];
function svg(width,height,body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>\n`;
}
function rect(x,y,w,h,color) { return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`; }
export function buildPixelArt() {
  mkdirSync(destination,{recursive:true});
  let baseCrew="";
  for(let variant=0;variant<3;variant++) {
    const colors={...palette,...(variant===1?{t:"#d27d62",d:"#944f58",g:"#87b8b2"}:variant===2?{t:"#7393bb",d:"#435b83",g:"#d0b36d"}:{})};
    const pixels=crew.flatMap((row,y)=>[...row].map((color,x)=>color!==" "?rect(x*2+4,y*2+6,2,2,colors[color]):"")).join("");
    if(variant===0)baseCrew=pixels;
    writeFileSync(join(destination,`crew-${variant}.svg`),svg(40,48,pixels));
  }
  let harbor=rect(0,0,200,82,"#142635")+rect(0,52,200,30,"#1e4452")+rect(0,60,200,22,"#245964");
  for(const [x,y] of [[16,14],[178,20],[148,9],[34,30],[126,27]]) harbor+=rect(x,y,2,2,"#78949c");
  harbor+=rect(16,50,24,2,"#32636e")+rect(160,46,30,2,"#32636e");
  writeFileSync(join(destination,"harbor.svg"),svg(200,82,harbor));
  let ship=rect(12,40,104,4,"#263749")+rect(16,44,96,4,"#b27254")+rect(20,48,88,4,"#d79b63")
    +rect(24,52,80,4,"#785449")+rect(28,56,72,4,"#3b3d4d")+rect(8,36,112,4,"#e6bb73")
    +rect(56,0,4,38,"#bf875b")+rect(60,2,20,4,"#58b8ad")+rect(60,6,16,4,"#39867f");
  for(let row=0;row<7;row++) ship+=rect(52-row*4,8+row*4,4+row*4,4,row%2?"#d1d8bf":"#e9edd5");
  for(let row=0;row<5;row++) ship+=rect(64,14+row*4,4+row*4,4,row%2?"#5a9d99":"#74bcb1");
  for(const x of [30,48,76,94]) ship+=rect(x,46,6,4,"#253d48");
  // A tiny anonymous mascot on deck is decorative, not an agent status signal.
  ship+=rect(88,20,8,4,"#e6bb73")+rect(90,24,6,6,"#e7bb8c")+rect(90,30,6,6,"#4bada3");
  writeFileSync(join(destination,"ship.svg"),svg(128,64,ship));
  writeFileSync(join(destination,"ship-1.svg"),svg(128,64,ship.replaceAll("#b27254","#5b8294").replaceAll("#d79b63","#86b1b8").replaceAll("#e6bb73","#bcd2c5")));
  writeFileSync(join(destination,"ship-2.svg"),svg(128,64,ship.replaceAll("#b27254","#855b6a").replaceAll("#d79b63","#bc8790").replaceAll("#e6bb73","#dcb8a0")));
  let waves="";
  for(let i=0;i<9;i++) waves+=rect(i*26,2+(i%2)*4,14,2,"#4b8b91")+rect(i*26+10,10,10,2,"#316977");
  writeFileSync(join(destination,"waves.svg"),svg(224,18,waves));
  writeFileSync(join(destination,"spark.svg"),svg(12,12,rect(4,0,4,12,"#e6bb73")+rect(0,4,12,4,"#e6bb73")));
  const preview=rect(0,0,640,400,"#17191d")+rect(0,0,144,400,"#101216")+rect(144,0,496,25,"#101216")
    +rect(154,6,74,15,"#282d34")+rect(0,386,640,14,"#101216")
    +`<g transform="translate(8 34) scale(.64)">${harbor}<g transform="translate(36 5)">${ship}</g></g>`
    +rect(8,110,128,26,"#2c323a")+`<g transform="translate(16 164) scale(.75)">${baseCrew}</g>`
    +'<g font-family="sans-serif" fill="#e0e5eb"><text x="12" y="17" font-size="12">SmartMate</text>'
    +'<text x="162" y="17" font-size="10">Terminal</text><text x="354" y="17" font-size="9">Tasks   Files   Editor   Changes   Review   VS Code</text>'
    +'<text x="12" y="103" font-size="8" fill="#93a4b4">WORKSPACES</text><text x="18" y="127" font-size="10">Your workspace</text>'
    +'<text x="12" y="154" font-size="8" fill="#93a4b4">CREW</text><text x="54" y="184" font-size="10">Navigator</text>'
    +'<text x="54" y="198" font-size="8" fill="#93a4b4">Idle</text><text x="157" y="48" font-size="10">$</text>'
    +'<text x="156" y="396" font-size="8" fill="#93a4b4">Remote workspace</text></g>';
  writeFileSync(join(root,"layouts/smart-mate.svg"),svg(640,400,preview));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) buildPixelArt();
