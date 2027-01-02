// Trunk emits hashed file names, including the modules imported by wasm-bindgen.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const hash = (data) => createHash('sha256').update(data).digest('base64');
const source = (file) => new URL(file, import.meta.url);

function revision() {
  // An archive may be unpacked inside an unrelated Git checkout.
  if (!existsSync(source('../../.git'))) return '';
  const git = (...args) =>
    execFileSync('git', ['--no-optional-locks', ...args], {
      cwd: source('../../'),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  try {
    if (git('status', '--porcelain', '--untracked-files=normal')) return '';
    const id = git('rev-parse', '--short=12', 'HEAD');
    return /^[a-f0-9]{12,64}$/.test(id) ? id : '';
  } catch {
    return '';
  }
}

function build(dir) {
  const index = join(dir, 'index.html');
  // Keep the revision with the cached page, even while an update is waiting.
  const portal = process.env.OPENVEZ_PAGES === '1' ? 'data-ov-portal ' : '';
  const html = readFileSync(index, 'utf8')
    // Trunk emits the Wasm snippets in arbitrary order. Sort only adjacent hints.
    .replace(/(?:<link rel="modulepreload"[^>]*>){2,}/g, (group) =>
      group
        .match(/<link[^>]*>/g)
        .sort()
        .join('')
    )
    .replace('<html ', `<html ${portal}data-ov-revision="${revision()}" `)
    .replace('</head>', '<link rel="manifest" href="./manifest.webmanifest"></head>');
  writeFileSync(index, html);
  copyFileSync(source('manifest.webmanifest'), join(dir, 'manifest.webmanifest'));

  // The board, catalogs and symbols are compiled into Wasm and HTML.
  const files = new Set([
    'index.html',
    'manifest.webmanifest',
    'openvez.svg',
    'mark.svg',
    'icons/talk-180.png',
    'icons/talk-192.png',
    'icons/talk-512.png',
    'fonts/nunito-bold.ttf',
    'fonts/DMSans_400Regular.ttf',
    'fonts/DMSans_700Bold.ttf',
  ]);
  for (const [, path] of html.matchAll(/href="\.\/([^"]+)"/g)) {
    if (
      /^(app|controls|tokens)-[\da-f]+\.css$/.test(path) ||
      /^openvez-web-[\da-f]+(\.js|_bg\.wasm)$/.test(path) ||
      /^snippets\/openvez-web-[\da-f]+\/src\/[\w-]+\.js$/.test(path)
    )
      files.add(path);
  }
  if (![...files].some((path) => path.endsWith('.wasm'))) throw new Error('Missing Wasm preload');
  const assets = Object.fromEntries(
    [...files].sort().map((path) => [path, 'sha256-' + hash(readFileSync(join(dir, path)))])
  );
  const worker = readFileSync(source('worker.js'), 'utf8');
  const release = hash(JSON.stringify(assets) + worker);
  writeFileSync(
    join(dir, 'sw.js'),
    'const release = ' +
      JSON.stringify(release) +
      ';\nconst assets = ' +
      JSON.stringify(assets, null, 2) +
      ';\n' +
      worker
  );
}

if (process.env.TRUNK_PROFILE === 'release') build(process.env.TRUNK_STAGING_DIR);
