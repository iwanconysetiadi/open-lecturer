/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ThemeAppearance } from '@/common/theme/types';
import { BUILTIN_THEMES, DEFAULT_THEME_ID } from './presets.ts';

/** Built-in theme whose real variables seed the template for each appearance. */
const TEMPLATE_SOURCE_ID: Record<ThemeAppearance, string> = { light: DEFAULT_THEME_ID, dark: 'arang' };

/**
 * Starting CSS for a new custom theme: the full, real variable set of a built-in theme, so the user
 * only has to change colour values instead of writing CSS from scratch.
 */
export const buildCssThemeTemplate = (appearance: ThemeAppearance, hint: string): string => {
  const source = BUILTIN_THEMES.find((theme) => theme.id === TEMPLATE_SOURCE_ID[appearance]);
  const tokens = source?.tokens?.[appearance] ?? {};
  const declarations = Object.entries(tokens).map(([name, value]) => `  ${name}: ${value};`);
  // The Arco primary ramp lives in the theme's own css block as `:root { --primary-N: ...; }`.
  const ramp = [...(source?.css ?? '').matchAll(/(--primary-\d+:\s*[^;]+;)/g)].map((match) => `  ${match[1]}`);
  return `/* ${hint} */\n:root {\n${[...declarations, ...ramp].join('\n')}\n}\n`;
};
