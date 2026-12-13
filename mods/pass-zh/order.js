// Modified by davidLi17 for The Pass ZH (2026-12-12). Based on isaacin42/The Pass, Apache-2.0.
// NEW TICKET: a blank thermal ticket you fill in to start work. Pick the
// station (a space; its machine shows beside it), the cook (Claude Code,
// Codex or a plain shell) and write the order, which becomes the agent's
// first message and names the tab. Up/Down move the station, Tab changes the
// cook, Enter fires, Esc closes.

import { div } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { spaces, run, props, openOverlay, closeOverlay } from "herdr";
import { tr, C, unit, root, plate, code, flash } from "./kit.js";

function cookName(c) {
  return c.argv ? c.name : tr("普通终端", c.name);
}

const COOKS = [
  { name: "CLAUDE CODE", argv: ["claude"] },
  { name: "CODEX", argv: ["codex", "--no-daemon"] },
  { name: "SHELL", argv: null },
];

export function openOrder() {
  openOverlay({ mod: "pass-zh", kind: "dialog", frame: "none", props: { role: "order" }, width: 600, height: 480 });
}

function tabName(text) {
  const t = text.trim().replace(/\s+/g, " ");
  if (!t) return null;
  if (t.length <= 28) return t;
  const cut = t.slice(0, 28);
  const sp = cut.lastIndexOf(" ");
  return (sp > 12 ? cut.slice(0, sp) : cut).trim();
}

export default class Order {
  init(_p, cx) {
    this.focus = cx.focus_handle();
    this.focus.focus();
    const all = spaces();
    // Workspaces can close or move while the dialog stays open.
    this.stationId = (all.find((s) => s.active) ?? all[0])?.id;
    this.revealed = -1;
    this.stations = ScrollHandle.new();
    this.editor = ScrollHandle.new();
    this.cook = 0;
    this.text = "";
    this.err = null;
  }

  close() {
    closeOverlay(props()?.overlay);
  }

  fire() {
    const s = spaces().find((space) => space.id === this.stationId);
    if (!s) return (this.err = tr("请重新选择工作区。", "Select an available workspace."));
    const cook = COOKS[this.cook];
    const text = this.text.trim();
    if (cook.argv && !text) return (this.err = tr("先写下要做的事。", "WRITE THE ORDER FIRST: IT'S THE AGENT'S FIRST MESSAGE"));
    const name = tabName(text);
    run("tab.new", { space: s.id, ...(name ? { name } : {}), ...(cook.argv ? { argv: cook.argv, task: text } : {}) });
    flash(`${tr("派新任务", "NEW TICKET")} → ${code(s.name)}${s.machine ? ` · ${s.machine.toUpperCase()}` : ""} · ${cookName(cook)}`);
    this.close();
  }

  key(e, cx) {
    const m = e.modifiers;
    if (e.key === "escape") this.close();
    else if (e.key === "enter") this.fire();
    else if (e.key === "up" || e.key === "down") {
      const all = spaces();
      const index = all.findIndex((s) => s.id === this.stationId);
      const step = e.key === "up" ? -1 : 1;
      const next = index < 0 ? (step > 0 ? 0 : all.length - 1) : (index + step + all.length) % all.length;
      this.stationId = all[next]?.id;
    } else if (e.key === "tab") this.cook = (this.cook + (m.shift ? COOKS.length - 1 : 1)) % COOKS.length;
    else if (e.key === "backspace") this.text = m.alt || m.platform ? this.text.replace(/\S+\s*$/, "") : this.text.slice(0, -1);
    else if (m.control && e.key === "u") this.text = "";
    else if (e.key_char && !m.control && !m.platform) this.text += e.key_char;
    else return;
    if (e.key !== "enter") this.err = null;
    if (e.key === "backspace" || e.key_char || (m.control && e.key === "u")) this.editor.scroll_to_item(1);
    cx.stop_propagation();
    cx.notify();
  }

  render(_cx) {
    return this.view(unit(), spaces());
  }

