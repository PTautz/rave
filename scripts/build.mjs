import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const distDir = resolve(rootDir, 'dist');

if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

cpSync(resolve(rootDir, 'index.html'), resolve(distDir, 'index.html'));
cpSync(resolve(rootDir, 'src'), resolve(distDir, 'src'), { recursive: true });
