# P1 CLI 与执行器

已实现 npm workspaces、Commander 命令、严格 TypeScript、Zod 模型和发行 schema。Profile 和规则包按依赖图解析；未声明的包、循环、冲突、错误类型均给出失败。ProcessRunner 使用 execa、超时与取消，并根据工具退出状态、适用范围和独立证据判定结果。

验收入口为 npm run typecheck、npm run lint、npm run format、npm test；执行结果见 verification.json。Windows 缺少创建 workspace 链接的权限时通过 npm ci --workspaces=false 安装根依赖，构建后的程序没有 workspace 运行时依赖。
