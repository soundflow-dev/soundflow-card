import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../', import.meta.url));

test('Python build replaces a stale gzip with the exact current bundle reproducibly', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'soundflow-build-'));
  try {
    for (const item of ['src', 'build.py', 'package.json']) {
      cpSync(path.join(root, item), path.join(dir, item), { recursive: true });
    }
    mkdirSync(path.join(dir, 'dist'));
    writeFileSync(path.join(dir, 'dist/soundflow-card.js.gz'), gzipSync('stale card'));
    const build = () => execFileSync('python3', [path.join(dir, 'build.py')]);
    build();
    const js = readFileSync(path.join(dir, 'dist/soundflow-card.js'));
    const gz = readFileSync(path.join(dir, 'dist/soundflow-card.js.gz'));
    assert.deepEqual(gunzipSync(gz), js);
    const { version } = JSON.parse(readFileSync(path.join(dir, 'package.json')));
    assert.match(js.toString(), new RegExp(`SoundFlow Card v${version.replaceAll('.', '\\.')}`));
    assert.ok(js.includes(Buffer.from('function unwrapServiceResponse')));
    build();
    assert.deepEqual(readFileSync(path.join(dir, 'dist/soundflow-card.js.gz')), gz);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
