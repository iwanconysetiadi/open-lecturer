/**
 * Resolve the open-lecturer-core version tag to download for packaging.
 *
 * Order:
 *   1. OPEN_LECTURER_BACKEND_VERSION env (ad-hoc override, e.g. CI dispatch input)
 *   2. "openLecturerCoreVersion" field in repo-root package.json (the pin)
 *   3. 'latest' (GitHub API releases/latest; non-reproducible fallback)
 *
 * Keep this file tiny and dependency-free — it's required from both
 * scripts/prepareOpenLecturerCore.js and scripts/pack-web-cli.js before
 * any project-level install has necessarily completed.
 */

const fs = require('fs');
const path = require('path');

function resolveOpenLecturerCoreVersion(projectRoot) {
  const envOverride = process.env.OPEN_LECTURER_BACKEND_VERSION;
  if (envOverride && envOverride.trim()) {
    return envOverride.trim();
  }

  try {
    const pkgPath = path.join(projectRoot, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    if (pkg && typeof pkg.openLecturerCoreVersion === 'string' && pkg.openLecturerCoreVersion.trim()) {
      return pkg.openLecturerCoreVersion.trim();
    }
  } catch {
    // fall through
  }

  return 'latest';
}

module.exports = { resolveOpenLecturerCoreVersion };
