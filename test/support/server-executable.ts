import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Invoke the installed package's declared public CLI binary. */
export function serverExecutable(): string {
  const root = resolve(dirname(fileURLToPath(import.meta.resolve('@pakka/server'))), '..');
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { bin: Record<string, string> };
  return resolve(root, pkg.bin['pakka-server']!);
}
export function webuiExecutable(): string {
  const root = resolve(dirname(fileURLToPath(import.meta.resolve('@pakka/webui'))), '..');
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { bin: Record<string, string> };
  return resolve(root, pkg.bin['pakka-webui']!);
}