  view(u, all) {
    const selectedBg = "#193962";
    const accent = "#71B6FF";
    const field = "#121518";
    const label = (text, hint) => h_flex()
      .flex_none().items_center().gap(u(10))
      .child(div().text_color("#DCE3EB").font_weight(600).child(text))
      .when(Boolean(hint), (el) => el.child(div().text_size(u(12)).text_color(C.muted).child(hint)));

    const selected = all.findIndex((s) => s.id === this.stationId);
    if (selected !== this.revealed) {
      this.revealed = selected;
      if (selected >= 0) this.stations.scroll_to_item(selected);
    }
    const rows = all.map((s, i) => {
      const active = i === selected;
      return h_flex()
        .id(`pass-order-station-${s.id}`)
        .flex_none().h(u(30)).px(u(10)).gap(u(10)).items_center()
        .rounded(u(4)).cursor_pointer()
        .bg(active ? selectedBg : field)
        .text_color(active ? "#F2F7FF" : C.text)
        .hover((x) => x.bg(active ? selectedBg : "#29323C"))
        .on_click((_e, cx) => {
          this.stationId = s.id;
          this.err = null;
          cx.notify();
        })
        .child(div().flex_none().w(u(3)).h(u(16)).rounded(u(2)).bg(active ? accent : "#00000000"))
        .child(div().flex_none().w(u(58)).truncate().text_size(u(12)).text_color(active ? "#B7D8FF" : C.muted).child(code(s.name)))
        .child(div().flex_1().min_w(0).truncate().font_weight(active ? 600 : 400).child(s.name.toUpperCase()))
        .child(div().flex_none().text_size(u(12)).text_color(active ? "#C6E2FF" : C.muted)
          .child(s.machine ? s.machine.toUpperCase() : tr("本机", "LOCAL")));
    });

    const cooks = COOKS.map((c, i) => {
      const active = i === this.cook;
      return div()
        .id(`pass-order-cook-${i}`)
        .flex_none().px(u(15)).h(u(32)).rounded(u(16)).flex().items_center().cursor_pointer()
        .border_1().border_color(active ? accent : "#48535F")
        .bg(active ? selectedBg : C.steelHi)
        .text_color(active ? "#D7EAFF" : C.text)
        .font_weight(active ? 600 : 400)
        .hover((x) => x.bg(active ? selectedBg : "#37424E"))
        .on_click((_e, cx) => {
          this.cook = i;
          this.err = null;
          cx.notify();
        })
        .child(cookName(c));
    });
    const on = this.focus.is_focused();
    const isAgent = Boolean(COOKS[this.cook].argv);
    const unavailable = selected < 0 && all.length > 0;
    const warning = this.err || (unavailable ? tr("工作区已关闭，请重新选择。", "Workspace closed. Select another.") : "");
    const placeholder = isAgent
      ? tr("比如，查一下登录测试为什么有时会失败", "e.g. investigate an intermittent login test failure")
      : tr("例如，开发环境", "e.g. development");

    return root(
      u,
      v_flex().id("pass-order").track_focus(this.focus)
        .on_key_down((e, cx) => this.key(e, cx))
        .size_full().bg(C.steel).rounded(u(10)).border_1().border_color("#434F5C")
        .px(u(22)).py(u(18)).gap(u(9)),
      tr(13, 12),
    )
      .child(div().flex_none().text_size(u(21)).line_height("28px").text_color("#F4F7FB")
        .font_weight(700).child(tr("派新任务", "NEW TICKET")))
      .child(label(tr("工作区", "WORKSPACE"), tr("↑ ↓ 选择", "↑ ↓ Select")))
      .child(v_flex().id("pass-order-stations").flex_none().h(u(160)).p(u(4))
        .rounded(u(6)).border_1().border_color(C.brushed).bg(field)
        .overflow_y_scrollbar().track_scroll(this.stations)
        .on_size_change((_size, cx) => {
          if (this.revealed >= 0) {
            this.stations.scroll_to_item(this.revealed);
            cx.notify();
          }
        })
        .children(rows)
        .when(!rows.length, (el) => el.child(div().p(u(10)).text_color(C.muted).child(tr("暂无工作区", "No workspaces")))))
      .child(label(tr("执行工具", "TOOL"), tr("Tab 切换", "Tab to switch")))
      .child(h_flex().flex_none().gap(u(8)).children(cooks))
      .child(label(isAgent ? tr("具体做什么", "TASK") : tr("终端标签名（可选）", "TAB NAME (OPTIONAL)")))
      .child(
        v_flex().id("pass-order-input").flex_1().min_h(u(46)).min_w(0)
          .rounded(u(6)).bg(field).border_1().border_color(on ? accent : C.brushed)
          .px(u(12)).py(u(8)).overflow_y_scrollbar().track_scroll(this.editor)
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            this.focus.focus();
            cx.notify();
          })
          .child(div().flex_none().w_full().min_w(0).whitespace_normal().line_height("21px")
            .text_color(this.text ? C.text : "#9EABB9")
            .child(this.text ? this.text + (on ? "▏" : "") : placeholder))
          .child(div().flex_none().h(u(1))),
      )
      .child(
        h_flex().flex_none().items_center().gap(u(10))
          .child(div().flex_1().min_w(0).text_size(u(12)).text_color("#FFAAA5").child(warning))
          .child(plate(u, "pass-order-cancel", tr("取消 (Esc)", "CANCEL (ESC)"), () => this.close(), {
            fill: C.steelHi, ink: C.text, h: 34,
          }))
          .child(plate(u, "pass-order-fire", tr(isAgent ? "派发任务 (Enter)" : "打开终端 (Enter)", "FIRE  (ENTER)"), (_e, cx) => {
            this.fire();
            cx.notify();
          }, { fill: C.lamp, ink: C.lampInk, h: 34 })),
      );
  }
}
