# 在目标 Herdr App 上安装 The Pass ZH

这个仓库提供可以直接使用的 Herdr App 布局，名称为 `pass-zh`。用户要求安装、复刻或迁移本仓库的调度台时，使用仓库提供的实际代码。图中任务是示例，保留目标电脑自己的终端和数据。仅询问仓库内容时，直接解释用途。

## 确认目标

1. 确认用户指定的是新版 Herdr App。检查 `herdr-app --version`、`hc --version` 和 `herdr-app status`，记录原布局名，避免在输出中贴出会话内容。
2. 找到目标配置目录。优先使用该窗口对应的 `HERDR_APP_HOME`，否则用 `~/.config/herdr-app`。阅读当地的 `AGENTS.md`、存在时的 `AGENTS.local.md`，以及仓库的 `README.md`、`RECIPE.md`、安装脚本和待安装文件。多实例时先确认实际目标。
3. 说明插件会根据用户操作启动终端、通过 `hc` 读取所选终端的输出、发送文字和按键或中断一轮任务。连接远端时命令可作用于对应机器。布局本身不需要用户提供密钥，不主动向第三方上传会话。

## 安装和切换

获取 https://github.com/davidLi17/herdr-pass-zh 的默认分支，在含有本文件的仓库根目录执行适用的命令。先确认目标目录中没有被占用的同名项。

- Windows PowerShell 用 `.\Install.ps1 -Activate`。
- macOS 或 Linux 用 `sh ./install.sh --activate`。
- 用户只要求安装、不切换时省略激活参数。脚本受限时按 README 手动复制四项，保留目录结构，无需修改执行策略。
- 已安装且文件一致时直接复用。比较时可忽略 Herdr 自动生成的类型声明和 `jsconfig.json`。同名项存在用户改动时保留原件，按本机规则另取未占用名称并同步修改布局、主题、插件路径与弹窗引用，或向用户确认升级方式。

只需安装 `mods/pass-zh/`、`themes/pass-zh.json`、`layouts/pass-zh.svg`、`layouts/pass-zh.json`。不要把仓库的 AGENTS.md 覆盖到 Herdr 配置目录。保留其他布局、快捷键、共享状态、工作区、账号与会话。无需重启 Herdr Core，预览图无需复制到应用内。

## 验收

- 对目标插件目录执行 `herdr-app check <目标插件目录>`。Windows PowerShell 可将输出传给 `Out-String`，紧接着检查 `$LASTEXITCODE`。
- 切换后用 `herdr-app status` 核实 `layout` 为 `pass-zh`，检查 `errors` 和窗口。验证中文顶栏有四个可筛选状态，右上角有 English。未运行助手时允许空票架。
- 不用真实任务发送、确认或中断来试功能。可用 `node --experimental-vm-modules tests/dashboard.cjs` 在仓库中验证模拟交互。
- 向用户报告安装位置、当前布局、已验证和未验证的部分，以及切回原布局的命令 `herdr-app do layout.switch --name <原布局名>`。
