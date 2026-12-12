# Herdr 中文调度台 · The Pass ZH

把并行任务排成一列小票，先找出谁在等你回复，再切到对应的终端。

**静态界面演示**　图中的任务、编号、路径和终端输出全部虚构。本仓库仅提供演示图和设计说明，不含插件源码或安装包。

[![中文调度台演示。七张任务小票中，第一张正在等待用户确认订单导出格式。左侧终端和右侧任务详情显示同一个问题。](preview.png)](preview.png)

## 读懂这张图

假设你在做一个订单系统，七个任务同时挂在调度台上。左上角有一个橙色的「等我回复」。点开这张小票，左边的终端就会显示要你决定的问题。

**订单应该导出为 Excel、CSV，还是两种都支持？**

右侧显示同一任务的最近进展。你可以在左边直接输入，也可以核对选项后，在右边回复。其余任务仍能从顶部看到。

| 状态 | 标记 | 你可以做什么 |
| --- | --- | --- |
| 等我回复 · 1 | 橙色感叹号 | 确认导出格式，让任务继续 |
| 进行中 · 3 | 蓝色圆点 | 查看搜索框、移动端导航和登录测试的进度 |
| 已完成 · 2 | 绿色对勾 | 检查开发环境说明和表格列宽修复结果 |
| 待命 · 1 | 灰色空心圆 | 需要时再安排下一项工作 |

## 交互设计

- **按状态筛选**　点顶部的状态，只看这一类小票。再点一次恢复全部。筛选时保留当前输入对象。
- **单击切换任务**　金色外框标出选中的小票，左边的终端和右边的详情一起切换。快速切换时，迟到的旧预览不会覆盖新内容。
- **用余光看进度**　每张小票顶部有一条状态色带，底部同时显示图标、文字和用时。设计中只有进行中的蓝点会缓慢呼吸，静态图展示其中一帧。

界面灵感来自 [isaacin42 的 The Pass](https://herdr.dev/layouts/isaacin42/herdr-layouts--pass/)，基于 [Herdr App](https://github.com/herdrdev/herdr-app) 的多终端工作方式设计。

## English

This is a static design demo of a Chinese-language task dashboard for Herdr App. All seven tickets, terminal messages and paths are fictional. The repository contains only the illustration and this description.
