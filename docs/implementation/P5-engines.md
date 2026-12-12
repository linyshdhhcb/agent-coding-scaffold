# P5 游戏工程

- Godot 4.4.1 提供 2D 场景、按钮行为、headless 场景测试与 Windows 导出 preset。
- Unity 6000.0.42f1 提供可打开的场景、组件及 meta、Runtime/Editor/Tests 程序集、EditMode 测试及 BuildPipeline 调用。
- Cocos Creator 3.8.5 提供序列化场景、压缩脚本 ID、UUID/meta、运行时 UI 和 Playwright 导出交互测试。检查限定成功码 36 并要求本次生成的 index.html。

本机无这三个编辑器。已执行内容关系测试及三个项目的 doctor/verify；各引擎运行记录为 BLOCKED。scripts/test-regression.mjs 为三引擎分别提供计数增量错误的源码负例；因缺编辑器未能执行这些游戏负例。Cocos 的 32/34/36 和旧产物测试使用协议测试进程。安装真实引擎及平台组件后可在对应项目执行 acs verify . --preset ci。
