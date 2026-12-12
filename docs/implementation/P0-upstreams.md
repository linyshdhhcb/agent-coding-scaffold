# P0 上游审计

7 个官方仓库均已克隆至 `.reference-repos/`。ECC 为完整克隆，其余六库为浅克隆。首次执行时 DNS 失败，后续网络恢复后逐库补齐。ArchUnit 在 Windows 上启用仓库级 `core.longpaths` 后成功检出。

再次执行 `npm run sync:upstreams` 已核实全部仓库的根目录、origin、HEAD 和干净工作树。六个浅克隆的本地提交及所读文件的 blob 与先前远端记录逐项一致。执行 `node --test .reference-repos/ecc/tests/scripts/catalog.test.js` 后，目录查询、过滤、解析和错误处理共 7 项断言通过。

[锁定版本和阅读路径](../../upstreams.lock.json) · [各库复用依据](../research/upstream-audit.md) · [产品模块映射](../research/reuse-map.md)
