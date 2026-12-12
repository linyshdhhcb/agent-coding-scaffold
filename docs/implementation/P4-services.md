# P4 语言包

Go、TypeScript、JavaScript、Python 各自有独立的模板、规范、安装或发现流程、正常测试及失败用例。Go 通过真实 HTTP 请求与格式负例；TS 与 JS 独立安装、测试和启动构建输出。Python 在 3.12 隔离环境中运行 Ruff、pytest、wheel 构建，并在全新环境安装 wheel 后通过 ASGI 请求断言。首次缺少 mypy 时，完整 CI 返回 3。补齐锁定的 mypy 1.15.0 后，从空目录重新初始化并安装，doctor 与 CI 均返回 0，格式、lint、类型、行为、wheel 与安装后 ASGI 验证全部通过。

从源码运行 node scripts/validate-profile.mjs <profile> 可在 .acs-dev/validation 开辟新目录，保存 init、install、doctor 和 verify 的输出。负例由 scripts/test-regression.mjs 在独立的 .acs-dev/accept/<profile> 样例上注入并恢复，复现前需先用对应 Profile 生成该目录。
