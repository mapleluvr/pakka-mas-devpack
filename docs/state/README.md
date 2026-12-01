# MAS DevPack 当前契约

[MAS DevPack API](../reference/MAS-DEVPack-API.md) 是当前工具、Telegraph、profile、宿主 contribution 和资源服务契约；[Agent 规范](../../openspec/specs/mas-devpack/spec.md)维护原生 invocation、权限、生命周期与回执要求。

MAS 核心属于 Pakka 的 `@pakka/mas`。本仓拥有实际使用的工具、人的适配、资源服务与后续可视化，直接消费上游公开能力。宿主通过 `contributions` 选择本仓工厂；通用 server 无 DevPack 专属配置或强制依赖。

旧 Board、team 命令、member sheet 和 WebUI facet 已退出。Backend/Conversation source 保留原资源、历史、输入、配置和回执，当前包的 Agent-only 入口无需 UI 运行时。固定验收与迁移形成过程见 [extraction](../changes/extraction.md)。
