// Run from the repository root with node --experimental-vm-modules tests/dashboard.cjs
// These test doubles record the mod's view commands. No Herdr session or network access is needed.
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const modPath = path.join(root, "mods", "pass-zh");
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
let motion = [],
  shown = [],
  colors = [],
  wrapped = [],
  scrollAreas = [],
  lang,
  cb,
  nodes = {},
  texts = [],
  calls = [],
  pending = [],
  jobs = [];
function elem() {
  let id, wrap = false,
    el = new Proxy(
      {},
      {
        get(_, k) {
          return (...args) => {
            if (k === "id") id = args[0];
            if (k === "whitespace_normal") wrap = true;
            if (k === "whitespace_nowrap") wrap = false;
            if (k === "child" && wrap && typeof args[0] === "string") wrapped.push(args[0]);
            if (k === "overflow_y_scrollbar") scrollAreas.push(id);
            if (k === "loop") motion.push(args);
            if (k === "bg") colors.push(args[0]);
            if (k === "on_click" && id === "pass-language") cb = args[0];
            if (k === "on_click" && id) nodes[id] = args[0];
            if (k === "when" && args[0]) args[1](el);
            if (k === "child" && typeof args[0] === "string") texts.push(args[0]);
            return el;
          };
        },
      },
    );
  return el;
}
const tickets = ["working", "done", "idle", "blocked"].map((status, i) => ({
  address: "t1" + i,
  space_name: "Web",
  tab: "tab",
  tab_name: "Persona",
  program: { name: "Codex" },
  tab_index: 1,
  title: "检查首页 Demo " + i,
  status,
}));
const workspaceList = [{ id: "s", name: "Web", active: true, tabs: [{ id: "tab", index: 1 }] }];
const spaces = () => workspaceList;
const core = [];
const attached = [];
let platform = 'windows';
const fake = {
  window: () => (platform ? { platform } : null),
  shared: (key) => lang,
  setShared: (key, v) => {
    assert.equal(key, "pass-zh.uiLanguage");
    lang = v;
  },
  agents: () => tickets,
  terminals: () => core,
  spaces,
  home: () => "",
  panes: () => [],
  props: () => ({}),
  setAgentOrder: (arr) => (shown = [...arr]),
  hc: (args) =>
    new Promise((resolve, reject) => {
      assert.equal(args[0], "read");
      pending.push({ args, resolve, reject });
    }),
  run: (cmd, args) => {
    if (cmd === "terminal.keep") {
      assert.equal(args.place, "tab");
      attached.push(args.terminal);
      return;
    }
    assert.equal(cmd, "agent.focus");
    calls.push(args.terminal);
  },
  openOverlay(spec) {
    assert.equal(spec.mod, "pass-zh");
    assert.equal(spec.props.role, "order");
  },
  closeOverlay() {},
  nextCommand() {},
  focused() {},
};
const cx = {
  timer: { after() {}, every() {} },
  spawn() {},
  notify() {},
  stop_propagation() {},
  focus_handle() {
    return {
      focus() {},
      is_focused() {
        return false;
      },
    };
  },
};
const layout = JSON.parse(fs.readFileSync(path.join(root, "layouts", "pass-zh.json"), "utf8"));
assert.equal(layout.theme, "pass-zh");
assert(fs.existsSync(path.join(root, "themes", layout.theme + ".json")));
assert(fs.existsSync(path.join(root, layout.preview)));
assert.deepEqual(
  [...JSON.stringify(layout).matchAll(/"mod":"([^"]+)"/g)].map((m) => m[1]),
  Array(4).fill("pass-zh"),
);
const mods = {};
for (const [key, obj] of Object.entries({
  "gpui-kit": {
    div: elem,
    image: (src) => {
      assert(fs.existsSync(path.join(root, src)), src);
      return elem();
    },
    View: class {},
  },
  "gpui-base": {
    h_flex: elem, v_flex: elem,
    ScrollHandle: { new: () => ({ scroll_to_item(i) { this.last = i; } }) },
  },
  herdr: fake,
})) {
  mods[key] = new vm.SyntheticModule(Object.keys(obj), function () {
    for (let [k, x] of Object.entries(obj)) this.setExport(k, x);
  });
}
for (const n of ["kit", "order", "expo", "header", "rail", "station", "main"]) {
  const name = "./" + n + ".js";
  mods[name] = new vm.SourceTextModule(fs.readFileSync(path.join(modPath, n + ".js"), "utf8"), {
    identifier: name,
  });
}
(async () => {
  const entry = mods["./main.js"];
  await entry.link((id) => mods[id]);
  await entry.evaluate();
  const api = mods["./kit.js"].namespace;
  for (const [os, face] of [
    [null, "Microsoft YaHei UI"],
    ["macos", "PingFang SC"],
    ["linux", "Noto Sans CJK SC"],
    ["windows", "Microsoft YaHei UI"],
  ]) {
    platform = os;
    assert.equal(api.ticketFont(), face);
  }
  for (const [tab, title, expected] of [
    ["persona", "任务一 | todo_a1b2c3d4e5f6", "任务一"],
    ["persona", "修复崩溃 | task-todo_1234567...", "修复崩溃"],
    ["persona", "任务 | 分组", "任务 | 分组"],
    ["demo", "测试 | todo_1a2b3c", "测试 | todo_1a2b3c"],
  ])
    assert.equal(api.taskLabel({ tab_name: tab, title }), expected);
  const [head, rail, expo, station, order] = ["header", "rail", "expo", "station", "order"].map(
    (n) => new mods["./" + n + ".js"].namespace.default(),
  );
  head.init({}, cx);
  rail.init({}, cx);
  expo.init({}, cx);
  order.init({}, cx);
  const draft = "长任务说明 ".repeat(30);
  const pathLine = "file: /demo/" + "long-path/".repeat(15) + "report.txt";
  order.key({ key: "text", key_char: draft, modifiers: {} }, cx);
  order.render(cx);
  assert.equal(order.text, draft);
  assert.equal(order.editor.last, 1);
  assert(scrollAreas.includes("pass-order-input"));
  assert(scrollAreas.includes("pass-order-stations"));
  assert(wrapped.some((value) => value.startsWith(draft)));
  assert(colors.includes("#1b1f23") && colors.includes("#193962"));
  assert(!colors.includes("#f6f1e3"));
  order.key({ key: "u", modifiers: { control: true } }, cx);
  assert.equal(order.text, "");
  // A different workspace can move into the same row while the user types.
  workspaceList.unshift({ id: "other", name: "Docs", tabs: [] });
  order.render(cx);
  assert.equal(order.stationId, "s");
  assert.equal(order.stations.last, 1);
  order.key({ key: "up", modifiers: {} }, cx);
  assert.equal(order.stationId, "other");
  workspaceList.shift();
  order.text = "example draft";
  order.fire();
  assert.equal(order.err, "请重新选择工作区。");
  assert.equal(calls.length, 0);
  assert.equal(order.text, "example draft");
  order.key({ key: "down", modifiers: {} }, cx);
  assert.equal(order.stationId, "s");
  order.text = "";
  expo.lines = [pathLine];
  expo.view((x) => x, tickets[0]);
  assert(scrollAreas.includes("pass-output-t10"));
  assert(wrapped.includes(pathLine));
  assert(!colors.includes("#f6f1e3"));
  assert(colors.includes("#121518"));
  expo.lines = [];
  console.log("PASS: dark panels, selected workspace, wrapped draft and scrollable output");
  for (const zh of [true, false, true]) {
    texts = [];
    head.render(cx);
    rail.render(cx);
    expo.view((x) => x, null);
    for (const t of tickets) expo.view((x) => x, t);
    station.view(
      (x) => x,
      { pane: "p", cwd: "demo", status: "working", program: { name: "pwsh" } },
      null,
    );
    order.cook = 0;
    order.render(cx);
    order.cook = 2;
    order.render(cx);
    const expected = zh
      ? [
          "调度台",
          "等我回复",
          "进行中",
          "已完成",
          "待命",
          "English",
          "派新任务",
          "确认当前选项",
          "停止本轮",
          "分屏",
          "具体做什么",
          "打开终端 (Enter)",
          "检查首页 Demo 2",
        ]
      : [
          "THE PASS",
          "CALL",
          "ON THE LINE",
          "ORDER UP",
          "ON HOLD",
          "中文",
          "NEW TICKET",
          "YES CHEF",
          "HOLD",
          "SPLIT",
          "GO TO STATION",
          "FIRE  (ENTER)",
        ];
    for (const label of expected) assert(texts.includes(label), label);
    assert(!texts.includes("任务单") && !texts.includes("FIRE IT TO THE LINE"));
    assert.equal(api.isChinese(), zh);
    console.log(zh ? "zh" : "en", texts.length, "rendered labels OK", api.ago(Date.now() - 63000));
    if (zh && lang === "zh-CN") break;
    cb({}, cx);
  }
  nodes["pass-new"]({}, cx);
  console.log("Language round trip, local assets and order dialog OK", lang);
  const redraw = () => {
    nodes = {};
    motion = [];
    texts = [];
    colors = [];
    head.render(cx);
    rail.render(cx);
  };
  const filterOn = (k) => {
    nodes["pass-filter-" + k]({}, cx);
    redraw();
  };
  redraw();
  assert.equal(motion.length, 2);
  for (const t of tickets) {
    filterOn(t.status);
    assert.equal(api.statusFilter(), t.status);
    assert.deepEqual(shown, [t.address]);
    assert.equal(Object.keys(nodes).filter((id) => id.startsWith("pass-ticket-")).length, 1);
    assert.equal(motion.length, t.status === "working" ? 2 : 1);
    assert(colors.includes(api.STATES[t.status].accent));
    filterOn(t.status);
    assert.equal(shown.length, 4);
  }
  filterOn("blocked");
  filterOn("working");
  assert.deepEqual(shown, ["t10"]);
  tickets[0].status = "done";
  redraw();
  assert.equal(motion.length, 0);
  assert.equal(shown.length, 0);
  assert(texts.includes("暂无「进行中」任务"));
  assert.equal(calls.length, 0);
  assert.equal(pending.length, 0);
  nodes["pass-clear-filter"]({}, cx);
  tickets[0].status = "working";
  redraw();
  assert.equal(shown.length, 4);
  assert.equal(api.statusFilter(), null);
  for (const state of Object.keys(api.STATES)) {
    const style = api.STATES[state];
    for (const render of [
      () =>
        expo.view(
          (x) => x,
          tickets.find((a) => a.status === state),
        ),
      () =>
        station.view(
          (x) => x,
          { pane: "p", cwd: "demo", status: state, program: { name: "Codex" } },
          null,
        ),
    ]) {
      colors = [];
      texts = [];
      motion = [];
      render();
      assert(colors.includes(style.dark));
      assert(texts.includes(style.zh));
      assert.equal(motion.length, state === "working" ? 1 : 0);
    }
  }
  console.log(
    "PASS: all 4 filters, totals, toggle, clear, empty, working-only motion, detail and pane badges",
  );
  redraw();
  const ctx = { ...cx, spawn: (fn) => jobs.push(fn(ctx)) };
  const show = () => {
    texts = [];
    expo.render(ctx);
  };
  const pick = (id, n = 1) => {
    const count = calls.length;
    nodes["pass-ticket-" + id]({ click_count: n }, ctx);
    assert.equal(api.selected(), id);
    assert.equal(calls.length, count + 1);
    assert.equal(calls.at(-1), id);
    show();
    assert.equal(pending.at(-1).args.join(" "), "read " + id);
    assert.equal(expo.readFor, id);
    assert.equal(expo.reading, true);
  };
  const finish = async (i, output) => {
    pending[i].resolve({ code: 0, stdout: output });
    await jobs[i];
  };
  show();
  assert.equal(calls.length, 0);
  assert.equal(pending.length, 0);
  filterOn("working");
  pick("t10");
  assert.equal(texts.includes("检查首页 Demo 0"), true);
  show();
  assert.equal(pending.length, 1);
  await finish(0, "first");
  assert.deepEqual(expo.lines, ["first"]);
  filterOn("done");
  show();
  assert.equal(api.selected(), "t10");
  assert.equal(calls.length, 1);
  assert.equal(pending.length, 1);
  pick("t11");
  nodes["pass-clear-filter"]({}, cx);
  redraw();
  assert.deepEqual(expo.lines, []);
  assert.equal(expo.readAt, null);
  pick("t12");
  await finish(2, "newer");
  await finish(1, "stale");
  assert.deepEqual(expo.lines, ["newer"]);
  assert.equal(expo.readFor, "t12");
  pick("t12");
  await finish(3, "fresh");
  assert.deepEqual(expo.lines, ["fresh"]);
  pick("t13");
  pick("t10");
  pick("t13");
  await finish(6, "latest");
  pending[4].reject(new Error("stale error"));
  await jobs[4];
  await finish(5, "stale");
  assert.deepEqual(expo.lines, ["latest"]);
  assert.equal(expo.readFor, "t13");
  tickets[1].address = "remote/t15";
  rail.render(ctx);
  pick("remote/t15");
  await finish(7, "remote output");
  assert.deepEqual(expo.lines, ["remote output"]);
  tickets[1].status = "idle";
  show();
  assert.equal(calls.length, 8);
  await finish(8, "updated");
  assert.deepEqual(expo.lines, ["updated"]);
  assert.equal(expo.reading, false);
  assert.equal(pending.length, 9);
  assert.equal(calls.length, 8);
  console.log(
    "PASS: one-click focus + preview, repeat click, local & remote, A-B-A, late success and error, background status no focus, no input sent",
  );
  // The app can show "idle" for a completion already seen on this screen.
  core.push(
    { address: "t12", state: "live", status: "done" },
    { address: "t80", state: "live", status: "working", name: "frame-render", status_ms: 1200 },
    { address: "lab/t80", state: "live", status: "working", name: "frame-render" },
    { address: "t82", state: "live", status: "done", name: "audio" },
    { address: "t83", state: "live", status: null, program: { name: "shell" } },
    { address: "t84", state: "finished", status: "working" },
  );
  redraw();
  assert.equal(api.agentRows().length, tickets.length + 3);
  assert.equal(api.agentRows().find((a) => a.address === "t12").status, "idle");
  assert.equal(api.tickets().find((a) => a.address === "t80").since, 1200);
  assert(texts.includes("frame-render") && texts.includes("LAB"));
  assert(!shown.includes("t83") && !shown.includes("t84"));
  assert.equal(texts[texts.indexOf("进行中") + 1], "3");
  filterOn("working");
  assert.deepEqual([...shown].sort(), ["lab/t80", "t10", "t80"]);
  assert.equal(attached.length, 0);
  assert.equal(calls.length, 8);
  const localClick = nodes["pass-ticket-t80"];
  nodes["pass-ticket-lab/t80"]({}, ctx);
  assert.deepEqual(attached, ["lab/t80"]);
  show();
  assert.equal(pending[9].args.join(" "), "read lab/t80");
  await finish(9, "remote preview");
  tickets.push({ ...tickets[0], address: "lab/t80" });
  redraw();
  assert.equal(shown.filter((x) => x === "lab/t80").length, 1);
  nodes["pass-ticket-lab/t80"]({}, ctx);
  assert.equal(calls.at(-1), "lab/t80");
  core[1].state = "finished";
  localClick({}, ctx);
  assert.equal(api.selected(), "lab/t80");
  assert.equal(attached.length, 1);
  assert.equal(calls.length, 9);
  console.log("PASS: background counts, filter, machine IDs, attach once, status precedence, stale clicks");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
