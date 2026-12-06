#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '../../..');
const binaryName = process.platform === 'win32' ? 'open-lecturer-core.exe' : 'open-lecturer-core';
const runtimeDir = path.join(
  projectRoot,
  'resources',
  'bundled-open-lecturer-core',
  `${process.platform}-${process.arch}`
);
// A build made while the app is running may be staged separately because
// Windows locks the active executable. Prefer the newest local build.
const localBuilds = [
  path.join(projectRoot, 'core', 'target', 'debug', binaryName),
  path.join(projectRoot, 'core', 'target', 'debug', binaryName.replace(/(\.exe)?$/, '-next$1')),
  path.join(projectRoot, 'core', 'target', 'release', binaryName),
  path.join(runtimeDir, binaryName),
]
  .filter(fs.existsSync)
  .toSorted((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
const binary = process.env.OPEN_LECTURER_CORE_BIN
  ? path.resolve(projectRoot, process.env.OPEN_LECTURER_CORE_BIN)
  : localBuilds[0];

for (const entry of ['out/main/index.js', 'out/preload/index.js', 'out/renderer/index.html']) {
  if (!fs.existsSync(path.join(projectRoot, entry))) {
    console.error(`Missing ${entry}. Build the UI with bun run package first.`);
    process.exit(1);
  }
}
if (!binary || !fs.existsSync(binary)) {
  console.error('Build the core first: cargo build --manifest-path core/Cargo.toml -p open-lecturer-app');
  process.exit(1);
}

const electronPath = require(path.join(projectRoot, 'node_modules', 'electron'));
const env = { ...process.env, OPEN_LECTURER_CORE_BIN: binary };
delete env.ELECTRON_RUN_AS_NODE;
const managedResources = path.join(runtimeDir, 'managed-resources');
if (!env.OPEN_LECTURER_BUNDLED_MANAGED_RESOURCES && fs.existsSync(managedResources)) {
  env.OPEN_LECTURER_BUNDLED_MANAGED_RESOURCES = managedResources;
}

console.log('Opening Open Lecturer local preview...');
console.log(`Local backend: ${binary}`);
const child = spawn(electronPath, [projectRoot, ...process.argv.slice(2)], {
  cwd: projectRoot,
  env,
  stdio: 'inherit',
  windowsHide: false,
});
child.on('error', (error) => {
  console.error(`Unable to open Open Lecturer: ${error.message}`);
  process.exitCode = 1;
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
