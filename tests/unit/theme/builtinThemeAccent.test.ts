/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { parse, type Rule } from 'postcss';
import { describe, expect, it } from 'vitest';
import { BUILTIN_THEMES } from '@renderer/theme/builtinThemes';

/** The `r,g,b` triplet of a `#rrggbb` color. */
const triplet = (hex: string): string => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(',');

/** Selectors of every rule that declares the given custom property. */
const selectorsDeclaring = (css: string, property: string): string[] => {
  const selectors: string[] = [];
  parse(css).walkDecls(property, (decl) => {
    selectors.push(...(decl.parent as Rule).selectors.map((selector) => selector.trim()));
  });
  return selectors;
};

describe('built-in theme accent', () => {
  // Arco declares its --primary-* ramp on `body`, so a value declared only on
  // `:root` is merely inherited and loses: buttons and switches stay Arco blue.
  it.each(BUILTIN_THEMES.filter((theme) => theme.css).map((theme) => [theme.id, theme.css]))(
    '%s declares its accent ramp on body',
    (_id, css) => {
      expect(selectorsDeclaring(css as string, '--primary-6')).toContain('body');
    }
  );

  // Arco paints with `rgb(var(--primary-6))`, so a hex value is invalid there
  // and the switch or button it colors turns transparent.
  it.each(BUILTIN_THEMES.filter((theme) => theme.css).map((theme) => [theme.id, theme]))(
    '%s gives Arco its accent ramp as r,g,b triplets',
    (_id, theme) => {
      const values = new Map<string, string>();
      parse(theme.css as string).walkDecls(/^--primary-\d+$/, (decl) => {
        values.set(decl.prop, decl.value.replaceAll(' ', ''));
      });

      for (const value of values.values()) {
        expect(value).toMatch(/^\d{1,3},\d{1,3},\d{1,3}$/);
      }
      const tokens = theme.tokens[theme.appearance] as Record<string, string>;
      expect(values.get('--primary-6')).toBe(triplet(tokens['--primary']));
    }
  );
});
