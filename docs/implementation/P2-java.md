# P2 Java 与 Agent 入口

java-maven-cli、java-spring-boot-service 各自提供可打包示例、JUnit 行为测试、架构测试和启动断言。采用 JDK 25、Maven Wrapper 3.3.4、Maven 3.9.11、ArchUnit 1.4.2、Spring Boot 3.5.14。Wrapper 启动器来自本机已有的 Apache only-script 文件，保留原始许可证，并将发行版固定为已缓存的 3.9.11。

系统 Maven 构建成功后，Wrapper 起初因离线缓存的仓库标识不同而失败；指向现有 Maven settings 后实际构建。Spotless 揭示了 Java 源文件的混合换行，修复模板后再次通过。独立回归实验引入 domain 到入口的依赖，以及改变业务结果，各自导致相应检查失败。

两个原生 Agent 的入口文件已验证。Codex 启动 app-server 遭拒绝，Claude Code 访问模型服务 DNS 失败。会话结果保留为 blocked。
