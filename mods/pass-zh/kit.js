// Modified by davidLi17 for The Pass ZH (2026-12-12). Based on isaacin42/The Pass, Apache-2.0.
// The Pass's kit: the line's palette (stainless steel, ticket paper, the heat
// lamp), the two faces (VT323 for thermal tickets, Space Mono for label-maker
// tape), the ticket order on the rail, and the one selection every role shares.
//
// Pixels: sizes go through u(n) so the bundled faces land on whole pixels at
// any app zoom (the way Herdr 98 does it).

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { shared, setShared, spaces, agents, terminals, home, run, window as appWindow } from "herdr";

const LANG = "pass-zh.uiLanguage";
export function isChinese() {
  return shared(LANG) !== "en";
}

export function toggleLanguage() {
  setShared(LANG, isChinese() ? "en" : "zh-CN");
}

export function tr(zh, en) {
  return isChinese() ? zh : en;
}

function chineseFont() {
  const platform = appWindow()?.platform; // No active window during a standalone mod check.
  if (platform === "macos") return "PingFang SC";
  if (platform === "linux") return "Noto Sans CJK SC";
  return "Microsoft YaHei UI";
}

export function ticketFont() {
  return tr(chineseFont(), TICKET);
}

export const C = {
  steel: "#1b1f23",
  steelHi: "#2a3036",
  steelLo: "#121518",
  brushed: "#3a4148",
  railHi: "#c9d0d6",
  railLo: "#7d868e",
  paper: "#f6f1e3",
  paperShade: "#e9e1cb",
  ink: "#24211c",
  inkSoft: "#5d564a",
  lamp: "#ffb347",
  lampDeep: "#e8892a",
  lampInk: "#2a1604",
  call: "#d7332b",
  callInk: "#fff3ef",
  line: "#7fc1a6",
  text: "#e9ecee",
  muted: "#a7afb6",
  dim: "#8f989f",
  tapeBlack: "#141414",
  tapeRed: "#b5231c",
  tapeBlue: "#1f4f8f",
};

export const TICKET = "VT323";
export const TAPE = "Space Mono";

export function unit() {
  // Herdr already scales mod px by the app zoom (AGENTS.md), so sizes pass
  // through as designed; dividing by zoom made content outgrow its block.
  return (n) => n;
}

export function root(u, el, size = 12) {
  return el.font_family(tr(chineseFont(), TAPE)).text_size(u(tr(size + 1, size))).line_height(`${u(size + 4)}px`).text_color(C.text);
}

// Same signal on dark steel and light paper, with contrasting text for each.
export const STATES = {
  blocked: { zh: "等我回复", en: "CALL",        accent: "#F97316", dark: "#462C1E", light: "#FFB478", paper: "#FFDEBA", ink: "#923A05" },
  working: { zh: "进行中",   en: "ON THE LINE", accent: "#3B82F6", dark: "#19385F", light: "#9BCBFF", paper: "#D1E6FF", ink: "#104C9D" },
  done:    { zh: "已完成",   en: "ORDER UP",    accent: "#22C55E", dark: "#163B30", light: "#85E7AB", paper: "#D1F4DB", ink: "#116239" },
  idle:    { zh: "待命",     en: "ON HOLD",     accent: "#94A3B8", dark: "#303944", light: "#CAD3DF", paper: "#E2E7ED", ink: "#48576B" },
};

function signal(u, state, color, animate) {
  const dot = div().flex_none().w(u(9)).h(u(9)).rounded(u(5));
  if (state === "idle") return dot.border_2().border_color(color);
  if (state === "working") {
    dot.bg(color);
    return animate ? dot.loop("opacity", { from: 0.42, to: 1, period: 1800 }) : dot;
  }
  const check = state === "done";
  return div().flex_none().flex().items_center().justify_center()
    .w(u(13)).h(u(13)).rounded(u(7)).bg(color)
    .text_color("#101B25").font_family(check ? "Segoe UI Symbol" : "Segoe UI")
    .font_weight(700).text_size(u(11)).line_height("13px").child(check ? "✓" : "!");
}

