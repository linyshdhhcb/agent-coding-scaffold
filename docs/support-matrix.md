# 支持矩阵

Windows 实测环境为 Node 24.16.0、npm 11.13.0。9 个 Profile 均已实现并通过内容装配检查。下表的结果来自生成项目，游戏引擎栏保留运行阻碍。

| Profile | 工具链验证 | 实际执行结果 |
|---|---|---|
| java-maven-cli | passed | JDK 25，Maven Wrapper 3.9.11，构建、JUnit、ArchUnit、Spotless、JAR 运行 |
| java-spring-boot-service | passed | JDK 25，Spring Boot 3.5.14，包装、启动，真实 HTTP 健康、创建及列表请求 |
| go-http-service | passed | Go 1.24.10 windows/386，gofmt、vet、实际测试、编译、HTTP 请求 |
| ts-node-service | passed | npm ci、Prettier、ESLint、tsc、Node 测试、编译后 HTTP 服务 |
| js-node-service | passed | npm ci、Prettier、ESLint、Node 测试、独立输出目录 HTTP 运行 |
| python-fastapi-service | passed | Python 3.12.8 隔离环境，Ruff 格式与 lint、mypy 1.15.0、pytest、wheel 构建及全新环境的安装和 ASGI 请求全部通过 |
| godot-2d | blocked | 已生成 Godot 4.4.1 场景、行为测试和桌面导出配置。本机缺 Godot 编辑器及导出验证 |
| unity-2d | blocked | 已生成 Unity 6000.0.42f1 工程、场景、程序集、EditMode 测试及构建入口。本机缺 Unity Editor |
| cocos-2d | blocked | 已生成 Creator 3.8.5 场景、脚本、元数据、Web 构建与浏览器交互测试。本机缺 Creator；退出码适配另有单元验收 |

| Agent | 入口验证 | 真实新会话 |
|---|---|---|
| Codex | AGENTS.md 引用同一索引和工作流 | blocked，已安装 CLI 启动 app-server 时权限被拒绝 |
| Claude Code | CLAUDE.md 使用项目相对导入 | blocked，本机 CLI 请求模型端点遇到 ENOTFOUND |
| Generic | AGENT-GUIDE.md 可显式读取 | pending，未宣称原生自动发现 |

Windows 验证记录见 docs/implementation。Linux 工作流可运行于 ubuntu-latest，本机 WSL 与 Docker Linux 引擎均拒绝访问，Linux 实测仍待执行。未创建外部 CI 运行或向远端发布包。
