/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Theme, ThemeTokens } from '@/common/theme/types';
import { LIGHT_THEME_ID, DARK_THEME_ID } from '@/common/theme/constants';

const T0 = 0;

/**
 * The token contract intentionally excludes Arco's own `--primary-*` ramp, so a
 * colored theme must also supply it here. Arco buttons and inputs read that ramp
 * rather than `--primary`. Declarations are emitted through `processCustomCss`,
 * which appends `!important`, so specificity does not decide the winner.
 */
const arcoPrimaryScale = (values: readonly string[]): string =>
  `:root {\n${values.map((value, index) => `  --primary-${index + 1}: ${value};`).join('\n')}\n}`;

const defineTheme = (theme: {
  id: string;
  name: string;
  appearance: Theme['appearance'];
  tokens: ThemeTokens;
  primaryScale: readonly string[];
}): Theme => ({
  id: theme.id,
  name: theme.name,
  appearance: theme.appearance,
  tokens: theme.tokens,
  css: arcoPrimaryScale(theme.primaryScale),
  builtin: true,
  created_at: T0,
  updated_at: T0,
});

/** Cream paper, deep teal actions, terracotta brand, amber tips. */
const TROPIKA = defineTheme({
  id: 'tropika',
  name: 'Tropika',
  appearance: 'light',
  tokens: {
    light: {
      '--bg-base': '#fffdf8',
      '--bg-1': '#fdf6ea',
      '--bg-2': '#f7ecdc',
      '--bg-3': '#ecdcc6',
      '--bg-6': '#b9a58c',
      '--bg-hover': '#f6ead6',
      '--bg-active': '#efdfc7',
      '--text-primary': '#241c16',
      '--text-secondary': '#5b4a3c',
      '--text-disabled': '#b3a291',
      '--border-base': '#e6d6bf',
      '--border-light': '#f2e6d3',
      '--border-special': '#d9c3a5',
      '--primary': '#0f766e',
      '--success': '#2f8f5b',
      '--warning': '#d97706',
      '--danger': '#c2410c',
      '--info': '#1d7a8c',
      '--brand': '#c2410c',
      '--brand-light': '#fdeade',
      '--brand-hover': '#ea580c',
      '--message-user-bg': '#d8f3ee',
      '--message-tips-bg': '#fdf1e0',
      '--workspace-btn-bg': '#f3e7d3',
      '--thought-gradient': 'linear-gradient(90deg, #e6f7f4 0%, #fdf1e0 100%)',
      '--fill': '#faf1e3',
      '--fill-0': '#fffdf8',
      '--dialog-fill-0': '#fffdf8',
    },
  },
  primaryScale: [
    '#e6f5f2',
    '#c2eae4',
    '#93d8cf',
    '#5fc0b4',
    '#2ba79a',
    '#0f766e',
    '#0b5f59',
    '#084b46',
    '#053834',
    '#022622',
  ],
});

/** Soft rose and plum; a warm accent without glare. */
const TERATAI = defineTheme({
  id: 'teratai',
  name: 'Teratai',
  appearance: 'light',
  tokens: {
    light: {
      '--bg-base': '#fffafb',
      '--bg-1': '#fdf2f5',
      '--bg-2': '#f9e6ec',
      '--bg-3': '#efd2dc',
      '--bg-6': '#bb97a3',
      '--bg-hover': '#fbeaef',
      '--bg-active': '#f5dbe4',
      '--text-primary': '#2a1219',
      '--text-secondary': '#5f3b46',
      '--text-disabled': '#b897a1',
      '--border-base': '#efd2dc',
      '--border-light': '#f7e6ec',
      '--border-special': '#e3bcc9',
      '--primary': '#be185d',
      '--success': '#2f8f5b',
      '--warning': '#c2740a',
      '--danger': '#b91c1c',
      '--info': '#9d174d',
      '--brand': '#9d174d',
      '--brand-light': '#fbe3ec',
      '--brand-hover': '#db2777',
      '--message-user-bg': '#fbdbe7',
      '--message-tips-bg': '#fdeef3',
      '--workspace-btn-bg': '#f9e6ec',
      '--thought-gradient': 'linear-gradient(90deg, #fde8f0 0%, #fdf2f5 100%)',
      '--fill': '#fbeef3',
      '--fill-0': '#fffafb',
      '--dialog-fill-0': '#fffafb',
    },
  },
  primaryScale: [
    '#fde8f0',
    '#fac7db',
    '#f49cbf',
    '#ec6f9f',
    '#dd4480',
    '#be185d',
    '#9e144e',
    '#7d1040',
    '#5d0b30',
    '#3d0721',
  ],
});

