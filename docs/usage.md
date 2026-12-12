# 使用指南

## 创建和验证

```powershell
acs profiles list --json
acs init ./orders --profile ts-node-service --agents codex,claude,generic --install
acs doctor ./orders --json
acs rules list ./orders
acs rules explain common.evidence --project ./orders
acs context ./orders --task bugfix --paths src/app.ts
acs verify ./orders --preset quick --json
acs verify ./orders --preset ci --json
```

init 接受新目录或空目录。写入的业务源码归用户所有。quick 按快照选取局部检查及其依赖；ci 执行完整的已锁定范围。报告保存在 .acs/reports/<run-id>/，包括原始输出和本次生成的产物。Java Bash/PowerShell 启动时让 JAVA_HOME 和 PATH 指向同一个 JDK 25。需要指定 Maven settings.xml 时，可通过 Maven 3.9 的 MAVEN_ARGS 设置。已安装系统 Maven 的机器也可在 local.json 的 toolPaths.maven 指定可执行文件。

## 接入和更新

```powershell
acs attach ./existing --profile go-http-service --agents codex --dry-run
acs attach ./existing --profile go-http-service --agents codex --apply
acs update ./existing --dry-run
acs update ./existing --apply
```

预览显示新增、差异、冲突、识别到的 CI、Agent 入口及已跟踪的本地状态。Go 支持接入含 HTTP 源码、go.mod 和真实测试的既有模块；其检查为格式、vet、测试及全模块构建，独立服务的启动方式由项目维护。其他完整 Profile 需要满足相应框架和模板检查入口。缺少这些入口的项目会收到兼容性错误。ACS 不迁移项目的框架或业务代码。

修改 .acs/config.yaml 后先预览再应用。覆盖规则包含 target、body、reason、source 四个字段。用户对受控块以外的修改将保留。更新双方同时修改了同一托管文本时，CLI 列出冲突路径。先保存自己的修改，与 .acs/baselines/ 中上次版本比较，确定需要保留的正文，再用项目覆盖表达最终决定。事务中断后运行 `acs recover . --apply` 回滚，再重新预览。备份位于 .acs/backups/。项目目录移除后，这些本地备份也将随之移除。

## 引擎项目

可在生成目录内创建 .acs/local.json，例如 `{"toolPaths":{"godot":"C:/Tools/Godot/Godot.exe"}}`。Unity 和 Creator 对应键为 unity 和 cocos。先在正确版本的编辑器里打开生成的项目，再执行 doctor、verify。Godot 需要对应 Windows 导出模板。Unity 需要 Windows Standalone 模块和可用许可证，手动打开 Assets/Scenes/Counter.unity。Creator 手动打开 assets/Counter.scene，使用 `acs install .` 安装 Playwright，并在项目中执行 `npx playwright install chromium` 配备浏览器。每次点击应增加屏幕上的计数。

## CI 与退出码

生成的 GitHub Actions 同时配置 Windows 和 Linux。使用私有发行包时，仓库变量 ACS_PACKAGE 应指向 CI 可读取的受信固定 tarball；默认名称需要有相应的 npm 发行版。引擎仍需要配置具备相应工具和许可证的 runner。仓库分支保护由维护者配置。

| 退出码 | 含义 |
|---|---|
| 0 | 请求范围通过 |
| 1 | 必需检查失败 |
| 2 | 参数、配置、所有权或快照冲突 |
| 3 | 所需验证受阻或未运行 |
| 4 | 执行器、超时或报告异常 |
| 130 | 用户取消 |

所有命令均可使用 --help 和 --non-interactive。可选检查的失败记录在结果内，整体退出码只汇总当前范围适用的必需检查。