// Only the four counted header badges are interactive.
export function statusBadge(u, state, { paper = false, count } = {}) {
  const style = STATES[state] ?? STATES.idle;
  const label = tr(style.zh, style.en);
  const header = count != null;
  const active = header && statusFilter() === state;
  const muted = header && !active && count === 0;
  const text = paper ? style.ink : muted ? "#96A0AC" : style.light;
  const bg = paper ? style.paper : muted ? "#262C32" : style.dark;
  const badge = h_flex().flex_none().items_center().justify_center()
    .h(u(header ? 28 : 20)).gap(u(header ? 6 : 4)).px(u(header ? 9 : 5))
    .rounded(u(header ? 6 : 4)).bg(bg).text_color(text)
    .font_family(tr(chineseFont(), "Segoe UI"))
    .font_weight(600).text_size(u(header ? 13 : tr(12, 11)))
    .line_height("16px").whitespace_nowrap()
    .child(signal(u, state, muted ? "#7D8794" : style.accent, !muted && count !== 0))
    .child(div().flex_none().child(label));
  if (!header) return badge;
  return badge.id("pass-filter-" + state).cursor_pointer()
    .border_1().border_color(active ? style.light : muted ? "#37404A" : style.accent + "70")
    .hover((s) => s.border_color(style.light))
    .child(div().flex_none().ml(u(2)).text_size(u(16)).font_family(TAPE)
      .font_weight(700).text_color(muted ? text : "#F6FAFF").child(String(count)))
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => {
      cx.stop_propagation();
      toggleFilter(state);
    })
    .tooltip(active ? tr("再次点击显示全部任务", "Click again to show all tickets")
                    : tr("只看「" + label + "」", "Show only " + label));
}

// ---- names

const WORD = /[A-Za-z0-9]+/g;

/** A space's station code: "web-app-server" -> "WAS", "api2" -> "API2". */
export function code(name) {
  const words = String(name ?? "").match(WORD) ?? [];
  if (!words.length) return tr(String(name || "默认").slice(0, 2), "HOME");
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words.map((w) => w[0]).join("").slice(0, 4).toUpperCase();
}

/** The ticket number: the terminal's own number, "dev-vm/t12" -> 12. */
export function number(address) {
  const m = String(address ?? "").match(/(?:^|\/)t([a-z0-9]+)$/i);
  return m ? m[1].padStart(2, "0") : "--";
}

