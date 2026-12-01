import { writeFile, copyFile, mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { decodeManifest } from "@pakka/protocol/extensions";
import { manifest } from "../dist/manifest.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
if (manifest.version !== pkg.version) throw new Error("Package and extension versions differ");
decodeManifest(manifest);
const output = await build({
	absWorkingDir: root,
	entryPoints: { client: "src/browser/client.ts" },
	outdir: fileURLToPath(new URL("../dist/", import.meta.url)),
	bundle: true,
	format: "esm",
	platform: "browser",
	target: "es2022",
	minify: true,
	metafile: true,
	legalComments: "eof",
});
const inputs = Object.keys(output.metafile.inputs).map((path) => path.replaceAll("\\", "/"));
if (
	inputs.some((path) =>
		/node_modules\/(?:react(?:-dom)?|@astryxdesign|@earendil-works|@pakka\/(?:agent|server))\//.test(path),
	)
)
	throw new Error("Client bundle contains an execution or UI dependency");
await writeFile(new URL("../dist/manifest.json", import.meta.url), JSON.stringify(manifest, null, 2) + "\n");
await copyFile(
	new URL("../LICENSE.pi-pocket", import.meta.url),
	new URL("../dist/LICENSE.pi-pocket", import.meta.url),
);
const evidence = new URL("../artifacts/", import.meta.url);
await mkdir(evidence, { recursive: true });
await writeFile(
	new URL("client-build.json", evidence),
	JSON.stringify({ inputs, files: Object.keys(output.metafile.outputs).sort() }, null, 2) + "\n",
);
