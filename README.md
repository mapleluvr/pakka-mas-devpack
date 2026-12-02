# @pakka/mas-devpack

MAS 的模型工具、Telegraph 指令、profile/grants 适配及人的资源服务。成员登记、消息投递、回执与生命周期由上游 `@pakka/mas` 提供；本仓通过公开包接口组合实际使用能力。

## 安装与开发

需要 Node.js 24+。本仓固定 vendor 中的上游 SDK 归档和 package-lock.json，无需 Pakka sibling checkout。

```sh
npm ci --ignore-scripts
npm run build
npm run check
npm run check:boundaries
npm test
npm run smoke:package
```

仓库独立维护；npm 自动发布保持关闭。安装消费可使用 `npm pack` 产物，并由宿主显式提供所需 peers。Agent-only 消费无需 WebUI、React 或 Astryx。

## 公开入口

| 出口 | 能力 |
| --- | --- |
| `@pakka/mas-devpack` | `createMasDevPack`：绑定真实 invocation 的 mas_* 工具与指令 |
| `/agent` | 批准 profile 到工具、Telegraph 与固定权限上限的映射 |
| `/server` | `masServerContribution`：直接 server / private worker 的显式装配 |
| `/workbench` | 成员、活动、交流、控制与原请求回执服务 |
| `/backend` | `masExtensionRoot`、`masWorkbenchService` 与普通 Conversation source |
| `/client`、`/pending` | 浏览器安全 DTO/decoder 与原请求待核对辅助能力 |
| `/skills/mas-telegraph/SKILL.md` | 显式加载的 Telegraph Skill |

```ts
import { masServerContribution } from "@pakka/mas-devpack/server";
const contributions = [masServerContribution({
  profiles: { researcher: ["discover", "send", "reply"] },
  telegraphByProfile: { researcher: { communication: true } },
})];
// 宿主传给 BootstrapConfig.contributions 或 WorkerConfiguration.contributions。
```

模块选择由可信宿主完成。工具执行保留原 Session、namespace、成员、owner/grants 和回执身份；未知结果按原 requestId 核对。退出 UI 不删除成员或撤回已经接纳的工作。

当前版本不注册旧 Board、team 命令、member sheet 或 WebUI facet。Backend 继续提供原成员的授权导航、历史、输入、配置与回执；新的可视化由后续插件设计承担。

完整契约见 [API](docs/reference/MAS-DEVPack-API.md)，应用脚本协作流程指南与可运行双角色示例见 [MAS Workflows](docs/guides/MAS-WORKFLOWS.md) 及 [examples/workflow.mjs](examples/workflow.mjs)，迁移来源与范围见 [迁移记录](docs/changes/extraction.md)。