export function clean(s) {
  return String(s ?? "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
}

// Persona's terminal title may include its task folder. Keep the complete title in the tooltip.
export function taskLabel(t) {
  const title = String(t.title ?? "").trim();
  if (!/^persona(?:-\d+)?$/i.test(t.tab_name ?? "")) return title;
  return title.replace(/\s+\|\s+(?:task-)?todo_[a-f0-9]{6,}(?:\.{3}|…)?$/i, "").trim() || title;
}

/** Time on the rail, the way a kitchen screen counts it: 45S, 12M, 3H07. */
export function ago(ms) {
  if (ms == null) return "--";
  const s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (s < 60) return `${s}${tr("秒", "S")}`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}${tr("分钟", "M")}`;
  const h = Math.floor(m / 60);
  if (h < 48) return tr(`${h}时${m % 60}分`, `${h}H${String(m % 60).padStart(2, "0")}`);
  return `${Math.floor(h / 24)}${tr("天", "D")}`;
}

export function tabInfo(tabId) {
  for (const s of spaces()) for (const t of s.tabs) if (t.id === tabId) return { space: s, tab: t };
  return null;
}

export function shortPath(cwd) {
  if (!cwd) return "";
  const h = home();
  const p = cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
  const parts = p.split(/[\\/]/).filter(Boolean);
  return parts.length > 2 ? `…/${parts.slice(-2).join("/")}` : p;
}

// ---- the rail's order: calls pulled to the front, then the line by fire
// time (oldest first), the holds, and ORDER UP at the pass end.

const RANK = { blocked: 0, working: 1, idle: 2, done: 3 };

// Herdr puts only attached agents in agents(). Preserve their view-local
// status (a seen completion becomes idle), then add live Core reporters.
// The complete address includes the machine; a display name is not unique.
export function agentRows() {
  const rows = new Map(agents().map((a) => [a.address, a]));
  for (const t of terminals()) {
    if (t.state !== "live" || !t.address || rows.has(t.address)) continue;
    if (!Object.hasOwn(STATES, t.status)) continue;
    const machine = t.address.includes("/") ? t.address.split("/")[0] : null;
    const name = t.name || t.template || "";
    rows.set(t.address, {
      address: t.address, status: t.status, program: t.program,
      background: true, machine, tab_name: name,
      title: t.title || name || t.program?.name || t.address,
      since: t.status_ms || t.created_ms || null,
    });
  }
  return Array.from(rows.values());
}

export function ticketLocation(t) {
  return t.background ? tr("后台", "BG") : code(t.space_name) + "." + t.tab_index;
}

export function ticketMachine(t) {
  return (t.machine || t.info?.space.machine)?.toUpperCase() || tr("本机", "LOCAL");
}

export function tickets() {
  const tabs = new Map();
  for (const space of spaces()) {
    for (const tab of space.tabs) tabs.set(tab.id, { space, tab });
  }
  return agentRows()
    .map((a) => {
      if (a.background) return a;
      const info = tabs.get(a.tab);
      const since = a.status === "working" ? info?.tab.working_since : info?.tab.changed_at;
      return { ...a, info, since: since ?? null };
    })
    .sort((a, b) => (RANK[a.status] ?? 2) - (RANK[b.status] ?? 2) || (a.since ?? Infinity) - (b.since ?? Infinity));
}

// ---- the selected ticket, shared by the rail and the expo station.
// Kept on globalThis (one JS runtime for every copy), with waiters so a copy
// redraws itself when another copy changes the selection: no setShared, so
// picking a ticket doesn't re-render every mod in the window.

function store() {
  return (globalThis.__herdrPassZh ??= { sel: null, waiters: [], flash: null });
}

// Filtering changes only the rail. Never change keyboard focus or pick a
// different recipient when a ticket leaves the filter (e.g. done -> idle).
export function statusFilter() {
  return store().filter ?? null;
}

export function toggleFilter(state) {
  store().filter = statusFilter() === state ? null : state;
  wake();
}

export function visibleTickets(list) {
  const filter = statusFilter();
  return filter ? list.filter((t) => t.status === filter) : list;
}

export function selected() {
  return store().sel;
}

export function selectionVersion() {
  return store().selectionVersion ?? 0;
}

export function select(address) {
  // Resolve again on click: a background terminal may have been attached
  // or closed since the rail was drawn. Never start a replacement process.
  const target = agentRows().find((a) => a.address === address);
  if (!target) return;
  if (target.background) run("terminal.keep", { terminal: address, place: "tab" });
  else run("agent.focus", { terminal: address });
  const s = store();
  if (s.sel !== address) s.flash = null;
  s.sel = address;
  s.selectionVersion = selectionVersion() + 1;
  wake();
}

/** Feedback the expo shows after a call, kept with the selection. */
export function flash(msg, ok = true) {
  store().flash = msg ? { msg, ok, at: Date.now() } : null;
  wake();
}

export function lastFlash() {
  return store().flash;
}

function wake() {
  const s = store();
  const w = s.waiters;
  s.waiters = [];
  w.forEach((r) => r());
}

export function changed() {
  return new Promise((r) => store().waiters.push(r));
}

/** Only a user-selected ticket can request a terminal preview. */
export function current(list) {
  const sel = selected();
  return list.find((t) => t.address === sel) ?? null;
}

// ---- label-maker tape: white embossed caps on colored tape

export function tape(u, text, color = C.tapeBlack, o = {}) {
  return div()
    .flex_none()
    .h(u(o.h ?? 20))
    .px(u(o.px ?? 8))
    .flex()
    .items_center()
    .rounded(u(2))
    .bg(color)
    .border_t(u(1))
    .border_color("#ffffff22")
    .font_family(tr(chineseFont(), TAPE))
    .font_weight(700)
    .text_size(u(o.size ?? tr(12, 11)))
    .text_color(o.ink ?? "#f4f4f2")
    .child(text);
}

/** A kitchen button: a steel plate with a lit top edge; `color` fills it. */
export function plate(u, id, label, onClick, o = {}) {
  const fill = o.fill ?? C.steelHi;
  return div()
    .id(id)
    .flex_none()
    .h(u(o.h ?? 30))
    .px(u(o.px ?? 12))
    .flex()
    .items_center()
    .justify_center()
    .rounded(u(3))
    .bg(fill)
    .border_t(u(1))
    .border_b(u(2))
    .border_color(o.edge ?? "#00000066")
    .font_family(tr(chineseFont(), TAPE))
    .font_weight(700)
    .text_size(u(o.size ?? tr(13, 12)))
    .text_color(o.ink ?? C.text)
    .cursor_pointer()
    .hover((s) => s.opacity(0.88))
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((e, cx) => {
      cx.stop_propagation();
      onClick?.(e, cx);
    })
    .when(Boolean(o.tip), (el) => el.tooltip(o.tip))
    .child(label);
}

export { h_flex };
