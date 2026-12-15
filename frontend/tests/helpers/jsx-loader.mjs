import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transformSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '../..');
const srcRoot = path.join(frontendRoot, 'src');

const EXTENSIONS = ['.jsx', '.js', '.mjs', '/index.jsx', '/index.js', '/index.mjs'];

function resolveLocalPath(basePath) {
  if (fs.existsSync(basePath) && fs.statSync(basePath).isFile()) {
    return basePath;
  }

  for (const ext of EXTENSIONS) {
    const candidate = basePath + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const rawTarget = path.join(srcRoot, specifier.slice(2));
    const resolved = resolveLocalPath(rawTarget);
    if (resolved) {
      return {
        shortCircuit: true,
        url: pathToFileURL(resolved).href,
      };
    }
  }

  if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    if (parentDir.startsWith(frontendRoot)) {
      const rawTarget = path.resolve(parentDir, specifier);
      const resolved = resolveLocalPath(rawTarget);
      if (resolved) {
        return {
          shortCircuit: true,
          url: pathToFileURL(resolved).href,
        };
      }
    }
  }

  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith('file:')) {
    const filePath = fileURLToPath(url);

    if (/\.(css|png|jpe?g|svg|webp)$/i.test(filePath)) {
      return {
        shortCircuit: true,
        format: 'module',
        source: 'export default "";',
      };
    }

    if (filePath.endsWith('.jsx') || (filePath.startsWith(srcRoot) && filePath.endsWith('.js'))) {
      const rawSource = fs.readFileSync(filePath, 'utf8');
      const { code } = transformSync(rawSource, {
        loader: filePath.endsWith('.jsx') ? 'jsx' : 'js',
        jsx: 'automatic',
        format: 'esm',
        sourcefile: filePath,
        define: {
          'import.meta.env': JSON.stringify({
            DEV: false,
            PROD: true,
            MODE: 'test',
          }),
        },
      });

      return {
        shortCircuit: true,
        format: 'module',
        source: code,
      };
    }
  }

  return nextLoad(url, context);
}
