// Modified by davidLi17 for The Pass ZH (2026-12-12). Based on isaacin42/The Pass, Apache-2.0.
// The expo station: where the chef calls the line without leaving the pass.
// It works on the SELECTED ticket (picked on the rail), not the focused pane:
//   - the station's last lines, read with `hc read` when the ticket is picked,
//     when its status changes and after every call (never polled fast);
//   - YES CHEF answers a waiting prompt (hc keys enter), 1 / 2 / 3 pick a
//     numbered choice, HOLD stops the turn (hc interrupt), FIRE sends a
//     typed follow-up (hc send; forced past a waiting prompt on a CALL);
//   - GO TO STATION focuses it.
// Addresses are machine-qualified (dev-vm/t12), so every call reaches the
// agent on its own machine. Key commands ("pass-zh.<command>" in keys.json):
// yes, hold, fire (the order line), next, prev, go, new.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { hc, run, focused, nextCommand } from "herdr";
import { tr, taskLabel, C, unit, root, tickets, current, select, selectionVersion, changed, statusBadge, visibleTickets, code, number, clean, ago, tape, plate, flash, lastFlash } from "./kit.js";
import { openOrder } from "./order.js";

const ANSI = /\x1b\[[0-9;?]*[ -\/]*[@-~]/g;
const LINES = 9;

function firstLine(s) {
  return String(s ?? "").trim().split("\n")[0].slice(0, 120);
}

export default class Expo {
  init(_p, cx) {
    this.focus = cx.focus_handle();
    this.text = "";
    this.lines = [];
    this.readFor = null;
    this.readVersion = -1;
    this.requestId = 0;
    this.readStatus = null;
    this.readAt = null;
    this.reading = false;
    this.busy = null;
    cx.spawn(async (cx) => {
      for (;;) {
        await changed();
        cx.notify();
      }
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        this.command(c, cx);
        cx.notify();
      }
    });
  }

  command(c, cx) {
    const list = tickets();
    const t = current(list);
    if (c === "next" || c === "prev") {
      const visible = visibleTickets(list);
      if (!visible.length) return;
      const i = visible.findIndex((x) => x.address === t?.address);
      const step = c === "next" ? 1 : -1;
      const index = i < 0 ? (step > 0 ? 0 : visible.length - 1) : (i + step + visible.length) % visible.length;
      select(visible[index].address);
      return;
    }
    if (c === "fire") this.focus.focus();
    else if (c === "new") openOrder();
    else if (c === "go" && t) run("agent.focus", { terminal: t.address });
    else if (c === "yes" && t) this.call(cx, t, tr("确认当前选项", "YES CHEF"), ["keys", t.address, "enter"]);
    else if (c === "hold" && t) this.call(cx, t, tr("停止本轮", "HOLD"), ["interrupt", "--timeout", "3", t.address]);
  }

  read(cx, t) {
    const addr = t.address;
    const requestId = ++this.requestId;
    if (this.readFor !== addr) {
      this.lines = [];
      this.readAt = null;
    }
    this.readFor = addr;
    this.readVersion = selectionVersion();
    this.readStatus = t.status;
    this.reading = true;
    cx.spawn(async (cx) => {
      let lines;
      try {
        const r = await hc(["read", addr]);
        if (r.code === 0) {
          const all = r.stdout.replace(ANSI, "").split("\n").map((l) => l.replace(/\s+$/, ""));
          lines = all.filter((l) => l.trim()).slice(-LINES);
        } else lines = [`${tr("无法读取终端", "COULD NOT READ")} ${addr}: ${firstLine(r.stderr)}`];
      } catch (e) {
        lines = [`${tr("无法读取终端", "COULD NOT READ")} ${addr}: ${String(e)}`];
      }
      // A slow response must not overwrite the ticket picked more recently.
      if (requestId !== this.requestId || this.readVersion !== selectionVersion()) return;
      this.lines = lines;
      this.readAt = new Date();
      this.reading = false;
      cx.notify();
    });
  }

  call(cx, t, label, args) {
    if (this.busy) return;
    this.busy = label;
    flash(`${label} → #${number(t.address)} …`);
    cx.spawn(async (cx) => {
      try {
        const r = await hc(args);
        if (r.code === 0) flash(`${label} → #${number(t.address)} ${code(t.space_name)}.${t.tab_index} ${tr("已送达", "HEARD")}`, true);
        else flash(`${label} ${tr("失败", "FAILED")}: ${firstLine(r.stderr || r.stdout)}`, false);
      } catch (e) {
        flash(`${label} ${tr("失败", "FAILED")}: ${String(e)}`, false);
      }
      this.busy = null;
      cx.notify();
      cx.timer.after(1200, (cx) => {
        this.readStatus = null; // force a fresh read
        cx.notify();
      });
    });
  }

  fire(cx, t) {
    const text = this.text.trim();
    if (!text || !t) return;
    this.text = "";
    const args = ["send", ...(t.status === "blocked" ? ["--force"] : []), t.address, text];
    this.call(cx, t, tr("发送", "FIRE"), args);
  }

  key(e, cx, t) {
    const m = e.modifiers;
    if (e.key === "escape") {
      this.text = "";
      const p = focused()?.pane;
      if (p) run("pane.focus", { pane: p });
    } else if (e.key === "enter") this.fire(cx, t);
    else if (e.key === "backspace") this.text = m.alt || m.platform ? this.text.replace(/\S+\s*$/, "") : this.text.slice(0, -1);
    else if (m.control && e.key === "u") this.text = "";
    else if (e.key_char && !m.control && !m.platform) this.text += e.key_char;
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  render(cx) {
    const u = unit();
    const list = tickets();
    const t = current(list);
    if (t && (this.readVersion !== selectionVersion() || t.address !== this.readFor || t.status !== this.readStatus)) {
      this.read(cx, t);
    }
    return this.view(u, t);
  }

  /** The station for ticket `t` (null: the rail is empty). */
  view(u, t) {
    const on = this.focus.is_focused();
    const f = lastFlash();
    const blocked = t?.status === "blocked";
    const live = t && (t.status === "working" || blocked);

    const panel = root(u, v_flex().id("pass-expo").size_full().bg(C.steel).px(u(14)).py(u(12)).gap(u(10)));
    const head = h_flex()
      .flex_none()
      .gap(u(8))
      .items_center()
      .child(tape(u, tr("任务详情", "EXPO"), C.tapeBlue))
      .child(div().flex_1().min_w(0).truncate().text_color(C.muted).child(t ? `#${number(t.address)}  ${code(t.space_name)}.${t.tab_index}  ·  ${t.info?.space.machine ? t.info.space.machine.toUpperCase() : tr("本机", "LOCAL")}` : tr("还没选任务", "NO TICKET")));
    if (!t && tickets().length)
      return panel.child(head).child(div().text_color(C.muted).child(tr("点上方任务单，左边直接打字，右边看进展。", "Select a ticket to type in its terminal and see its latest output.")));
    if (!t)
      return panel
        .child(head)
        .child(div().text_color(C.muted).child(tr("派出任务后，进展会显示在上方。", "The rail is empty. NEW TICKET fires an agent with its first order.")))
        .child(plate(u, "pass-expo-new", tr("派新任务", "NEW TICKET"), () => openOrder(), { fill: C.lamp, ink: C.lampInk }));

    const order = (t.tab_name || "").toUpperCase();
    const title = clean(t.title);
    const task = taskLabel(t);
    const tab = String(t.tab_name ?? "").trim();

    const lines = this.lines.length ? this.lines : [
      this.reading ? tr("正在查看进展…", "READING THE STATION…") : tr("终端暂无输出", "NOTHING ON SCREEN YET"),
    ];
    const time = this.readAt
      ? [this.readAt.getHours(), this.readAt.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":")
      : "";
    const strip = v_flex()
      .flex_1().min_h(u(90)).min_w(0).rounded(u(7))
      .border_1().border_color(C.brushed).bg(C.steelLo).overflow_hidden()
      .child(
        h_flex().flex_none().h(u(39)).px(u(12)).gap(u(9)).items_center()
          .border_b(u(1)).border_color("#303841")
          .child(div().flex_none().font_weight(600).text_color(C.text).child(tr("最新进展", "LATEST OUTPUT")))
          .child(div().flex_1().min_w(0).truncate().text_size(u(12)).text_color(C.muted).child(time))
          .child(div().id("pass-reread").flex_none().cursor_pointer().px(u(4))
            .text_color("#8BC2FF").hover((s) => s.text_color("#C5E2FF"))
            .on_click((_e, cx) => {
              this.readStatus = null;
              cx.notify();
            })
            .child(this.reading ? tr("读取中…", "READING…") : tr("刷新", "REFRESH"))),
      )
      .child(
        v_flex().id("pass-output-" + t.address).flex_1().min_w(0).min_h(0)
          .px(u(13)).py(u(11)).gap(u(6)).overflow_y_scrollbar()
          .text_size(u(13)).line_height("21px")
          .children(lines.map((line) => {
            const meta = /^(?:[│└├↳]|file:|[A-Za-z]:[\\/]|~?\/|\s*\d{1,2}:\d\d\b)/i.test(line.trimStart());
            return div().flex_none().min_w(0).w_full().whitespace_normal()
              .text_color(meta || !this.lines.length ? "#ABB9C8" : "#DDE4EC")
              .child(line);
          })),
      );

    const gate = (ok, el) => (ok ? el : el.opacity(0.35));
    const yes = gate(
      blocked,
      plate(u, "pass-yes", tr("确认当前选项", "YES CHEF"), (_e, cx) => blocked && this.call(cx, t, tr("确认当前选项", "YES CHEF"), ["keys", t.address, "enter"]), {
        fill: C.lamp,
        ink: C.lampInk,
        h: 40,
        size: tr(13, 15),
        tip: blocked ? tr("向终端发送回车，请先核对选中的内容", "Answer the waiting prompt: Enter") : tr("只有对方在等你回复时才能确认", "Only for a CALL: the agent is waiting on you"),
      }),
    ).flex_1();
    const pick = (n) =>
      gate(
        blocked,
        plate(u, `pass-pick-${n}`, String(n), (_e, cx) => blocked && this.call(cx, t, tr(`选项 ${n}`, `PICK ${n}`), ["keys", t.address, String(n)]), {
          h: 40,
          px: tr(11, 14),
          size: tr(13, 15),
          tip: tr(`向终端发送数字 ${n}`, `Choose option ${n} on the waiting prompt`),
        }),
      );
    const hold = gate(
      live,
      plate(u, "pass-hold", tr("停止本轮", "HOLD"), (_e, cx) => live && this.call(cx, t, tr("停止本轮", "HOLD"), ["interrupt", "--timeout", "3", t.address]), {
        fill: C.call,
        ink: C.callInk,
        h: 40,
        size: tr(13, 15),
        tip: tr("让当前任务停下来，保留终端和已有输出", "Stop this turn (hc interrupt)"),
      }),
    );

    const field = h_flex()
      .id("pass-fire-field")
      .flex_1()
      .min_w(0)
      .h(u(34))
      .px(u(10))
      .items_center()
      .bg(C.steelLo)
      .border_1()
      .border_color(on ? "#71B6FF" : C.brushed)
      .rounded(u(3))
      .cursor_pointer()
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.focus.focus();
        cx.notify();
      })
      .child(div().flex_none().whitespace_nowrap().text_color(this.text ? C.text : C.dim).child(this.text || (on ? "" : tr("补充要求或回复问题…", "Order a follow-up for this station…"))))
      .when(on, (el) => el.child(div().flex_none().w(u(2)).h(u(16)).bg(C.lamp)));

    return panel
      .track_focus(this.focus)
      .on_key_down((e, cx) => this.key(e, cx, t))
      .child(head)
      .child(
        v_flex()
          .flex_none()
          .gap(u(4))
          .child(div().font_weight(600).text_size(u(17)).line_height("24px").text_color("#EEF3F9").max_h(u(48)).overflow_hidden().tooltip(tr(t.title || tab, order)).child(tr(task || tab, order) || tr("未命名任务", "NO ORDER")))
          .child(div().truncate().text_color(C.muted).child(tr(task && tab !== task ? tab : "", title || t.program?.name || "")))
          .child(
            h_flex()
              .gap(u(8))
              .items_center()
              .child(statusBadge(u, t.status))
              .child(div().flex_1().min_w(0).truncate().text_color(C.muted).child(`${ago(t.since)}${tr("", " ON THE RAIL")}  ·  ${(t.program?.name ?? "").toUpperCase()}`)),
          ),
      )
      .child(strip)
      .child(h_flex().flex_none().gap(u(6)).child(yes).child(pick(1)).child(pick(2)).child(pick(3)))
      .child(h_flex().flex_none().gap(u(6)).child(field).child(plate(u, "pass-fire", tr("发送", "FIRE"), (_e, cx) => this.fire(cx, t), { fill: C.lampDeep, ink: C.lampInk, h: 34, tip: tr("按回车发送给当前任务", "Send the follow-up (Enter)") })))
      .child(h_flex().flex_none().gap(u(6)).child(hold).child(div().flex_1()).child(plate(u, "pass-go", tr("回到终端", "GO TO STATION"), () => run("agent.focus", { terminal: t.address }), { h: 40, tip: tr("回到左侧终端打字", "Focus this agent's terminal") })))
      .child(div().flex_none().h(u(18)).truncate().text_color(f ? (f.ok ? C.line : C.call) : C.dim).child(f ? f.msg : tr("这里只显示最近 9 行。点「刷新」查看新进展。", "Calls go to the selected ticket, on its own machine.")));
  }
}
