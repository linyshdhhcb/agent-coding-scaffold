# P6 本地发行

npm pack 生成可安装的单包，入口为 dist/acs.mjs。scripts/release-smoke.mjs 在源码目录以外建立临时目录，安装 tarball，调用 npm 安装生成的 Windows 命令入口，执行帮助、Profile 枚举、init、attach、explain、context、verify、update 及配置变更后的复验。检查发行白名单排除开发缓存和参考仓库，保留 Java Wrapper、Node 模板锁文件、schema 和许可证。

发行文件和机器可读安装验收结果位于 .acs-dev/release/。源码目录之外的临时安装在验收后清理。

Linux CI 已配置；本机 WSL 和 Docker Linux 引擎均拒绝访问，尚无实际 Linux 运行证据。未向 npm 或 Git 远端发布。
