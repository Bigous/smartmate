import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, machines, agents, theme, run, setAgentOrder, panes, focused, shared, setShared, props, openOverlay } from "herdr";
import { crewSprite, harbor, statusLabel, statusColor } from "./sprites.js";

export default class SmartMateFleet extends View {
  render() {
    const t = theme(), fleet = spaces(), crew = agents(), hosts = machines();
    const reduced=Boolean(shared("smartmate.reducedMotion")??props()?.reducedMotion);
    const active=fleet.find(space=>space.id===focused()?.space);
    const tabIds=new Set(active?.tabs.map(tab=>tab.id)??[]);
    const workers=panes().filter(pane=>pane.terminal&&tabIds.has(pane.tab));
    setAgentOrder(crew.map(agent => agent.address));
    return v_flex().size_full().min_h(0).bg(t.chrome).text_color(t.foreground)
      .child(h_flex().h(40).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
        .child(image("mods/smart-mate-fleet/art/ship.svg").w(30).h(15))
        .child(div().text_size(15).font_semibold().child("SmartMate")))
      .child(div().px(12).py(10).flex_none().child(harbor(reduced)))
      .child(h_flex().px(14).h(24).flex_none().items_center().justify_between().text_size(10).text_color(t.muted)
        .child("WORKSPACES").child(String(fleet.length)))
      .child(v_flex().id("smartmate-fleets").px(8).h(Math.min(fleet.length*54,216)).flex_none().overflow_y_scrollbar().gap(3)
        .children(fleet.map(space => {
          const ready = hosts.find(host => host.name === space.machine)?.layout === "ready";
          const variant=!space.machine?1:[...space.id].reduce((sum,letter)=>sum+letter.charCodeAt(0),0)%3;
          return h_flex().id(`fleet-${space.id}`).h(50).flex_none().px(8).gap(8).rounded(5).items_center()
            .on_mouse_down("right",(_e,cx)=>{cx.stop_propagation();openOverlay({mod:"menu",kind:"popup",width:200,height:260,props:{tab:"space",target:{id:space.id}}});})
            .bg(space.active?t.selected:t.chrome).hover(el=>el.bg(t.hover))
            .tooltip(`${space.name}\n${space.machine??"This computer"} · ${space.tabs.length} terminals`)
            .child(div().w(2).h(28).rounded(1).bg(space.active?t.accent:t.chrome))
            .child(image("mods/smart-mate-fleet/art/ship"+(variant?"-"+variant:"")+".svg").w(40).h(20))
            .child(v_flex().flex_1().min_w(0).gap(3)
              .child(div().text_size(12).truncate().child(!space.machine&&space.name==="~"?"Local terminal":space.name))
              .child(div().text_size(10).text_color(t.muted).truncate().child(space.machine??"This computer")))
            .child(div().size(5).rounded(3).bg(!ready?t.blocked:space.status?t[space.status]:t.idle))
            .when(ready, el => el.on_click(() => {
              if (spaces().some(current => current.id === space.id && current.machine === space.machine)
                  && machines().find(host => host.name === space.machine)?.layout === "ready") {
                run("space.select", { id: space.id });
              }
            }));
        })))
      .child(h_flex().mt(10).px(14).h(27).flex_none().items_center().justify_between().text_size(10).text_color(t.muted)
        .child("CREW").child(String(workers.length)))
      .child(v_flex().id("smartmate-crew").px(8).flex_1().min_h(0).overflow_y_scrollbar().gap(4)
        .children(workers.map((worker,index)=>h_flex().id(`crew-${worker.terminal}`).h(60).flex_none().px(8).gap(8).items_center().rounded(6)
          .bg(focused()?.terminal===worker.terminal?t.surface:t.chrome).hover(el=>el.bg(t.hover))
          .tooltip(`${worker.title||worker.program.name}\n${worker.cwd??""}`)
          .on_click(()=>{if(panes().some(pane=>pane.pane===worker.pane&&pane.terminal===worker.terminal))run("pane.focus",{pane:worker.pane});})
          .child(crewSprite(worker.terminal,worker.status,reduced,40))
          .child(v_flex().flex_1().min_w(0).gap(4)
            .child(div().text_size(12).truncate().child(worker.name??worker.program.name))
            .child(div().text_size(10).text_color(statusColor(t,worker.status)).child(statusLabel(worker.status))))))
        .when(!workers.length,el=>el.child(div().p(10).text_size(11).text_color(t.muted).child("Select a workspace to see its crew."))))
      .child(h_flex().h(30).flex_none().px(12).items_center().justify_between().border_t(1).border_color(t.border)
        .child(h_flex().gap(5).items_center().child(div().size(5).rounded(3).bg(t.idle))
          .child(div().text_size(10).text_color(t.muted).tooltip("Remote connections plus this computer")
            .child(`${hosts.filter(host=>host.name&&host.layout==="ready").length} remote · local`)))
        .child(div().id("smartmate-motion-toggle").px(5).py(4).text_size(10).text_color(t.muted).rounded(4).hover(el=>el.bg(t.hover))
          .tooltip("Toggle reduced motion").on_click(()=>setShared("smartmate.reducedMotion",!reduced)).child(reduced?"Motion off":"Motion on")));
  }
}
