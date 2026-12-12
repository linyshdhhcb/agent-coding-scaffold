# 实施与验收状态

截至 2026-12-12，Windows 已运行 ACS 安装包及全部 9 个 Profile 的验证入口。6 个 Profile 通过完整工具链验证。当前未达到规格要求的整体验收条件。

| 阶段 | 功能结果 | 未满足条件 |
|---|---|---|
| [P0](P0-upstreams.md) | 7 库已从本地审阅并锁定真实 SHA，六库逐文件核对远端 blob，ECC 目录测试通过 | 已完成 |
| [P1](P1-cli.md) | CLI、严格 schema、继承与冲突、运行器、证据与退出码已验证 | 已纳入本地发布检出 |
| [P2](P2-java.md) | Java CLI 与 Spring 两条链路完成正、负例；三种 Agent 入口已生成 | 两个原生 Agent 的新会话受阻 |
| [P3](P3-attach-update.md) | 已有 Go 项目、用户内容保留、冻结检查、事务中断恢复、真实样例开发已验证 | 其他既有工程须满足各 Profile 声明的入口条件 |
| [P4](P4-services.md) | Go、TS、JS、Python 完整通过，Python 已实测锁定版本的 mypy 与 wheel 安装 | windows/386 不支持可选 Go race |
| [P5](P5-engines.md) | 三个独立引擎工程、检查计划和静态资源关系已验证 | 缺编辑器，实际导入、交互、测试与导出受阻 |
| [P6](P6-release.md) | 实际 npm tarball 从源码外安装和运行；含 Windows shim | Linux 实机验证受阻 |

## Git 状态

目标目录的 `.git` 受会话权限保护。发布用的独立本地检出保留 `main` 提交和 GitHub origin。最初的实现以已验证的快照导入，后续上游审计、Python 验收和开源发行修改分别提交。

## 验收入口

[27 个场景的逐项结论](acceptance.md) · [机器可读证据摘要](verification.json) · [各 Profile 与 Agent 支持矩阵](../support-matrix.md) · [上游逐库审计](../research/upstream-audit.md)

.acs-dev/release/smoke.json 记录从发行包执行的命令结果；具体生成项目、原始 stdout/stderr、JUnit XML 和构建产物留在 .acs-dev/ 中。上游逐文件复核结果见 P0 记录。
