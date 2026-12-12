# P3 已有项目与更新

使用 tests/fixtures/existing-go 验证已有 HTTP 模块接入，包含团队自己的 AGENTS.md、CI 和业务代码。预览不写盘，应用保留原有内容，重复执行不重复插入。三方比较、共享块、配置快照、跟踪状态提示、独占锁、原子替换和中断回滚均通过独立命令测试。受控元数据发生非预期更改时会报冲突。

在单独的生成项目 .acs-dev/accept/agent-feature-v2 中，根据 AGENTS.md 和 context 为 GET /health 增加 204 响应。先运行失败测试，再实现，最后通过完整 Go 检查并成功提交。样例仓库的功能 commit 为 be049dea1c4341c090bada9b2c244e9651e52f9e。此提交仅属于样例。
