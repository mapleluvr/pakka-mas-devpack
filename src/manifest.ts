import type { ExtensionManifest, ExtensionAction } from "@pakka/protocol/extensions";
import {
	empty,
	activitiesInput,
	activitiesSchema,
	historyQuerySchema,
	historyPageSchema,
	inboxSchema,
	replyInput,
	memberSchema,
	receiptInput,
	receiptSchema,
	steerInput,
	textInput,
	viewSchema,
} from "./browser/contract.ts";
const action = (
	id: string,
	permission: ExtensionAction["permission"],
	effect: ExtensionAction["effect"],
	input: ExtensionAction["input"],
	output: ExtensionAction["output"],
	scope: ExtensionAction["scope"] = "conversation",
): ExtensionAction => ({ id, version: 1, scope, permission, effect, timeoutMs: 5000, input, output });
/** Inert source of the delivered manifest. It neither imports native services nor activates any facet. */
export const manifest: ExtensionManifest = {
	api: 1,
	id: "mas-devpack",
	version: "0.3.0",
	title: "MAS DevPack",
	metadata: {
		description: "为 Agent 提供 MAS 工具，为人提供成员 Conversation 资源与授权查询。",
		publisher: "Pakka",
		source: "@pakka/mas-devpack",
		interaction:
			"宿主按需装配 Agent 工具与 Backend 资源。成员通过普通 Conversation 页面访问；旧 Board 已退出。",
		capabilities:
			"按当前权限登记、发现、通信、查询原回执与管理成员。Agent grants、Telegraph 和人类资源适配由本插件维护。",
	},
	facets: {
		agent: "profiles.js",
		backend: "backend.js",
		client: "client.js",
	},
	services: ["mas"],
	actions: [
		action("view", "read", "read", empty, viewSchema, "app"),
		action("history", "read", "read", historyQuerySchema, historyPageSchema, "app"),
		action("activities", "read", "read", activitiesInput, activitiesSchema, "app"),
		action("inspect", "read", "read", empty, memberSchema),
		action("send", "send", "model", textInput, receiptSchema),
		action("steer", "steer", "model", steerInput, receiptSchema),
		action("inbox", "send", "read", empty, inboxSchema),
		action("reply", "send", "model", replyInput, receiptSchema),
		action("receipt", "read", "read", receiptInput, receiptSchema),
		action("withdraw", "send", "write", receiptInput, receiptSchema),
		action("abort", "manage", "write", empty, memberSchema),
		action("retire", "manage", "write", empty, memberSchema),
	],
	commands: [],
	interfaces: [],
};
