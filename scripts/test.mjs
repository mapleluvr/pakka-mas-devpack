import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const run = join(root, "docs/.temp", "test-" + Date.now());
mkdirSync(run, { recursive: true });
const selected = process.argv.slice(2);
const files = readdirSync(join(root, "test")).filter(
	(name) => name.endsWith(".test.ts") && (!selected.length || selected.includes(name)),
);
if (!files.length || selected.some((name) => !files.includes(name)))
	throw new Error("Unknown test selection");
const results = [];
for (const file of files) {
	const profile = mkdtempSync(join(tmpdir(), "pakka-domain-test-"));
	const temp = join(profile, "tmp");
	mkdirSync(temp);
	const env = Object.fromEntries(
		["PATH", "PATHEXT", "SystemRoot", "WINDIR", "COMSPEC"].flatMap((key) =>
			process.env[key] ? [[key, process.env[key]]] : [],
		),
	);
	Object.assign(env, {
		HOME: profile,
		USERPROFILE: profile,
		PI_CODING_AGENT_DIR: profile,
		TEMP: temp,
		TMP: temp,
		TMPDIR: temp,
		PI_OFFLINE: "1",
		DO_NOT_TRACK: "1",
		NO_COLOR: "1",
	});
	const start = Date.now();
	const result = spawnSync(
		process.execPath,
		[
			"--experimental-strip-types",
			"--experimental-import-meta-resolve",
			"--disable-warning=ExperimentalWarning",
			"--test",
			"--test-reporter=tap",
			"--test-concurrency=1",
			"test/" + file,
		],
		{ cwd: root, env, encoding: "utf8", timeout: 300000, maxBuffer: 16 * 1024 * 1024 },
	);
	const output = (result.stdout ?? "") + (result.stderr ?? "");
	writeFileSync(join(run, file + ".log"), output);
	const counts = Object.fromEntries(
		["tests", "pass", "fail", "cancelled", "skipped"].map((key) => [
			key,
			Number(output.match(new RegExp("^# " + key + " (\\d+)$", "m"))?.[1] ?? 0),
		]),
	);
	const row = {
		file,
		status: result.status,
		signal: result.signal,
		error: result.error?.message,
		elapsedMs: Date.now() - start,
		...counts,
	};
	results.push(row);
	writeFileSync(join(run, "result.json"), JSON.stringify({ run, node: process.version, results }, null, 2));
	console.log(JSON.stringify(row));
	if (result.status !== 0 || result.error || !counts.tests || counts.fail || counts.cancelled)
		process.exitCode = 1;
}
console.log(
	JSON.stringify({
		run,
		files: files.length,
		pass: results.reduce((n, r) => n + r.pass, 0),
		fail: results.reduce((n, r) => n + r.fail, 0),
	}),
);
