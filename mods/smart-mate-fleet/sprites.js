// Generated from src/sprites.js.
import { div, image } from "gpui-kit";

export function crewSprite(id,status,reduced=false,size=40) {
  const variant=typeof id==="number"?Math.abs(id)%3:[...String(id)].reduce((sum,letter)=>sum+letter.charCodeAt(0),0)%3;
  let sprite=image(`mods/smart-mate-fleet/art/crew-${variant}.svg`).absolute().left(0).top(0).w(size).h(size*1.2);
  if(!reduced&&["working","idle","done"].includes(status)) {
    sprite=sprite.loop("top",{from:0,to:status==="working"?-2:1,period:status==="working"?650:2600});
  }
  return div().relative().w(size).h(size*1.2+2).flex_none().child(sprite)
    .when(status==="working",el=>el.child(image("mods/smart-mate-fleet/art/spark.svg").absolute().right(0).top(2).size(8)
      .when(!reduced,spark=>spark.loop("opacity",{from:0.25,to:1,period:650}))));
}

export function harbor(reduced=false) {
  return div().relative().w(200).h(82).rounded(7).overflow_hidden().flex_none()
    .child(image("mods/smart-mate-fleet/art/harbor.svg").absolute().left(0).top(0).w(200).h(82))
    .child(image("mods/smart-mate-fleet/art/ship.svg").absolute().left(36).top(5).w(128).h(64)
      .when(!reduced,el=>el.loop("top",{from:4,to:7,period:2800})))
    .child(image("mods/smart-mate-fleet/art/waves.svg").absolute().left(-8).bottom(0).w(224).h(18)
      .when(!reduced,el=>el.loop("left",{from:-8,to:0,period:2400})));
}

export const statusLabel=status=>({working:"Working",blocked:"Needs input",done:"Ready",idle:"Idle",error:"Error"}[status]??"No status");
export const statusColor=(theme,status)=>status==="error"?theme.ansi1:(theme[status]??theme.muted);
