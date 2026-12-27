/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Family names of the bundled assistants. The first name stays the identity
 * (what an assistant is called and @mentioned by); the family name is display only.
 */
const FAMILY_NAMES: Record<string, string> = {
  Nora: 'Setiadi',
  Risa: 'Kencana',
  Lita: 'Maheswari',
  Rita: 'Anindita',
  Cita: 'Pramesti',
  Gita: 'Kusuma',
  Sita: 'Paramita',
  Nita: 'Larasati',
  Lina: 'Pradipta',
  Vina: 'Kusumo',
  Lana: 'Hartono',
  Dita: 'Pramudya',
  Dina: 'Kirana',
  Rena: 'Saputra',
  Tera: 'Wiranata',
  Sena: 'Mahendra',
  Kira: 'Narendra',
  Reva: 'Baskara',
  Dira: 'Anggara',
  Meta: 'Dirgantara',
};

/** "Lita" -> "Lita Maheswari" for bundled assistants; any other name is returned unchanged. */
export const withFamilyName = (firstName: string, source?: string): string => {
  const family = source === 'builtin' ? FAMILY_NAMES[firstName.trim()] : undefined;
  return family ? `${firstName} ${family}` : firstName;
};
