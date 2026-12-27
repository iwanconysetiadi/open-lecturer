/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TFunction } from 'i18next';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const filesAtRiskMock = vi.fn();
const removeMock = vi.fn();
const confirmMock = vi.fn();

vi.mock('@/common', () => ({
  ipcBridge: {
    conversation: {
      filesAtRisk: { invoke: (...args: unknown[]) => filesAtRiskMock(...args) },
      remove: { invoke: (...args: unknown[]) => removeMock(...args) },
    },
  },
}));

vi.mock('@arco-design/web-react', () => ({
  Modal: { confirm: (...args: unknown[]) => confirmMock(...args) },
}));

import { removeConversationWithFiles } from '@/renderer/pages/conversation/GroupedHistory/utils/removeConversationWithFiles';

const t = ((key: string) => key) as unknown as TFunction;

/** Answer the dialog by pressing one of its two buttons. */
const answerWith = (button: 'onOk' | 'onCancel') =>
  confirmMock.mockImplementation((config: Record<'onOk' | 'onCancel', () => void>) => config[button]());

describe('removeConversationWithFiles', () => {
  beforeEach(() => {
    filesAtRiskMock.mockReset();
    removeMock.mockReset();
    removeMock.mockResolvedValue(true);
    confirmMock.mockReset();
  });

  it('deletes without asking when no files are affected', async () => {
    filesAtRiskMock.mockResolvedValue(null);

    await expect(removeConversationWithFiles('c1', t)).resolves.toBe(true);

    expect(confirmMock).not.toHaveBeenCalled();
    expect(removeMock).toHaveBeenCalledWith({ id: 'c1' });
  });

  it.each([
    ['onOk', true],
    ['onCancel', false],
  ] as const)('passes the answer of %s as delete_files=%s', async (button, deleteFiles) => {
    filesAtRiskMock.mockResolvedValue('/docs/Chat/2026-12-26 Lita (1bc7781d)');
    answerWith(button);

    await removeConversationWithFiles('c1', t);

    expect(removeMock).toHaveBeenCalledWith({ id: 'c1', delete_files: deleteFiles });
  });

  it('keeps deleting when the check is not available', async () => {
    filesAtRiskMock.mockRejectedValue(new Error('404'));

    await removeConversationWithFiles('c1', t);

    expect(removeMock).toHaveBeenCalledWith({ id: 'c1' });
  });
});
