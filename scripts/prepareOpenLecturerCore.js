/**
 * CLI wrapper for prepare-open-lecturer-core.
 *
 * Reads environment variables and invokes the shared module.
 *
 * Version resolution order:
 *  1. OPEN_LECTURER_BACKEND_RUN_ID env (download from OpenLecturerCore Manual Build artifact)
 *  2. OPEN_LECTURER_BACKEND_VERSION env (for ad-hoc release overrides)
 *  3. "openLecturerCoreVersion" field in repo-root package.json (the pin)
 *  4. 'latest' (fallback; not recommended for reproducible builds)
 *
 * Environment variables:
 *  - OPEN_LECTURER_BACKEND_RUN_ID: OpenLecturerCore Manual Build workflow run id
 *  - OPEN_LECTURER_BACKEND_VERSION: override the pinned version
 *  - OPEN_LECTURER_BACKEND_ARCH: target architecture (default: process.arch)
 *  - GH_TOKEN / GITHUB_TOKEN: GitHub API token (for rate limiting)
 */

const path = require('path');
const { prepareOpenLecturerCore } = require('../packages/shared-scripts/src/prepare-open-lecturer-core.js');
const { resolveOpenLecturerCoreVersion } = require('./resolveOpenLecturerCoreVersion.js');

const projectRoot = path.resolve(__dirname, '..');
const platform = process.platform;
// Support cross-compilation: OPEN_LECTURER_BACKEND_ARCH > npm_config_target_arch > process.arch
const arch = process.env.OPEN_LECTURER_BACKEND_ARCH || process.env.npm_config_target_arch || process.arch;
const version = resolveOpenLecturerCoreVersion(projectRoot);

try {
  prepareOpenLecturerCore({ projectRoot, platform, arch, version });
} catch (error) {
  console.error('❌ prepareOpenLecturerCore failed:', error.message);
  process.exit(1);
}

module.exports = function () {
  try {
    return prepareOpenLecturerCore({ projectRoot, platform, arch, version });
  } catch (error) {
    console.error('❌ prepareOpenLecturerCore failed:', error.message);
    throw error;
  }
};
