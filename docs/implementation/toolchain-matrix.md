# 工具链

| 项目 | 实际使用 |
|---|---|
| 主机 | Windows，PowerShell |
| CLI | Node.js 24.16.0，npm 11.13.0，TypeScript 5.9.3，@types/node 24.19.2 |
| 构建与模型 | esbuild 0.27.7、Commander 13.1.0、Zod 4.6.7、yaml 2.9.1、execa 9.6.1、saxes 6.0.0 |
| 检查 | Vitest 3.2.4、ESLint 9.39.4、Prettier 3.9.10 |
| Java | JDK 25；系统 Maven 3.9.6；官方 Wrapper 3.3.4 配 Maven 3.9.11 |
| 服务 | Go 1.24.10 windows/386、Fastify 5.12.8、Python 3.12.8、FastAPI 0.115.8 |
| Agent | Codex CLI 0.167.0-alpha.3.2，Claude Code 2.1.292，均已调用真实客户端 |

npm 依赖从本机已有包缓存解析并用包摘要校验；项目 lockfile 使用标准 registry URL。私有缓存及本机目录没有写入分发包。开发者复验具备联网条件时可以直接运行 npm ci。引擎版本为目标版本，实测状态见支持矩阵。
