# 上游审计

| 上游 | 已核对的版本 | 取证方式 |
|---|---|---|
| ECC | 4adeee6732a12d1540f49a4d50a38ce8c97f9a53 | 本地完整克隆，已运行目录测试 |
| agent-os | e892e61d322759165e7d9173e92c1010406c9f4d | 本地浅克隆，逐文件核对 Git blob |
| superpowers | 522986dabe61efd8bee711a6ffe30df679cf6195 | 本地浅克隆，逐文件核对 Git blob |
| spec-kit | 425e9b14305d3e19547f36b9371c849c96fe6a74 | 本地浅克隆，逐文件核对 Git blob |
| bmad-method | 5b9138e610fb5f9d16e302b4be3f5f031f440864 | 本地浅克隆，逐文件核对 Git blob |
| bmad-game-dev-studio | 1bea732e987ecf8d9c1b82695daf8b8c1954edf5 | 本地浅克隆，逐文件核对 Git blob |
| archunit | b15f4753ccd5ffa4815a953192c6b511c5a68b68 | 本地浅克隆，逐文件核对 Git blob |

ECC 的真实 origin、HEAD、许可和逐文件记录见 upstreams.lock.json。该版本含 rules/java/，其 Java skill 按构建文件选择框架。catalog.test.js 的 7 项断言在本地成功运行。没有引入依赖全局安装路径的 Hooks，也没有继承统一的 80% 覆盖率要求。

其余 6 个仓库均已从官方 origin 克隆。逐项复核本地 HEAD、干净工作树、源文件、测试或示例和许可证，并确认已审阅的 Git blob 与 remote-revisions.json 一致。7 个本地 HEAD、路径及采用理由见仓库根目录 upstreams.lock.json。Agent OS 在本次目录树中没有独立测试目录，检查了 profile 示例和安装脚本。

## agent-os

index-standards enumerates files and updates the index. inject-standards chooses entries explicitly or by task. ACS indexes locked documents and selects them locally without a model. The Bash project installer is excluded.

阅读文件 `LICENSE`、`config.yml`、`commands/agent-os/index-standards.md`、`commands/agent-os/inject-standards.md`、`scripts/project-install.sh`、`profiles/default/global/tech-stack.md`。

## superpowers

task-done writes its ledger only after the test command succeeds. The shell test exercises both success and failure. ACS records evidence per check and leaves failed tasks open.

阅读文件 `LICENSE`、`skills/verification-before-completion/SKILL.md`、`skills/executing-plans/scripts/task-done`、`tests/claude-code/test-executing-plans-scripts.sh`。

## spec-kit

The preset resolver orders sources and validates registry identifiers. The on-disk preset update test checks state after applying updates. ACS uses strict IDs and disk-based update tests, without a Python CLI dependency.

阅读文件 `LICENSE`、`src/specify_cli/presets/_resolver.py`、`templates/plan-template.md`、`tests/integration/test_preset_update_workflow.py`。

## bmad-method

Review skills render customized steps and expose a non-interactive mode. The customization test verifies actionable failure and Windows output encoding. ACS keeps review findings separate from mechanical evidence and does not install the renderer.

阅读文件 `LICENSE`、`TRADEMARK.md`、`skills/method/bmad-code-review/SKILL.md`、`tests/core-tools/bmad/test_resolve_customization.py`。

## bmad-game-dev-studio

The architecture checklist asks for explicit platform versions and decision coverage. The engine guides distinguish Unity EditMode from PlayMode and show Godot GUT fixtures. ACS uses engine-specific evidence; the Godot sample uses native scene assertions. Cocos is an independent adapter.

阅读文件 `LICENSE`、`src/workflows/3-technical/gds-game-architecture/checklist.md`、`src/agents/gds-agent-game-dev/gametest/knowledge/godot-testing.md`、`src/agents/gds-agent-game-dev/gametest/knowledge/unity-testing.md`。

## archunit

The JUnit 5 layer example uses noClasses and package dependency predicates. Maven verification reads test results. ACS declares ArchUnit 1.4.2 as a Maven test dependency, tests its own domain imports, and validates new Surefire reports.

阅读文件 `LICENSE`、`NOTICE`、`archunit-example/example-junit5/src/test/java/com/tngtech/archunit/exampletest/junit5/LayerDependencyRulesTest.java`、`archunit-maven-test/verification/TestResultTest.java`、`archunit-maven-test/pom.xml.template`。
