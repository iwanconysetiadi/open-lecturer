/**
 * Resolve the Open Lecturer Core-compatible backend binary path.
 *
 * Search order:
 *  1. OPEN_LECTURER_CORE_BIN env override (path, resolved to absolute)
 *  2. OPEN_LECTURER_BACKEND_BIN compatibility alias
 *  3. Bundled with app (production)
 *  4. Local development build (`bun run start` from a source checkout)
 *  5. System PATH
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execSync } from 'node:child_process';

const BINARY_NAME = 'open-lecturer-core';
const BIN_ENV_VARS = ['OPEN_LECTURER_CORE_BIN', 'OPEN_LECTURER_BACKEND_BIN'] as const;
const MAX_DIR_ENTRIES = 20;
const MAX_LOOKUP_TEXT_LENGTH = 1000;

type BackendBinaryResolveDiagnostics = {
  envOverridePath?: string;
  envOverrideExists?: boolean;
  resourcesPath?: string;
  runtimeKey: string;
  binaryName: string;
  checkedBundledPath?: string;
  bundledDirExists?: boolean;
  runtimeDirExists?: boolean;
  resourcesDirEntries?: string[];
  runtimeDirEntries?: string[];
  localDevPath?: string;
  pathLookupCommand: string;
  pathLookupResult?: string;
  pathLookupError?: string;
};

class BackendBinaryResolveError extends Error {
  readonly diagnostics: BackendBinaryResolveDiagnostics;

  constructor(message: string, diagnostics: BackendBinaryResolveDiagnostics) {
    super(message);
    this.name = 'BackendBinaryResolveError';
    this.diagnostics = diagnostics;
  }
}

function getBinaryName(): string {
  return process.platform === 'win32' ? `${BINARY_NAME}.exe` : BINARY_NAME;
}

function getRuntimeKey(): string {
  return `${process.platform}-${process.arch}`;
}

function listDirEntries(dirPath: string): string[] | undefined {
  try {
    return readdirSync(dirPath, { withFileTypes: true })
      .slice(0, MAX_DIR_ENTRIES)
      .map((entry) => `${entry.name}${entry.isDirectory() ? '/' : ''}`);
  } catch {
    return undefined;
  }
}

function trimLookupText(text: string): string {
  return text.trim().slice(0, MAX_LOOKUP_TEXT_LENGTH);
}

/**
 * Resolve the backend binary path.
 * Returns the absolute path to the binary, or throws if not found.
 */
export function resolveBinaryPath(): string {
  const runtimeKey = getRuntimeKey();
  const binaryName = getBinaryName();
  const diagnostics: BackendBinaryResolveDiagnostics = {
    runtimeKey,
    binaryName,
    pathLookupCommand: process.platform === 'win32' ? `where ${BINARY_NAME}` : `which ${BINARY_NAME}`,
  };

  const override = envOverridePath(diagnostics);
  if (override) return override;

  const bundled = bundledPath(runtimeKey, binaryName, diagnostics);
  if (bundled) return bundled;

  const local = localDevPath(runtimeKey, binaryName, diagnostics);
  if (local) return local;

  const fromPath = resolveFromSystemPATH(diagnostics);
  if (fromPath) return fromPath;

  throw new BackendBinaryResolveError(
    `Cannot find "${BINARY_NAME}" binary. Checked bundled location and system PATH.`,
    diagnostics
  );
}

/**
 * Honor the Open Lecturer Core env override, then the legacy Open Lecturer alias.
 * The value is resolved to an absolute path (relative to process.cwd) so it
 * survives the backend launcher spawning with a different working directory.
 * Returns the path when it points at an existing file. When the variable is
 * set but the file is missing, throws so a typo fails loudly instead of
 * silently falling back to the bundled or PATH binary.
 */
function envOverridePath(diagnostics: BackendBinaryResolveDiagnostics): string | null {
  const envVar = BIN_ENV_VARS.find((name) => process.env[name]?.trim());
  if (!envVar) return null;

  const raw = process.env[envVar]!.trim();

  const absolute = resolve(raw);
  diagnostics.envOverridePath = absolute;
  const exists = existsSync(absolute);
  diagnostics.envOverrideExists = exists;
  if (exists) return absolute;

  throw new BackendBinaryResolveError(`${envVar} is set to "${raw}" but no file exists at "${absolute}".`, diagnostics);
}

/**
 * Check bundled binary in resources directory.
 * Layout: bundled-open-lecturer-core/{platform}-{arch}/open-lecturer-core[.exe]
 */
function bundledPath(
  runtimeKey: string,
  binaryName: string,
  diagnostics: BackendBinaryResolveDiagnostics
): string | null {
  const resourcesPath = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  if (!resourcesPath) return null;
  diagnostics.resourcesPath = resourcesPath;

  const bundledDir = join(resourcesPath, 'bundled-open-lecturer-core');
  const runtimeDir = join(bundledDir, runtimeKey);
  const candidate = join(runtimeDir, binaryName);
  diagnostics.checkedBundledPath = candidate;
  diagnostics.bundledDirExists = existsSync(bundledDir);
  diagnostics.runtimeDirExists = existsSync(runtimeDir);
  diagnostics.resourcesDirEntries = listDirEntries(resourcesPath);
  diagnostics.runtimeDirEntries = listDirEntries(runtimeDir);

  if (existsSync(candidate)) return candidate;
  return null;
}

/**
 * Development fallback for `bun run start`, where Electron's resourcesPath is Electron's own
 * folder and holds no bundled core. Mirrors `bun run preview`: use the newest local build under
 * the project root (cwd), either a cargo build or the fetched bundled copy.
 */
function localDevPath(
  runtimeKey: string,
  binaryName: string,
  diagnostics: BackendBinaryResolveDiagnostics
): string | null {
  const root = process.cwd();
  const runtimeDir = join(root, 'resources', 'bundled-open-lecturer-core', runtimeKey);
  const candidates = [
    join(root, 'core', 'target', 'debug', binaryName),
    join(root, 'core', 'target', 'release', binaryName),
    join(runtimeDir, binaryName),
  ].filter((candidate) => existsSync(candidate));
  if (candidates.length === 0) return null;

  const mtime = (file: string): number => {
    try {
      return statSync(file).mtimeMs;
    } catch {
      return 0;
    }
  };
  const best = candidates.toSorted((a, b) => mtime(b) - mtime(a))[0];
  diagnostics.localDevPath = best;

  // The core reads its managed resources from here; the bundled copy ships beside the binary.
  const managedResources = join(runtimeDir, 'managed-resources');
  if (!process.env.OPEN_LECTURER_BUNDLED_MANAGED_RESOURCES && existsSync(managedResources)) {
    process.env.OPEN_LECTURER_BUNDLED_MANAGED_RESOURCES = managedResources;
  }
  return best;
}

/**
 * Try to find the binary on the system PATH.
 */
function resolveFromSystemPATH(diagnostics: BackendBinaryResolveDiagnostics): string | null {
  try {
    const result = execSync(diagnostics.pathLookupCommand, { encoding: 'utf-8', timeout: 5000 }).trim();
    diagnostics.pathLookupResult = trimLookupText(result);
    const firstMatch = result.split(/\r?\n/).find((line) => line.trim());
    if (firstMatch && existsSync(firstMatch.trim())) return firstMatch.trim();
  } catch (error) {
    diagnostics.pathLookupError = error instanceof Error ? trimLookupText(error.message) : String(error);
    return null;
  }
  return null;
}

export type { BackendBinaryResolveDiagnostics };
