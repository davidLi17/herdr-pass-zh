// Modified by davidLi17 for The Pass ZH (2026-12-12). Based on isaacin42/The Pass, Apache-2.0.
// The pass's header: the name on label tape, the service clock, the call
// tallies across the line, NEW TICKET (fires an agent with its first order)
// and SETTINGS (Herdr's settings window). Windows retains its native window controls.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { run } from "herdr";
import { tr, agentRows, STATES, statusBadge, changed, toggleLanguage, C, unit, root, tape, plate } from "./kit.js";
import { openOrder } from "./order.js";

function hhmm(d) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default class Header {
  init(_p, cx) {
    this.now = new Date();
    cx.spawn(async (cx) => {
      for (;;) {
        await changed();
        cx.notify();
      }
    });
    const tick = (cx) => {
      this.now = new Date();
      cx.notify();
    };
    cx.timer.after(60000 - (Date.now() % 60000) + 50, (cx) => {
      tick(cx);
      cx.timer.every(60000, tick);
    });
  }

  render(_cx) {
    const u = unit();
    const list = agentRows();
    const filters = Object.keys(STATES).map((state) =>
      statusBadge(u, state, { count: list.filter((t) => t.status === state).length }),
    );
    return root(
      u,
      h_flex()
        .id("pass-header")
        .size_full()
        .pl(u(12))
        .pr(u(12))
        .gap(u(14))
        .items_center()
        .bg(C.steel)
        .border_b(u(1))
        .border_color(C.brushed),
    )
      .child(tape(u, tr("调度台", "THE PASS"), C.tapeRed, { h: 24, size: 13, px: 10 }))
      .child(div().flex_none().text_color(C.lamp).child(tr(hhmm(this.now), `SERVICE ${hhmm(this.now)}`)))
      .child(div().flex_none().w(u(1)).h(u(20)).bg(C.brushed))
      .child(h_flex().id("pass-filters").flex_1().min_w(0).items_center().gap(u(8)).overflow_x_scroll().children(filters))
      .child(plate(u, "pass-language", tr("English", "中文"), toggleLanguage, {
        h: 26, tip: tr("切换到英文", "Switch to Chinese"),
      }))
      .child(plate(u, "pass-new", tr("派新任务", "NEW TICKET"), () => openOrder(), { fill: C.lamp, ink: C.lampInk, h: 26, tip: tr("选好项目和执行工具，交代要做的事", "Start an agent with its first order") }))
      .child(plate(u, "pass-settings", tr("设置", "SETTINGS"), () => run("app.settings", {}), { h: 26, tip: tr("Herdr 设置", "Herdr settings") }));
  }
}
