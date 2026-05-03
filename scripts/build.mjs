import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const distDir = resolve(rootDir, 'dist');
const rootBundlePath = resolve(rootDir, 'app.bundle.js');
const distBundlePath = resolve(distDir, 'app.bundle.js');

if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

await build({
  entryPoints: [resolve(rootDir, 'src', 'main.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: rootBundlePath,
  sourcemap: false
});

cpSync(resolve(rootDir, 'index.html'), resolve(distDir, 'index.html'));
cpSync(rootBundlePath, distBundlePath);
