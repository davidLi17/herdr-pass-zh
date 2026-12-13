# Herdr 中文调度台 · The Pass ZH

把多个编程助手的任务排成一列小票。点一张票，左侧终端获得输入焦点，右侧同时显示进展。适用于 [Herdr App](https://github.com/herdrdev/herdr-app)，内含完整布局、插件、主题、字体和安装脚本。默认中文，右上角可切换 English。

[![中文调度台。七张任务小票中，第一张正在等待用户确认订单导出格式。左侧终端和右侧详情显示同一个问题。](preview.png)](preview.png)

*图中是虚构的订单系统开发任务。安装后显示目标 Herdr App 自己的工作区、终端和任务。*

## 把它装到另一台 Herdr App

在目标电脑上打开一次 Herdr App，然后把下面这句话发给能操作这台电脑的编程助手。仓库中有 [安装指引](AGENTS.md) 和 [完整界面说明](RECIPE.md)，无需另发截图或以前的聊天记录。

```text
请把 https://github.com/davidLi17/herdr-pass-zh 里的中文调度台安装到这台电脑的 Herdr App。先读仓库和本机的 AGENTS.md，保留已有布局、快捷键和终端，切换到 pass-zh 并验证。
```

**安装前请了解**　插件能通过 Herdr Core 的命令行工具 `hc` 读取选中终端、发送文字和按键、中断当前一轮，也能在选定工作区新开终端。详见 [终端操作](mods/pass-zh/expo.js) 和 [新建任务](mods/pass-zh/order.js)。安装不需要复制别人的会话、账号、密钥或机器配置。

## 自己安装

先确认终端能运行 `herdr-app --version` 和 `hc --version`。打开目标 Herdr App 并保持窗口运行。在可信目录获取仓库，或者[下载 ZIP](https://github.com/davidLi17/herdr-pass-zh/archive/refs/heads/main.zip) 后解压，进入包含 `RECIPE.md` 的文件夹。

```sh
git clone https://github.com/davidLi17/herdr-pass-zh.git
cd herdr-pass-zh
```

**Windows · PowerShell**

```powershell
.\Install.ps1 -Activate
```

**macOS / Linux · 终端**

```sh
sh ./install.sh --activate
```

不加激活参数时只安装并检查插件，保留当前画面。Windows 可加 `-WhatIf` 预览。两种脚本都优先使用 `HERDR_APP_HOME`，默认是 `~/.config/herdr-app`。脚本遇到同名项会停止，原版 `pass` 和中文版 `pass-zh` 可以共存。

如果目标电脑已经装过这个版本，可以直接切换并检查。

```sh
herdr-app do layout.switch --name pass-zh
herdr-app status
```

确认 `layout` 为 `pass-zh`，并检查 `errors`。没有运行中的编程助手时，票架可能为空。普通终端不会自动变成演示任务。

## 怎么用

| 状态 | 小票标记 | 你可以做什么 |
| --- | --- | --- |
| 等我回复 | 橙色感叹号 | 核对完整提示，回复问题或确认选项 |
| 进行中 | 蓝色呼吸圆点 | 点开查看当前进展 |
| 已完成 | 绿色对勾 | 检查这一轮的结果，查看后可能转为待命 |
| 待命 | 灰色空心圆 | 需要时追加任务 |

- **筛选**　点顶栏状态只看这一类，再点一次或点「显示全部」恢复。筛选保留当前输入对象。
- **后台任务**　用 `hc run --bg` 启动、仍在运行且报告任务状态的助手，即使还没有标签页，也会显示「后台」小票。点击才会把已有终端接入新标签页。列表按包含机器名的完整地址去重，普通 shell 和已退出的终端不会作为后台任务计入。
- **切换**　金色外框表示当前选中的小票。单击切换终端和详情，迟到的旧预览不会覆盖新内容。
- **查看**　右侧显示最近 9 行非空输出。切换任务、状态变化和操作后会重新读取，也可手动刷新。
- **回复**　「确认当前选项」会发送回车，数字按钮发送相应的数字。先核对提示，尤其是授权请求。「发送」在等待回复时会用 `hc send --force`。「停止本轮」调用 `hc interrupt`。
- **派新任务**　选工作区，再选 Claude Code、Codex 或普通终端。对应工具需要预先装在目标机器上。Codex 使用 `--no-daemon`。
- **语言**　选择会保存在目标电脑。中文模式优先显示任务标题，Persona 任务的小票会省略末尾的目录编号。普通 Herdr 任务也可使用，无需安装 Persona。

## 手动安装、切回和卸载

如果脚本不可用，将以下四项按原有相对路径复制到 Herdr App 配置目录。先复制插件，最后放布局 JSON。保留字体许可文件，遇到同名项请先核对。

```text
mods/pass-zh/
themes/pass-zh.json
layouts/pass-zh.svg
layouts/pass-zh.json
```

在目标配置目录中运行 `herdr-app check ./mods/pass-zh`，通过后执行前面的切换命令。回到默认布局用 `herdr-app do layout.switch --name main`。卸载时先切走，再移除上述四项即可。语言偏好由 Herdr 保存在本机。

## 开发和验证

[RECIPE.md](RECIPE.md) 说明布局结构、颜色和交互。使用 Node.js 22 或更新版本即可运行模拟测试，无需安装 npm 依赖。

```sh
node --experimental-vm-modules tests/dashboard.cjs
```

测试覆盖中英文切换、四种状态筛选、单击聚焦、预览乱序返回和资源引用。测试使用虚构任务，不连接真实终端。主要在 Windows 上验证，macOS 和 Linux 尚未实机验收。

## English quick start

Open Herdr App once. Download this repository, review the mod, then run `.\Install.ps1 -Activate` in PowerShell or `sh ./install.sh --activate` in a POSIX shell. Click **English** in the header. Use `herdr-app do layout.switch --name main` to return to the default layout.

Click a status to filter the rail, or a ticket to focus its terminal. The detail pane reads the selected terminal and can send text, keys and interrupts through `hc`. Review the full prompt before confirming. This layout uses the target machine’s own sessions. The preview contains fictional examples.

## 来源和许可

基于 [isaacin42 的 The Pass](https://github.com/isaacin42/herdr-layouts/tree/73bf616382d6b5c0ae5f73edf3cd122c4f51cda9/pass) 改编。代码采用 [Apache License 2.0](LICENSE)，改动见 [NOTICE](NOTICE)。[Space Mono](mods/pass-zh/fonts/OFL-SpaceMono.txt) 和 [VT323](mods/pass-zh/fonts/OFL-VT323.txt) 保留各自的 SIL Open Font License 1.1。
