import { readFileSync, readdirSync, existsSync, realpathSync } from "node:fs";
import { dirname, resolve, relative, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript-ast";

const root = realpathSync(dirname(dirname(fileURLToPath(import.meta.url))));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const failures = [];
const edges = [];
const options = {
	module: ts.ModuleKind.NodeNext,
	moduleResolution: ts.ModuleResolutionKind.NodeNext,
	allowImportingTsExtensions: true,
	resolvePackageJsonExports: true,
};
function files(dir) {
	return existsSync(dir)
		? readdirSync(dir, { withFileTypes: true }).flatMap((item) =>
				item.isDirectory()
					? files(join(dir, item.name))
					: /\.(?:[cm]?ts|tsx|[cm]?js)$/.test(item.name)
						? [join(dir, item.name)]
						: [],
			)
		: [];
}
const owned = (path) => {
	const rel = relative(root, path);
	return rel !== ".." && !rel.startsWith("..\\") && !rel.startsWith("../");
};
function inspect(file) {
	const source = ts.createSourceFile(
		file,
		readFileSync(file, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		extname(file) === ".tsx" ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
	);
	const found = [];
	function record(node, expression, typeOnly = false) {
		const location =
			relative(root, file) + ":" + (source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1);
		if (!expression || !ts.isStringLiteralLike(expression)) {
			// Fixture subprocess URLs are explicit owned file resources, not package loading.
			if (
				expression &&
				ts.isPropertyAccessExpression(expression) &&
				expression.name.text === "href" &&
				ts.isNewExpression(expression.expression)
			) {
				const call = expression.expression;
				if (
					ts.isIdentifier(call.expression) &&
					call.expression.text === "URL" &&
					call.arguments?.[0] &&
					ts.isStringLiteralLike(call.arguments[0])
				)
					return record(node, call.arguments[0], typeOnly);
			}
			failures.push(location + ": non-static module loading requires an explicit approved loader contract");
			return;
		}
		const spec = expression.text;
		if (spec.startsWith("node:")) {
			found.push({ spec, typeOnly });
			return;
		}
		const result = ts.resolveModuleName(spec, file, options, ts.sys).resolvedModule;
		if (!result) {
			failures.push(relative(root, file) + ": unresolved module " + spec);
			return;
		}
		const direct = spec.startsWith(".") ? resolve(dirname(file), spec) : undefined;
		const target = realpathSync(
			/\.[cm]?js$/.test(file) && direct && existsSync(direct) ? direct : result.resolvedFileName,
		);
		if (spec.startsWith(".") && !owned(target))
			failures.push(relative(root, file) + ": relative module escapes repository: " + spec);
		if (!spec.startsWith(".") && !spec.startsWith("#")) {
			const parts = spec.split("/");
			const name = spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
			if (
				name !== pkg.name &&
				!pkg.dependencies?.[name] &&
				!pkg.peerDependencies?.[name] &&
				!pkg.devDependencies?.[name]
			)
				failures.push(relative(root, file) + ": undeclared package " + name);
			if (/\/src\/|\/dist\//.test(spec))
				failures.push(relative(root, file) + ": private package path " + spec);
		}
		found.push({ spec, target, typeOnly });
		edges.push({ from: relative(root, file), spec, target: relative(root, target), typeOnly });
	}
	function visit(node) {
		if (ts.isImportDeclaration(node))
			record(node, node.moduleSpecifier, node.importClause?.isTypeOnly ?? false);
		else if (ts.isExportDeclaration(node) && node.moduleSpecifier)
			record(node, node.moduleSpecifier, node.isTypeOnly);
		else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
			record(node, node.argument.literal, true);
		else if (
			ts.isCallExpression(node) &&
			(node.expression.kind === ts.SyntaxKind.ImportKeyword ||
				(ts.isIdentifier(node.expression) && node.expression.text === "require"))
		)
			record(node, node.arguments[0]);
		ts.forEachChild(node, visit);
	}
	visit(source);
	return found;
}
const graph = new Map();
for (const file of [...files(join(root, "src")), ...files(join(root, "test")), ...files(join(root, "dist"))])
	graph.set(realpathSync(file), inspect(file));
for (const [name, entry] of Object.entries(pkg.exports)) {
	const value = typeof entry === "string" ? entry : entry.import;
	if (!value || !/\.[cm]?js$/.test(value)) continue;
	const start = resolve(root, value);
	if (!existsSync(start)) {
		failures.push("Missing built export " + name);
		continue;
	}
	const browser = name === "./client" || name === "./webui" || name === "./pending";
	const headless = !browser && name !== "./backend";
	const seen = new Set();
	const queue = [realpathSync(start)];
	while (queue.length) {
		const file = queue.pop();
		if (seen.has(file)) continue;
		seen.add(file);
		for (const edge of graph.get(file) ?? []) {
			if (edge.typeOnly) continue;
			if (headless && /^(react(?:\/|$)|@astryxdesign\/|@pakka\/webui)/.test(edge.spec))
				failures.push(name + ": headless runtime reaches " + edge.spec);
			if (browser && /^(node:|@pakka\/(?:agent|mas|server)(?:\/|$))/.test(edge.spec))
				failures.push(name + ": browser runtime reaches " + edge.spec);
			if (edge.target && owned(edge.target) && !edge.target.includes("node_modules")) queue.push(edge.target);
		}
	}
}
if (failures.length) {
	console.error([...new Set(failures)].join("\n"));
	process.exitCode = 1;
} else
	console.log(
		JSON.stringify({
			package: pkg.name,
			files: graph.size,
			resolvedEdges: edges.length,
			exports: Object.keys(pkg.exports).length,
			status: "passed",
		}),
	);
