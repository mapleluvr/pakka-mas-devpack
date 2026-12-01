import type { MasGrant } from "@pakka/mas";
import type {
	RuntimeContribution,
	RuntimeContributionContext,
	RuntimeContributionSpec,
} from "@pakka/server/contributions";
import {
	createMasProfilePacks,
	validateMasProfileTelegraph,
	validateRetainedMasRoots,
	type MasProfilePacksOptions,
} from "./profiles.ts";

const grants: readonly MasGrant[] = [
	"discover",
	"send",
	"reply",
	"observe",
	"spawn",
	"steer",
	"abort",
	"retire",
	"configure",
	"fork",
];
const object = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === "object" && !Array.isArray(value);
/** MAS owns its preset grammar. The host knows only a module and finite options. */
export function decodeMasServerOptions(
	value: unknown,
	approvedProfiles: readonly string[],
): MasProfilePacksOptions {
	if (
		!object(value) ||
		Object.keys(value).some(
			(key) => !["profiles", "operationTimeoutMs", "telegraphByProfile"].includes(key),
		) ||
		!object(value.profiles)
	)
		throw new Error("Invalid MAS DevPack preset");
	const profiles = Object.entries(value.profiles);
	if (!profiles.length || profiles.length > 128) throw new Error("Invalid MAS DevPack profiles");
	for (const [id, selected] of profiles) {
		if (
			!approvedProfiles.includes(id) ||
			!Array.isArray(selected) ||
			selected.length > grants.length ||
			new Set(selected).size !== selected.length ||
			selected.some((grant) => !grants.includes(grant))
		)
			throw new Error("Unapproved MAS DevPack profile/grant");
	}
	const timeout = value.operationTimeoutMs;
	if (
		timeout !== undefined &&
		(typeof timeout !== "number" || !Number.isSafeInteger(timeout) || timeout < 1 || timeout > 120000)
	)
		throw new Error("Invalid MAS DevPack deadline");
	validateMasProfileTelegraph(value.telegraphByProfile, value.profiles);
	// SAFETY: the closed preset shape, approved profile/grant arrays, deadline and Telegraph fields were validated above; TypeScript cannot retain those checks through Object.entries.
	return structuredClone(value) as unknown as MasProfilePacksOptions;
}
/** Host-selected public contribution factory, reusable by direct server and private worker. */
export function createServerContribution(
	options: unknown,
	context: RuntimeContributionContext,
): RuntimeContribution {
	const packs = createMasProfilePacks(decodeMasServerOptions(options, context.profiles), context.getMas);
	return Object.freeze({
		profiles: packs,
		fixedProfileAuthority: true,
		validateRetainedMembers: validateRetainedMasRoots,
		close() {
			for (const pack of packs.values()) pack.revoke();
		},
	});
}
/** Inert explicit selection; creating the descriptor starts no Runtime or model work. */
export function masServerContribution(options: MasProfilePacksOptions): RuntimeContributionSpec {
	return { module: import.meta.resolve("@pakka/mas-devpack/server"), options: structuredClone(options) };
}
