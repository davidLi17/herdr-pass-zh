// Modified by davidLi17 for The Pass ZH (2026-12-12). Based on isaacin42/The Pass, Apache-2.0.
// The rail: every agent is a thermal ticket clipped on a steel rail. Calls
// (blocked) are pulled to the front, the line runs by fire time (oldest
// first), holds wait behind it, and ORDER UP tickets ride at the pass end
// under the heat lamp. One click focuses the terminal and updates the expo.
//
// Only the blue working dot pulses. Ticket positions follow the current filter.

import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { setAgentOrder } from "herdr";
import { isChinese, tr, ticketFont, taskLabel, C, unit, root, tickets, current, select, changed, STATES, statusBadge, statusFilter, visibleTickets, toggleFilter, ticketLocation, ticketMachine, number, clean, ago, tape, plate } from "./kit.js";

const PITCH = 166;
const W = 152;
const PASS_W = 118;

export default class Rail {
  init(_p, cx) {
    cx.spawn(async (cx) => {
      for (;;) {
        await changed();
        cx.notify();
      }
    });
    // Times on the tickets: data, refreshed with the minute.
    cx.timer.every(60000, (cx) => cx.notify());
  }

  ticket(u, t, i, isSel) {
    const style = STATES[t.status] ?? STATES.idle;
    const where = ticketMachine(t);
    const order = (t.tab_name || (t.background ? t.title : "") || "").toUpperCase();
    const title = clean(t.title);
    const task = taskLabel(t);
    const tab = String(t.tab_name ?? "").trim();
    const label = isChinese() ? (task || tab) : order;
    const secondary = isChinese()
      ? (task && tab && task !== tab ? tab : t.program?.name ?? "")
      : (title && title.toUpperCase() !== order ? title.toUpperCase() : (t.program?.name ?? "").toUpperCase());
    const stamp = statusBadge(u, t.status, { paper: true });

    const body = v_flex()
      .relative()
      .w(u(W))
      .bg(isSel ? "#fff8e6" : C.paper)
      .px(u(9))
      .pt(u(8))
      .pb(u(3))
      .gap(u(1))
      .font_family(ticketFont())
      .text_size(u(tr(12, 17)))
      .line_height(`${u(16)}px`)
      .text_color(C.ink)
      .when(isSel, (el) => el.border_2().border_color(C.lamp))
      .child(div().absolute().top(0).left(0).right(0).h(u(4)).bg(style.accent))
      .child(
        h_flex()
          .justify_between()
          .child(div().child(`#${number(t.address)}  ${ticketLocation(t)}`))
          .child(div().min_w(0).truncate().text_color(C.inkSoft).child(where)),
      )
      .child(div().text_color("#a79f8d").whitespace_nowrap().overflow_hidden().child("- - - - - - - - - - - - - - -"))
      .child(div().h(u(32)).overflow_hidden().text_size(u(tr(13, 19))).font_weight(tr(700, 400)).line_height(`${u(16)}px`).child(label || tr("未命名任务", "NO ORDER")))
      .child(div().truncate().text_color(C.inkSoft).child(secondary))
      .child(h_flex().mt(u(2)).gap(u(3)).justify_between().items_center().child(stamp).child(div().min_w(0).truncate().text_size(u(tr(11, 17))).text_color(C.inkSoft).child(ago(t.since))));

    return v_flex()
      .id(`pass-ticket-${t.address}`)
      .absolute()
      .left(u(16 + i * PITCH))
      .top(u(isSel ? 6 : 12))
      .w(u(W))
      .transition("left", { duration: 700, easing: "ease-out" })
      .transition("top", 160)
      .cursor_pointer()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        cx.stop_propagation();
        select(t.address);
      })
      .tooltip(tr([String(t.title || label).slice(0, 200), t.background ? "单击将正在运行的终端接入新标签页" : "单击切换终端和任务详情"].filter(Boolean).join("\n"), t.background ? "Click to attach this running terminal as a tab" : "Click to focus the terminal and show its details"))
      .child(div().flex().justify_center().child(image("mods/pass-zh/clip.svg").w(u(40)).h(u(18))))
      .child(body)
      .child(image(isSel ? "mods/pass-zh/tear-sel.svg" : "mods/pass-zh/tear.svg").w(u(W)).h(u(8)));
  }

  render(cx) {
    const u = unit();
    const filter = statusFilter();
    const list = visibleTickets(tickets());
    setAgentOrder(list.map((t) => t.address));
    const end = STATES[filter ?? "done"];
    const empty = filter
      ? tr("暂无「" + end.zh + "」任务", "No tickets for " + end.en)
      : tr("还没派活，点右上角「派新任务」就能开始。", "NO TICKETS ON THE RAIL. NEW TICKET (TOP RIGHT) FIRES ONE.");
    const sel = current(list)?.address;
    const inner = Math.max(list.length * PITCH + 32 + PASS_W, 0);

    return root(u, div().id("pass-rail").relative().size_full().bg(C.steelLo).overflow_hidden())
      .child(div().absolute().left(0).top(u(14)).w_full().h(u(9)).bg(C.railLo).border_t(u(3)).border_color(C.railHi))
      .child(
        div()
          .id("pass-rail-scroll-" + (filter ?? "all"))
          .absolute()
          .inset(0)
          .overflow_x_scroll()
          .child(
            div()
              .relative()
              .h_full()
              .w(u(inner))
              .children(list.map((t, i) => this.ticket(u, t, i, t.address === sel)))
              .when(!list.length, (el) =>
                el.child(
                  div()
                    .absolute()
                    .left(u(24))
                    .top(u(44))
                    .text_color(C.muted)
                    .child(empty),
                ),
              ),
          ),
      )
      .child(
        v_flex()
          .absolute()
          .right(0)
          .top(0)
          .h_full()
          .w(u(PASS_W))
          .items_center()
          .bg(end.dark)
          .border_l(u(1))
          .border_color(end.accent + "99")
          .child(div().w_full().h(u(4)).bg(end.accent))
          .when(Boolean(filter), (el) =>
            el.child(div().mt(u(20)).font_weight(700).text_color(end.light).child(tr(end.zh, end.en)))
              .child(div().mt(u(12)).child(plate(u, "pass-clear-filter", tr("显示全部", "Show all"),
                () => toggleFilter(null), { fill: C.steel, ink: C.text, h: 28, px: 10 }))),
          )
          .when(!filter, (el) =>
            el.child(div().mt(u(16)).child(tape(u, tr("完成区", "THE PASS"), end.paper, { ink: end.ink })))
              .child(div().mt(u(10)).text_color(end.light).text_size(u(12)).child(tr("已完成的任务", "ORDER UP")))
              .child(div().mt(u(2)).text_color(end.light).text_size(u(12)).child(tr("会排到这里", "RIDES HERE"))),
          ),
      );
  }
}