/** Near-monochrome warm paper for long-form reading and writing. */
const KERTAS = defineTheme({
  id: 'kertas',
  name: 'Kertas',
  appearance: 'light',
  tokens: {
    light: {
      '--bg-base': '#fffefb',
      '--bg-1': '#f7f5f0',
      '--bg-2': '#efece4',
      '--bg-3': '#dfd9cc',
      '--bg-6': '#a69c88',
      '--bg-hover': '#f1eee7',
      '--bg-active': '#e8e3d8',
      '--text-primary': '#1a1a1a',
      '--text-secondary': '#4a463f',
      '--text-disabled': '#a39d92',
      '--border-base': '#ddd7c9',
      '--border-light': '#ece8de',
      '--border-special': '#cfc6b3',
      '--primary': '#1f4e79',
      '--success': '#3f7d46',
      '--warning': '#a16207',
      '--danger': '#a33a32',
      '--info': '#1f4e79',
      '--brand': '#8a6d3b',
      '--brand-light': '#f3ecdf',
      '--brand-hover': '#a98a52',
      '--message-user-bg': '#e8eef5',
      '--message-tips-bg': '#f4efe4',
      '--workspace-btn-bg': '#efece4',
      '--thought-gradient': 'linear-gradient(90deg, #eef1f5 0%, #f5f1e8 100%)',
      '--fill': '#f4f1ea',
      '--fill-0': '#fffefb',
      '--dialog-fill-0': '#fffefb',
    },
  },
  primaryScale: [
    '#eaf0f6',
    '#cfdde9',
    '#a8c2d6',
    '#7ba3c1',
    '#4f82a9',
    '#1f4e79',
    '#183e61',
    '#122f4a',
    '#0c2134',
    '#06141f',
  ],
});

/** Warm dark counterpart of Tropika for night sessions. */
const SENJA = defineTheme({
  id: 'senja',
  name: 'Senja',
  appearance: 'dark',
  tokens: {
    dark: {
      '--bg-base': '#100d0a',
      '--bg-1': '#16130f',
      '--bg-2': '#211c17',
      '--bg-3': '#2f2821',
      '--bg-6': '#6b6156',
      '--bg-hover': '#1c1814',
      '--bg-active': '#272119',
      '--text-primary': '#f5efe6',
      '--text-secondary': '#cbbfae',
      '--text-disabled': '#6b6156',
      '--border-base': '#2f2821',
      '--border-light': '#211c17',
      '--border-special': '#4a3f34',
      '--primary': '#14b8a6',
      '--success': '#34d399',
      '--warning': '#fbbf24',
      '--danger': '#f87171',
      '--info': '#38bdf8',
      '--brand': '#fb923c',
      '--brand-light': '#3a2a1c',
      '--brand-hover': '#fdba74',
      '--message-user-bg': '#12332f',
      '--message-tips-bg': '#2a2118',
      '--workspace-btn-bg': '#1c1814',
      '--thought-gradient': 'linear-gradient(135deg, #1f2b2a 0%, #2a2118 100%)',
      '--fill': '#16130f',
      '--fill-0': 'rgba(255, 255, 255, 0.06)',
      '--dialog-fill-0': '#211c17',
    },
  },
  primaryScale: [
    '#0b2f2b',
    '#0f4038',
    '#12564b',
    '#146b5e',
    '#14907f',
    '#14b8a6',
    '#3fcbb9',
    '#6fdccd',
    '#a2ece1',
    '#d5f8f2',
  ],
});

/** Cool aqua and slate; keeps colored plots readable. */
const SAMUDRA = defineTheme({
  id: 'samudra',
  name: 'Samudra',
  appearance: 'light',
  tokens: {
    light: {
      '--bg-base': '#ffffff',
      '--bg-1': '#f4f9fb',
      '--bg-2': '#e8f1f5',
      '--bg-3': '#d3e3ea',
      '--bg-6': '#92a9b3',
      '--bg-hover': '#eef6f9',
      '--bg-active': '#e2eef3',
      '--text-primary': '#0f2430',
      '--text-secondary': '#3f5a66',
      '--text-disabled': '#96aab3',
      '--border-base': '#d3e3ea',
      '--border-light': '#e6f0f4',
      '--border-special': '#bcd4dd',
      '--primary': '#0369a1',
      '--success': '#0d9488',
      '--warning': '#d97706',
      '--danger': '#be123c',
      '--info': '#0891b2',
      '--brand': '#0891b2',
      '--brand-light': '#dff2f7',
      '--brand-hover': '#06b6d4',
      '--message-user-bg': '#d9edf6',
      '--message-tips-bg': '#eaf6f9',
      '--workspace-btn-bg': '#e8f1f5',
      '--thought-gradient': 'linear-gradient(90deg, #e6f4f8 0%, #eef6f9 100%)',
      '--fill': '#eff6f9',
      '--fill-0': '#ffffff',
      '--dialog-fill-0': '#ffffff',
    },
  },
  primaryScale: [
    '#e6f1f8',
    '#c6e0ef',
    '#96c5e1',
    '#63a8d2',
    '#3189c1',
    '#0369a1',
    '#025682',
    '#024264',
    '#012f47',
    '#011d2b',
  ],
});

