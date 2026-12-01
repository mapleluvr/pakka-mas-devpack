import { test } from "node:test";
import assert from "node:assert/strict";
import { createPocketPeople, createPocketWorkspace } from "@pakka/server/pocket";
import { createMas } from "@pakka/mas";
import { masWorkbenchService } from "../src/backend.ts";
import { runtimeFixture } from "./support/runtime-fixture.ts";
import type { ConversationRef } from "@pakka/agent";

test("MAS Backend and Conversation source bind People grants to the owning Session", async () => {
	const primary = await runtimeFixture();
	const remote = await runtimeFixture();
	try {
		let resources: ConversationRef[] = [];
		const people = await createPocketPeople({
			runtime: primary.runtime,
			namespace: "cross-session-people",
			resources: () => resources,
		});
		const ownerSession = await people.initializeOwner("Owner");
		const owner = await people.authenticate(ownerSession.token);
		const localMas = await createMas({ runtime: primary.runtime, namespace: "members", maxPending: 8 });
		const remoteMas = await createMas({ runtime: remote.runtime, namespace: "members", maxPending: 8 });
		await localMas.bootstrap([{ key: "member", owner: owner.person.id }]);
		await remoteMas.bootstrap([{ key: "member", owner: owner.person.id }]);
		await localMas.activate();
		await remoteMas.activate();
		const local = (await localMas.view()).members[0]!.ref;
		const target = (await remoteMas.view()).members[0]!.ref;
		resources = [local, target];
		assert.notEqual(people.resourceId(local), people.resourceId(target));
		const invite = await people.invite(owner, {
			requestId: "remote-driver",
			role: "driver",
			resources: [people.resourceId(target)],
			ttlMs: 60000,
		});
		assert.ok(invite.token);
		const login = await people.redeem(invite.token, "Remote driver");
		const actor = await people.authenticate(login.token);
		const context = (runtime: typeof primary.runtime) => ({
			runtime,
			people,
			ownerId: owner.person.id,
			workspace: createPocketWorkspace({
				runtime,
				people,
				catalog: { namespace: "workspace", maxPending: 8 },
				profileCeiling: () => ["default"],
			}),
		});
		const service = masWorkbenchService({ ...context(remote.runtime), mas: remoteMas });
		const localService = masWorkbenchService({ ...context(primary.runtime), mas: localMas });
		const client = service.bind(actor, undefined, () => {});
		assert.deepEqual(
			(await client.view()).members.map((row) => row.ref),
			[target],
		);
		assert.deepEqual((await localService.bind(actor, undefined, () => {}).view()).members, []);
		const source = service.conversations!.bind(actor);
		assert.deepEqual(
			(await source.navigation()).map((row) => row.ref),
			[target],
		);
		const original = { requestId: "remote-input", text: "REMOTE", mode: "prompt" as const };
		assert.equal(await source.inputReceipt!(target, original, () => {}), null);
		const receipt = await source.submit(target, original, () => {});
		await source.wait(receipt.id);
		assert.equal((await source.inputReceipt!(target, original, () => {}))?.id, receipt.id);
		assert.equal((await source.inputHistory!(target, undefined, () => {})).items.length, 1);
		assert.equal(remote.f.requests.length, 1);
		await people.revokePerson(owner, actor.person.id);
		await assert.rejects(async () => client.view());
		await assert.rejects(async () => source.inputReceipt!(target, original, () => {}));
		assert.equal(primary.f.requests.length, 0);
		assert.equal(remote.f.requests.length, 1);
	} finally {
		await remote.close();
		await primary.close();
	}
});
