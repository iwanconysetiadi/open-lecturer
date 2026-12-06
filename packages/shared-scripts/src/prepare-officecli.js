/**
 * Download and verify the pinned OfficeCLI binaries for an Electron distributable.
 *
 * Output: {projectRoot}/resources/bundled-officecli/{platform}-{arch}/officecli[.exe]
 * License and upstream notices are copied beside the platform folders.
 */

const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const OFFICECLI_VERSION = 'v1.0.163';
const RELEASE_BASE = `https://github.com/iOfficeAI/OfficeCLI/releases/download/${OFFICECLI_VERSION}`;
const RAW_BASE = `https://raw.githubusercontent.com/iOfficeAI/OfficeCLI/${OFFICECLI_VERSION}`;

const TARGETS = {
  'darwin-arm64': 'officecli-mac-arm64',
  'darwin-x64': 'officecli-mac-x64',
  'linux-arm64': 'officecli-linux-arm64',
  'linux-x64': 'officecli-linux-x64',
  'win32-arm64': 'officecli-win-arm64.exe',
  'win32-x64': 'officecli-win-x64.exe',
};

function ensureDirectory(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function downloadFile(url, outputPath) {
  console.log(`  Downloading ${url}`);
  execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', '--output', outputPath, url], {
    stdio: 'inherit',
    timeout: 300000,
  });
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function expectedChecksum(manifest, assetName) {
  const entry = manifest.split(/\r?\n/).find((line) => {
    const parts = line.trim().split(/\s+/);
    return parts.length >= 2 && parts[1] === assetName;
  });
  return entry?.trim().split(/\s+/)[0]?.toLowerCase();
}

function prepareOfficeCli({ projectRoot, platform, architectures }) {
  const normalizedArchitectures = [...new Set(architectures)];
  if (normalizedArchitectures.length === 0) {
    throw new Error('OfficeCLI packaging requires at least one target architecture');
  }

  const targetAssets = normalizedArchitectures.map((arch) => {
    const key = `${platform}-${arch}`;
    const assetName = TARGETS[key];
    if (!assetName) throw new Error(`OfficeCLI does not publish a binary for ${key}`);
    return { arch, assetName };
  });

  const resourceRoot = path.join(projectRoot, 'resources', 'bundled-officecli');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'open-lecturer-officecli-'));
  const manifestPath = path.join(tempDir, 'SHA256SUMS');

  try {
    fs.rmSync(resourceRoot, { recursive: true, force: true });
    ensureDirectory(resourceRoot);
    downloadFile(`${RELEASE_BASE}/SHA256SUMS`, manifestPath);
    const manifest = fs.readFileSync(manifestPath, 'utf8');
    const preparedTargets = [];

    for (const { arch, assetName } of targetAssets) {
      const expected = expectedChecksum(manifest, assetName);
      if (!expected) throw new Error(`OfficeCLI SHA256SUMS has no entry for ${assetName}`);

      const downloadedBinary = path.join(tempDir, assetName);
      downloadFile(`${RELEASE_BASE}/${assetName}`, downloadedBinary);
      const actual = sha256(downloadedBinary);
      if (actual !== expected) {
        throw new Error(`OfficeCLI checksum mismatch for ${assetName}: expected ${expected}, got ${actual}`);
      }

      const runtimeDir = path.join(resourceRoot, `${platform}-${arch}`);
      ensureDirectory(runtimeDir);
      const binaryName = platform === 'win32' ? 'officecli.exe' : 'officecli';
      const binaryPath = path.join(runtimeDir, binaryName);
      fs.copyFileSync(downloadedBinary, binaryPath);
      if (platform !== 'win32') fs.chmodSync(binaryPath, 0o755);

      preparedTargets.push({ platform, arch, assetName, sha256: actual });
      console.log(`  Verified OfficeCLI ${OFFICECLI_VERSION} for ${platform}-${arch}`);
    }

    for (const noticeFile of ['LICENSE', 'NOTICE', 'THIRD-PARTY-NOTICES.txt']) {
      downloadFile(`${RAW_BASE}/${noticeFile}`, path.join(resourceRoot, noticeFile));
    }

    fs.writeFileSync(
      path.join(resourceRoot, 'manifest.json'),
      `${JSON.stringify({ version: OFFICECLI_VERSION, targets: preparedTargets }, null, 2)}\n`,
      'utf8'
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

module.exports = { prepareOfficeCli };
