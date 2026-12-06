/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';

export const BEAMER_DOCUMENT_CLASS_PATTERN = /\\documentclass(?:\s*\[[^\]]*\])?\s*\{[^}]*beamer[^}]*\}/i;
export const MAX_SOURCE_BYTES = 2 * 1024 * 1024;

const SLIDES_DIRECTORY_PATTERN = /(?:^|\/)slides(?:\/|$)/i;

export function normalizedPath(path: string): string {
  return path.replaceAll('\\', '/').replace(/^\.\//, '');
}

export function fileIdentity(file: ProjectSourceFile): string {
  return `${file.peId}:${normalizedPath(file.relativePath)}`;
}

export function isSlidesFile(file: ProjectSourceFile): boolean {
  return SLIDES_DIRECTORY_PATTERN.test(normalizedPath(file.relativePath));
}

export function isTexFile(file: ProjectSourceFile): boolean {
  return file.name.toLowerCase().endsWith('.tex');
}

export function beamerRootPriority(file: ProjectSourceFile): number {
  const name = normalizedPath(file.relativePath).split('/').pop()?.toLowerCase();
  if (name === 'main.tex') return 0;
  if (name === 'slides.tex') return 1;
  if (name === 'presentation.tex') return 2;
  return 3;
}
