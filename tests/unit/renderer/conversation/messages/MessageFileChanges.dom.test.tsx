/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MessageFileChanges from '@/renderer/pages/conversation/Messages/MessageFileChanges';

const { launchPreview } = vi.hoisted(() => ({ launchPreview: vi.fn() }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
  }),
}));

vi.mock('@/renderer/hooks/file/usePreviewLauncher', () => ({
  usePreviewLauncher: () => ({ launchPreview }),
}));

const changedFile = {
  file_name: 'slides/make_html.py',
  fullPath: 'slides/make_html.py',
  insertions: 19,
  deletions: 25,
  diff: '--- a/slides/make_html.py\n+++ b/slides/make_html.py\n@@ -1 +1 @@\n-old\n+new',
};

describe('MessageFileChanges artifact rows', () => {
  it('presents a changed file as a compact artifact with explicit actions', () => {
    render(<MessageFileChanges diffsChanges={[changedFile]} />);

    expect(screen.getByText('make_html.py')).toBeInTheDocument();
    expect(screen.getByTestId('artifact-file-code')).toBeInTheDocument();
    expect(screen.getByText('conversation.workspace.preview')).toBeInTheDocument();
    expect(screen.getByText('conversation.workspace.review')).toBeInTheDocument();
  });

  it('opens the file preview without exposing the diff by default', () => {
    render(<MessageFileChanges diffsChanges={[changedFile]} />);

    fireEvent.click(screen.getByText('conversation.workspace.preview'));

    expect(launchPreview).toHaveBeenCalledWith(
      expect.objectContaining({
        relativePath: 'slides/make_html.py',
        file_name: 'slides/make_html.py',
        contentType: 'code',
      })
    );
    expect(launchPreview.mock.calls[0]?.[0]?.contentType).not.toBe('diff');
  });

  it('opens the full diff only when Review changes is requested', () => {
    render(<MessageFileChanges diffsChanges={[changedFile]} />);

    fireEvent.click(screen.getByText('conversation.workspace.review'));

    expect(launchPreview).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: 'diff',
        file_name: 'slides/make_html.py',
        diffContent: changedFile.diff,
      })
    );
  });
});