/** Clay and ochre; a print-like scholarly feel. */
const TERAKOTA = defineTheme({
  id: 'terakota',
  name: 'Terakota',
  appearance: 'light',
  tokens: {
    light: {
      '--bg-base': '#fffdfa',
      '--bg-1': '#fbf5ef',
      '--bg-2': '#f4e9de',
      '--bg-3': '#e6d3c2',
      '--bg-6': '#ad9382',
      '--bg-hover': '#f8efe6',
      '--bg-active': '#f0e1d3',
      '--text-primary': '#2b1d16',
      '--text-secondary': '#5c4638',
      '--text-disabled': '#b09c8d',
      '--border-base': '#e6d3c2',
      '--border-light': '#f2e6da',
      '--border-special': '#d6bca6',
      '--primary': '#9a3412',
      '--success': '#4d7c0f',
      '--warning': '#b45309',
      '--danger': '#b91c1c',
      '--info': '#a16207',
      '--brand': '#a16207',
      '--brand-light': '#f7ead1',
      '--brand-hover': '#ca8a04',
      '--message-user-bg': '#f7e3d5',
      '--message-tips-bg': '#fbf1e3',
      '--workspace-btn-bg': '#f4e9de',
      '--thought-gradient': 'linear-gradient(90deg, #f9ece0 0%, #fbf1e3 100%)',
      '--fill': '#f8f0e7',
      '--fill-0': '#fffdfa',
      '--dialog-fill-0': '#fffdfa',
    },
  },
  primaryScale: [
    '#fbeee8',
    '#f5d7c8',
    '#ecb49c',
    '#e08f6e',
    '#cf6a41',
    '#9a3412',
    '#7f2a0e',
    '#63210b',
    '#471708',
    '#2b0e05',
  ],
});

/** Maximum legibility for projection, low vision, and long sessions. */
const KONTRAS = defineTheme({
  id: 'kontras',
  name: 'Kontras',
  appearance: 'light',
  tokens: {
    light: {
      '--bg-base': '#ffffff',
      '--bg-1': '#ffffff',
      '--bg-2': '#f2f2f2',
      '--bg-3': '#595959',
      '--bg-6': '#595959',
      '--bg-hover': '#e6e6e6',
      '--bg-active': '#d9d9d9',
      '--text-primary': '#000000',
      '--text-secondary': '#1a1a1a',
      '--text-disabled': '#595959',
      '--border-base': '#595959',
      '--border-light': '#767676',
      '--border-special': '#000000',
      '--primary': '#0033cc',
      '--success': '#006b2d',
      '--warning': '#8a4b00',
      '--danger': '#b00020',
      '--info': '#0033cc',
      '--brand': '#000000',
      '--brand-light': '#e6e6e6',
      '--brand-hover': '#333333',
      '--message-user-bg': '#dbe4ff',
      '--message-tips-bg': '#fff4cc',
      '--workspace-btn-bg': '#f2f2f2',
      '--thought-gradient': 'linear-gradient(90deg, #ffffff 0%, #f2f2f2 100%)',
      '--fill': '#f2f2f2',
      '--fill-0': '#ffffff',
      '--dialog-fill-0': '#ffffff',
    },
  },
  primaryScale: [
    '#e6ebff',
    '#c2d0ff',
    '#94aaff',
    '#6685ff',
    '#3d63f0',
    '#0033cc',
    '#002aa8',
    '#002185',
    '#001961',
    '#00103d',
  ],
});

// Official themes plus the seven curated skins. "Follow system" is a virtual card
// resolved to Light/Dark in resolveActiveTheme, never listed here.
export const BUILTIN_THEMES: Theme[] = [
  {
    id: LIGHT_THEME_ID,
    name: 'Light',
    appearance: 'light',
    builtin: true,
    created_at: T0,
    updated_at: T0,
  },
  { id: DARK_THEME_ID, name: 'Dark', appearance: 'dark', builtin: true, created_at: T0, updated_at: T0 },
  TROPIKA,
  TERATAI,
  KERTAS,
  SENJA,
  SAMUDRA,
  TERAKOTA,
  KONTRAS,
];

export const BUILTIN_THEME_IDS = new Set(BUILTIN_THEMES.map((t) => t.id));
