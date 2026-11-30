import { View, div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, theme, setShared, closeOverlay } from "herdr";

export default class ProjectMenu extends View {
  init(_props,cx){this.at=0;this.handle=cx.focus_handle();this.handle.focus();}
  choices(){return ["",...(props()?.projects??[])];}
  choose(index){
    const project=this.choices()[index];if(typeof project!=="string")return;
    setShared("smartmate.taskProjectSelection",{source:props().source,project});
    closeOverlay(props().overlay);
  }
  render(){
    const t=theme(),choices=this.choices();
    return v_flex().id("smartmate-project-menu").track_focus(this.handle).w_full().max_h(350).min_h(0).p(5)
      .overflow_y_scrollbar().bg(t.popover).text_size(12).text_color(t.foreground)
      .on_key_down((e,cx)=>{
        if(e.key==="down")this.at=(this.at+1)%choices.length;
        else if(e.key==="up")this.at=(this.at+choices.length-1)%choices.length;
        else if(e.key==="enter")this.choose(this.at);
        else if(e.key==="escape")closeOverlay(props().overlay);else return;
        cx.stop_propagation();cx.notify();
      }).children(choices.map((project,index)=>div().id("project-"+index).h(30).px(8).flex_none().rounded(4)
        .when(index===this.at,el=>el.bg(t.selected)).hover(el=>el.bg(t.hover)).cursor_pointer()
        .on_click(()=>this.choose(index)).tooltip(project||"All projects").child(div().truncate().child(project||"All projects"))));
  }
}
