import { spawnSync } from "node:child_process";
import {
	mkdtempSync,
	mkdirSync,
	copyFileSync,
	readFileSync,
	writeFileSync,
	readdirSync,
	realpathSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const metadata = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const npm = process.env.npm_execpath;
if (!npm) throw Error("Run via npm run smoke:package");
const evidence = join(root, "docs/.temp", "installed-" + Date.now());
mkdirSync(evidence, { recursive: true });
const consumer = realpathSync.native(mkdtempSync(join(tmpdir(), "pakka-domain-installed-")));
const headless = realpathSync.native(mkdtempSync(join(tmpdir(), "pakka-domain-headless-")));
const commands = [];
function run(name, args, cwd = consumer) {
	const env = Object.fromEntries(
		["PATH", "PATHEXT", "SystemRoot", "WINDIR", "COMSPEC", "TEMP", "TMP"].flatMap((key) =>
			process.env[key] ? [[key, process.env[key]]] : [],
		),
	);
	Object.assign(env, {
		HOME: cwd,
		USERPROFILE: cwd,
		PI_CODING_AGENT_DIR: join(cwd, "empty-pi"),
		PI_OFFLINE: "1",
		DO_NOT_TRACK: "1",
		NO_COLOR: "1",
	});
	const r = spawnSync(process.execPath, args, {
		cwd,
		env,
		encoding: "utf8",
		timeout: 600000,
		maxBuffer: 8 * 1024 * 1024,
	});
	writeFileSync(join(evidence, name + ".log"), (r.stdout ?? "") + (r.stderr ?? ""));
	commands.push({ name, status: r.status, error: r.error?.message });
	writeFileSync(join(evidence, "result.json"), JSON.stringify({ consumer, headless, commands }, null, 2));
	if (r.status !== 0 || r.error) throw Error(name + " failed: " + evidence);
	return r.stdout;
}
const packed = JSON.parse(
	run("pack", [npm, "pack", "--ignore-scripts", "--json", "--pack-destination", consumer], root),
)[0];
const dependencies = { [metadata.name]: "file:./" + packed.filename };
const pins = JSON.parse(readFileSync(join(root, "vendor/pairing.json"), "utf8")).packages;
for (const pin of pins) {
	if (!metadata.devDependencies[pin.name]) continue;
	const bytes = readFileSync(join(root, "vendor", pin.file));
	if (createHash("sha256").update(bytes).digest("hex") !== pin.sha256)
		throw Error("Pairing hash mismatch: " + pin.name);
	copyFileSync(join(root, "vendor", pin.file), join(consumer, pin.file));
	dependencies[pin.name] = "file:./" + pin.file;
}
writeFileSync(
	join(consumer, "package.json"),
	JSON.stringify({ private: true, type: "module", dependencies }),
);
run("install", [npm, "install", "--ignore-scripts", "--no-audit", "--no-fund"]);
for (const file of readdirSync(join(root, "consumer")).filter((file) => file.endsWith(".mjs")))
	copyFileSync(join(root, "consumer", file), join(consumer, file));
run("agent-worker", ["consumer-devpack.mjs"]);
run("resources-reopen", ["consumer-mas-resources.mjs"]);
const minimal = {};
for (const [name, file] of Object.entries(dependencies))
	if ([metadata.name, "@pakka/agent", "@pakka/mas", "@pakka/protocol"].includes(name)) {
		const filename = file.slice(7);
		copyFileSync(join(consumer, filename), join(headless, filename));
		minimal[name] = file;
	}
writeFileSync(
	join(headless, "package.json"),
	JSON.stringify({ private: true, type: "module", dependencies: minimal }),
);
run("install-headless", [npm, "install", "--ignore-scripts", "--no-audit", "--no-fund"], headless);
const script = "consumer-devpack-headless.mjs";
copyFileSync(join(root, "consumer", script), join(headless, "headless.mjs"));
run("headless-contract", ["headless.mjs"], headless);
const sha256 = createHash("sha256")
	.update(readFileSync(join(consumer, packed.filename)))
	.digest("hex");
writeFileSync(
	join(evidence, "result.json"),
	JSON.stringify({ status: "passed", consumer, headless, commands, sha256 }, null, 2),
);
console.log(JSON.stringify({ status: "passed", evidence, consumer, headless, sha256 }));
