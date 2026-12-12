# A01—A27 验收

结果仅覆盖本次实际命令、测试进程和机器。原始报告索引见 verification.json。工具缺失与功能失败分开记录。

| ID | 状态 | 观察结果 |
|---|---|---|
| A01 | passed | 已逐库核对 7 个本地 origin、HEAD、工作树和所读文件，ECC 目录测试 7 项通过 |
| A02 | passed | Java 25 从空目录初始化，经 Wrapper 构建、测试及运行 JAR |
| A03 | passed | 加入 Forbidden.java 后 ArchUnit 真实返回 1 |
| A04 | passed | 修改任务 ID 后原有 JUnit 行为断言失败 |
| A05 | passed | 在独立生成仓库为 GET /health 先写失败用例，再实现并通过完整验证，功能提交 be049de |
| A06 | passed | 既有 Go fixture 的 AGENTS.md、团队 CI 和业务文件在接入后保留 |
| A07 | passed | 重复 attach --apply、update --dry-run 的变更集为空 |
| A08 | passed | 保留用户独立修改；两边同时修改规则时预览列出路径，apply 返回 2 |
| A09 | passed | 实际 CLI 在原子替换 AGENTS.md 后强制退出；下一进程回滚并重新应用成功 |
| A10 | passed | 已执行循环 Profile、重复 ID、不存在父项和冲突检查定义负例 |
| A11 | passed | 缺引擎和缺 mypy 会返回受阻；无测试用例及缺当前运行产物不能通过 |
| A12 | passed | 注入 Go 格式差异后 gofmt 原始码 0，ACS 退出 1 |
| A13 | passed（执行契约） | 分别以 36、32、34 运行测试子进程，成功码且具有新产物才能通过。Creator 实际构建见 A20 |
| A14 | passed（Windows） | 源码外安装包在中文、空格和 & 路径创建服务并验证。独立的 Java 同类路径运行 Wrapper 与行为测试通过 |
| A15 | passed | 从本地 tarball 离线安装，调用安装生成的 acs.cmd 完成代表性命令链 |
| A16 | partial | 两入口定位同一规则源；Codex app-server 权限及 Claude API DNS 阻塞新会话 |
| A17 | passed | 四个服务各自完成初始化、依赖检查、测试、构建及产物运行。Python 在新虚拟环境通过包括 mypy 的 6 项检查 |
| A18 | blocked | 已验证 Godot 资源引用，缺少编辑器与导出实测 |
| A19 | blocked | 已验证 Unity 场景 GUID 和程序集引用，缺少 Editor 编译、测试和构建 |
| A20 | blocked | 已验证 Cocos 场景 UUID、脚本 ID 和构建绑定，缺少 Creator 构建及导出交互 |
| A21 | partial | 真实子进程超时、AbortSignal 取消与非零退出已测。Windows 终端 Ctrl+C 实验确认后代进程退出，progress.json 保留未完成状态；宿主直接结束控制台，未观察到 CLI 正常返回 130。Linux 尚未实测 |
| A22 | passed（判定） | 空套件、仅跳过、损坏 XML、缺当前运行证据、无适用必需项均无法得到成功 |
| A23 | passed | 发行白名单与发布检出的 Git 追踪名单已核对，开发缓存和参考仓库均被排除 |
| A24 | passed（路径） | 非法模板路径经 CLI 拒绝；另检查父级遍历、保留名、绝对路径；未实测所有 Windows reparse point 类型 |
| A25 | passed | 修改另一个安装副本里的检查命令，旧项目仍按原快照执行；显式更新后新命令失败被传播 |
| A26 | passed | 生成忽略块；在临时仓库强制跟踪 local.json 后 CLI 确实提示；CRLF 转换不改逻辑基线 |
| A27 | passed（汇总） | 已检验可选失败加必需通过组合总体返回 0，必需失败、阻塞、异常的优先级各自有效 |

通过从源码运行 npm test 复验 CLI、更新事务、内容和证据契约。通过 npm run test:release 复验安装包。独立工具链结果及故意破坏源码后的报告 ID 见 [verification.json](verification.json)。
