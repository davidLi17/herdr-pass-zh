// Modified by davidLi17 for The Pass ZH (2026-12-12). Based on isaacin42/The Pass, Apache-2.0.
// A pane's header on the line: a label-maker strip naming the station (the
// program, its ticket and folder), its call on the right, and SPLIT / ZOOM /
// CLOSE. The focused station sits under the heat lamp (an amber edge).
// Click focuses the pane; double-click zooms it.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run } from "herdr";
import { tr, C, unit, root, tape, statusBadge, code, tabInfo, shortPath } from "./kit.js";

export default class Station {
  init() {}

  action(u, id, word, fn) {
    return div()
      .id(id)
      .flex_none()
      .px(u(6))
      .h_full()
      .flex()
      .items_center()
      .text_color(C.muted)
      .cursor_pointer()
      .hover((s) => s.text_color(C.lamp))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        cx.stop_propagation();
        fn();
      })
      .child(word);
  }

  render(_cx) {
    const u = unit();
    const id = props()?.pane;
    const p = panes().find((x) => x.pane === id);
    if (!p) return div();
    return this.view(u, p, tabInfo(p.tab));
  }

  view(u, p, info) {
    const id = p.pane;
    const prog = (p.program?.name || tr("终端", "SHELL")).toUpperCase();
    return root(
      u,
      h_flex()
        .id(`pass-station-${id}`)
        .size_full()
        .px(u(8))
        .gap(u(10))
        .items_center()
        .bg(C.steelHi)
        .border_b(u(2))
        .border_color(p.focused ? C.lamp : C.steelLo)
        .on_click((e, _cx) => run(e.click_count >= 2 ? "pane.zoom" : "pane.focus", { pane: id })),
      11,
    )
      .child(tape(u, prog, C.tapeBlack, { h: 18, size: 10 }))
      .child(div().flex_none().text_color(C.text).child(info ? `${code(info.space.name)}.${info.tab.index}` : ""))
      .child(div().flex_1().min_w(0).truncate().text_color(C.dim).child(shortPath(p.cwd)))
      .when(Boolean(p.status), (el) => el.child(statusBadge(u, p.status)))
      .child(this.action(u, `pass-split-${id}`, tr("分屏", "SPLIT"), () => run("pane.split", { direction: "right", pane: id })))
      .child(this.action(u, `pass-zoom-${id}`, p.zoomed ? tr("还原", "UNZOOM") : tr("放大", "ZOOM"), () => run("pane.zoom", { pane: id })))
      .child(this.action(u, `pass-close-${id}`, tr("关闭", "CLOSE"), () => run("pane.close", { pane: id })));
  }
}
