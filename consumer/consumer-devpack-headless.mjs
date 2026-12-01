import assert from "node:assert/strict";
import { createMasDevPack } from "@pakka/mas-devpack";
import { createMasProfilePacks, validateRetainedMasRoots } from "@pakka/mas-devpack/agent";
import { createMasWorkbench } from "@pakka/mas-devpack/workbench";
for (const name of [
	"@pakka/webui",
	"@pakka/webui-sdk",
	"react",
	"react-dom",
	"@astryxdesign/core",
	"preact",
	"@earendil-works/pi-coding-agent",
])
	assert.throws(() => import.meta.resolve(name), { code: "ERR_MODULE_NOT_FOUND" });
assert.equal(typeof createMasWorkbench, "function");
assert.equal(typeof validateRetainedMasRoots, "function");
const profiles = createMasProfilePacks({ profiles: { limited: ["spawn"] } }, () => undefined);
assert.ok(profiles.get("limited").tools.some((tool) => tool.name === "mas_spawn"));
const pack = createMasDevPack({
	resolve: () => {
		throw Error("No native invocation");
	},
});
const tool = pack.tools.find((tool) => tool.name === "mas_discover");
assert.equal(JSON.parse(await tool.execute({})).status, "denied");
pack.revoke();
for (const value of profiles.values()) value.revoke();
console.log(
	"Agent-only installed DevPack: public exports and denied unbound invocation; no UI or Coding Agent resolvable.",
);
