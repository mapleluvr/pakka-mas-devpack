# 独立仓库迁移验证

日期：2026-12-01。候选：本仓首次领域迁移提交，来源 Pakka `cb6756395062f2ed095f75297757146f9f1f4814`。固定上游依赖身份见 `vendor/pairing.json` 和锁文件。环境：Windows、Node.js 24.15.0，隔离目录、本机确定性 HTTP；未使用真实凭据或付费模型。

独立标准安装、构建、类型检查及 AST/声明/exports 边界检查通过。测试 44/44。真实 server/private worker、工具权限上限、原 Session 重开、Backend/Conversation source、原输入回执、跨 Session 同号隔离和撤权。仓外 Agent/worker、普通成员资源重开与无 WebUI/React/Astryx 的 headless 安装通过。短路径 CLI 问题由上游入口文件身份修复，Runtime 持久路径未改。

Pakka 已退出原领域目录与专用装配，公共 MAS 核心仍留在 Pakka。测试 fixture 由本仓维护并消费公开打包 SDK。检查了完整交付文件与 vendor；没有混入凭据、Session 数据库、日志或证据包。GitHub 仓库公开与 npm 发布分别管理，npm 自动发布仍关闭。

本地完整证据包：`mas-devpack-evidence.tgz`，20892489 bytes，SHA-256 `feb6213dfb1e313db079eac68f947982fe7c9c8d1d1452c48bb4e63e12810ca3`。包在工作区私有备份中保留，含原始失败和后续结果；未上传 GitHub。固定输入身份与本记录提交号分别保存。
