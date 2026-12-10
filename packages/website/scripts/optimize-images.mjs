import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = (relative) => path.join(site, 'assets-src', relative);
const target = (relative) => path.join(site, 'public', relative);

async function ensure(file) {
  await mkdir(path.dirname(file), { recursive: true });
}

async function writeWebp(src, dest, width, quality = 82) {
  await ensure(target(dest));
  const { size } = await sharp(source(src))
    .resize({ width, withoutEnlargement: true })
    .webp({ quality })
    .toFile(target(dest));
  return size;
}

async function writePng(src, dest, width, height) {
  await ensure(target(dest));
  const { size } = await sharp(source(src))
    .resize({ width, height, withoutEnlargement: true })
    .png({ compressionLevel: 9, palette: true })
    .toFile(target(dest));
  return size;
}

async function writeAvatar(src, dest, size) {
  await ensure(target(dest));
  const { size: bytes } = await sharp(source(src))
    .resize({ width: size, height: size, fit: 'cover' })
    .webp({ quality: 80 })
    .toFile(target(dest));
  return bytes;
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
let total = 0;
const add = (label, bytes) => {
  total += bytes;
  console.log(`${label}: ${kb(bytes)}`);
};

add('logo 368 webp', await writeWebp('logo.png', 'brand/logo-368.webp', 368, 84));
add('logo 552 webp', await writeWebp('logo.png', 'brand/logo-552.webp', 552, 84));
add('logo 368 png', await writePng('logo.png', 'brand/logo-368.png', 368, 123));
add('brand 84 webp', await writeWebp('brand.png', 'brand/brand-84.webp', 84, 84));
add('favicon 32', await writePng('brand.png', 'favicon-32.png', 32, 32));
add('apple touch 180', await writePng('brand.png', 'apple-touch-icon.png', 180, 180));

for (const file of await readdir(source('screenshots'))) {
  if (!file.endsWith('.png')) continue;
  const base = file.replace(/\.png$/, '');
  add(`screenshot ${base} 800`, await writeWebp(`screenshots/${file}`, `screenshots/${base}-800.webp`, 800));
  add(`screenshot ${base} 1600`, await writeWebp(`screenshots/${file}`, `screenshots/${base}-1600.webp`, 1600));
}

async function walk(directory) {
  for (const entry of await readdir(source(directory), { withFileTypes: true })) {
    const relative = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      await walk(relative);
    } else if (relative.endsWith('.webp') && !/-\d+\.webp$/.test(relative)) {
      const base = relative.replace(/\.webp$/, '');
      for (const size of [64, 128, 384]) {
        add(`avatar ${base} ${size}`, await writeAvatar(relative, `${base}-${size}.webp`, size));
      }
    }
  }
}

await walk('assistants');
console.log(`TOTAL GENERATED: ${kb(total)}`);
