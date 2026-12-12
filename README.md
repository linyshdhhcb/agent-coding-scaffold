<div align="center">

# Agent Coding Scaffold

**让 Coding Agent 在项目里读到开发规范，让团队用同一套命令验收代码。**

![Node.js 24](https://img.shields.io/badge/Node.js-24-39754A?logo=nodedotjs&logoColor=white)
![Profiles 9](https://img.shields.io/badge/Profiles-9-2563EB)
[![Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-475569)](LICENSE)

[快速开始](#快速开始) · [开源集成与来源](#开源集成与来源) · [技术栈](#技术栈) · [接入已有项目](#接入已有项目) · [使用指南](docs/usage.md)

</div>

ACS 是一个本地 CLI。选择技术栈配置（Profile）后，ACS 会生成项目骨架、开发规范、Agent 入口和可执行的检查。已有仓库也可以先预览变更，再决定是否接入。

| 开发阶段 | 你可以做什么 | 命令 |
| --- | --- | --- |
| 创建项目 | 生成源码、测试、工具配置和 Agent 指引 | `acs init` |
| 开始任务 | 根据任务类型和文件路径筛选相关规则 | `acs context` |
| 提交前 | 检查本机工具版本，运行格式、测试和构建检查 | `acs doctor` · `acs verify` |
| 更新规范 | 预览文件差异和冲突，保留受控区块外的修改 | `acs update --dry-run` |

## 快速开始

准备 **Node.js 24、npm 和 Git**。以下示例从源码打包安装 ACS，再创建一个 TypeScript HTTP 服务。

```powershell
git clone https://github.com/linyshdhhcb/agent-coding-scaffold.git
cd agent-coding-scaffold
npm ci
npm pack
npm install --global ./agent-coding-scaffold-0.1.0.tgz
```

选择新目录或空目录。首次安装依赖需要能访问 npm 仓库，或已有完整缓存。

```powershell
acs init ../orders --profile ts-node-service --agents codex,claude --install
acs doctor ../orders
acs context ../orders --task bugfix --paths src/app.ts
acs verify ../orders --preset ci
```

在 `orders` 目录中，打开 `AGENTS.md`（Codex）或 `CLAUDE.md`（Claude Code）即可查看项目指引。其他 Agent 可在初始化时加入 `generic`，然后显式读取 `AGENT-GUIDE.md`。

**如何看验收结果？** `quick` 根据变更快照选择局部检查，`ci` 执行项目锁定的完整检查。每次运行的原始输出和产物保存在 `.acs/reports/<run-id>/`。退出码 `3` 表示必要检查受阻或未运行。[查看全部退出码](docs/usage.md#ci-与退出码)

## 开源集成与来源

ACS 的[上游清单](upstreams.lock.json)记录了 7 个项目的提交版本、审阅文件和采用理由。**ArchUnit 是两个 Java 模板的直接依赖**。其余 6 个项目提供了设计参考，相关机制由 ACS 独立实现，无需安装这些项目。

| GitHub 仓库 | 采用方式 | 在 ACS 中的用途 |
| --- | --- | --- |
| [TNG/ArchUnit](https://github.com/TNG/ArchUnit) | Maven 测试依赖 | 在 Java CLI 和 Spring Boot 模板中用测试约束架构依赖 |
| [affaan-m/ECC](https://github.com/affaan-m/ECC) | 规则分层 | 区分通用规范和语言规则，按适用范围选择内容 |
| [buildermethods/agent-os](https://github.com/buildermethods/agent-os) | 规范索引 | 将选中的规则包编成统一索引，供不同 Agent 读取 |
| [obra/superpowers](https://github.com/obra/superpowers) | 完成前验证 | 逐项记录本次检查证据，保留尚未解决的阻塞项 |
| [github/spec-kit](https://github.com/github/spec-kit) | 配置与更新 | 校验配置标识，更新前比对磁盘上的实际文件 |
| [bmad-code-org/BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) | 架构评审 | 单独审查接口契约变更的影响，避免仅凭构建成功判定兼容 |
| [bmad-code-org/bmad-module-game-dev-studio](https://github.com/bmad-code-org/bmad-module-game-dev-studio) | 游戏工程规范 | 固定引擎版本和导出目标，分别记录内容检查与引擎实测结果 |

Java 模板还随附 [Apache Maven Wrapper](https://github.com/apache/maven-wrapper) 3.3.4 启动脚本，使用 Maven 3.9.11。更多细节见[复用对照表](docs/research/reuse-map.md)、[上游审计](docs/research/upstream-audit.md)和[第三方声明](THIRD_PARTY_NOTICES.md)。

## 技术栈

用 `acs profiles list` 查看本地可选配置。将快速开始中的 `ts-node-service` 替换为下表的 Profile，并准备对应工具链。

| Profile | 生成内容 | Windows 验证记录 |
| --- | --- | --- |
| [java-maven-cli](templates/java-maven-cli) | JDK 25 命令行应用 | 已通过架构测试、构建和 JAR 运行 |
| [java-spring-boot-service](templates/java-spring-boot-service) | JDK 25 · Spring Boot 服务 | 已通过启动和 HTTP 请求测试 |
| [go-http-service](templates/go-http-service) | Go 1.24+ HTTP 服务 | 已通过格式、vet、测试、编译和 HTTP 请求 |
| [ts-node-service](templates/ts-node-service) | TypeScript · Node.js 24 服务 | 已通过类型检查、测试和编译后运行 |
| [js-node-service](templates/js-node-service) | JavaScript · Node.js 24 服务 | 已通过静态检查、测试和独立目录运行 |
| [python-fastapi-service](templates/python-fastapi-service) | Python 3.12 · FastAPI 服务 | 已通过类型检查、测试、wheel 安装和 ASGI 请求 |
| [godot-2d](templates/godot-2d) | Godot 4.4.1 场景与导出配置 | 内容检查通过，待编辑器与导出验证 |
| [unity-2d](templates/unity-2d) | Unity 6000.0.42f1 场景与 EditMode 测试 | 内容检查通过，待编辑器验证 |
| [cocos-2d](templates/cocos-2d) | Cocos Creator 3.8.5 场景与 Web 构建配置 | 内容检查通过，待 Creator 验证 |

> Linux 实测和 Agent 真实新会话验证仍未完成。各平台、编辑器和 Agent 的验证范围见[支持矩阵](docs/support-matrix.md)。

## 接入已有项目

以包含 `go.mod`、HTTP 源码和测试的 Go 服务为例，先预览 ACS 将新增或修改的文件。

```powershell
acs attach ../existing --profile go-http-service --agents codex --dry-run
```

确认差异后执行接入。后续修改 `.acs/config.yaml` 时，用 `update` 预览并应用更新。

```powershell
acs attach ../existing --profile go-http-service --agents codex --apply
acs update ../existing --dry-run
acs update ../existing --apply
```

ACS 不迁移业务代码。若项目缺少该 Profile 所需的框架或检查入口，CLI 会报告兼容性错误。遇到托管内容冲突或更新中断时，参阅[冲突处理与恢复](docs/usage.md#接入和更新)。

## 开发与贡献

[架构设计](docs/architecture.md) · [贡献指南](docs/contributing.md) · [实施进度与验收记录](docs/implementation/STATUS.md)

<details>
<summary>展开查看源码构建与发布检查命令</summary>

```powershell
npm ci
npm run build
node dist/acs.mjs --help
npm run typecheck
npm run lint
npm run format
npm test
npm run test:release
```

Windows 受限环境若拒绝创建 workspace 符号链接，可用 `npm ci --workspaces=false` 安装根目录工具。开发时使用的 `.reference-repos/` 和 `.acs-dev/` 均不随 CLI 分发。

</details>

## 许可证

ACS 原创代码、规范和模板采用 [Apache-2.0](LICENSE)。再分发时请保留适用的 [NOTICE](NOTICE) 和[第三方声明](THIRD_PARTY_NOTICES.md)。`init` 和 `attach` 会将相关声明写入 `.acs/licenses/`，你可以为自己编写的业务代码选择许可证。
