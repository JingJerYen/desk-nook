// Turns the sculpting recipes into compact meshes under public/pets so phones never pay for meshing.
import { build } from 'esbuild';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
mkdirSync('.tmp', { recursive: true }); rmSync('public/pets', { recursive: true, force: true }); mkdirSync('public/pets', { recursive: true });
await build({ entryPoints: ['scripts/bake-entry.ts'], bundle: true, format: 'esm', platform: 'node', outfile: '.tmp/bake.mjs', logLevel: 'warning' });
const { bakeAll } = await import(pathToFileURL(resolve('.tmp/bake.mjs')).href);
for (const { name, bin, meta, verts, tris } of bakeAll()) {
  // One JSON file per pet, mesh as base64: every host serves and compresses JSON, not every host accepts raw binaries.
  writeFileSync(`public/pets/${name}.json`, JSON.stringify({ meta, mesh: Buffer.from(bin).toString('base64') }));
  console.log(`${name}: ${verts} vertices, ${tris} triangles, ${(bin.byteLength / 1024).toFixed(0)} KB`);
}
