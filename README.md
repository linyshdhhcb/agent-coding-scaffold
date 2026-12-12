# Agent Coding Scaffold

ACS 是一个本地 CLI，用于生成项目、接入已有代码库、为 Coding Agent 装配规范，以及执行项目锁定的检查。开发者使用 Node.js 24 和 npm。普通用户可以直接安装本项目打出的 tarball。

## 快速开始

```powershell
npm ci
npm pack
npm install --global ./agent-coding-scaffold-0.1.0.tgz
acs profiles list
acs init ./demo --profile java-maven-cli --agents codex,claude
acs doctor ./demo --json
acs verify ./demo --preset ci --json
```

Java 示例要求 JDK 25。Wrapper 会使用 Maven 3.9.11。首次构建需要可访问的 Maven 仓库或已缓存的依赖。JavaScript、TypeScript 和 Python 项目可以使用 `acs install ./demo` 安装依赖。

## 从源码运行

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

Windows 受限环境如果拒绝 workspace 符号链接，可用 `npm ci --workspaces=false` 安装根开发工具。运行时已打包在单个 CLI 内。

## 交付范围

| 用途 | 入口 |
|---|---|
| 查找 Profile、接入限制、升级及恢复 | [使用指南](docs/usage.md) |
| 9 个 Profile 的实测结果、Agent 和 OS 边界 | [支持矩阵](docs/support-matrix.md) |
| 规则、模板、事务、执行器 | [架构](docs/architecture.md) |
| 上游版本和复用依据 | [上游审计](docs/research/upstream-audit.md) |
| P0—P6 和验收证据 | [实施状态](docs/implementation/STATUS.md) |
| 扩展新规则和模板 | [贡献指南](docs/contributing.md) |

参考仓库和本地报告分别位于 .reference-repos/ 和 .acs-dev/。产品运行不依赖这两个目录。

## 许可证

ACS 的原创 CLI、规范和模板采用 Apache-2.0，允许商业使用、修改和再分发，并包含贡献者的专利授权。再分发时请保留适用的许可与归属声明。[LICENSE](LICENSE) · [NOTICE](NOTICE) · [第三方声明](THIRD_PARTY_NOTICES.md)

`acs init` 和 `acs attach` 将适用声明写入 `.acs/licenses/`。已有项目保留自己的根许可证，使用者可为独立编写的业务代码选择协议。
