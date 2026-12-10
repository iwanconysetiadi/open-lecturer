import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthoringTemplatePreferences } from '@/common/adapter/ipcBridge';
import type { ProjectSourceFile } from '@/renderer/components/workspace/ProjectSourceBrowser';

const mocks = vi.hoisted(() => ({
  save: vi.fn().mockResolvedValue(undefined),
  mutate: vi.fn().mockResolvedValue(undefined),
  preferences: undefined as AuthoringTemplatePreferences | undefined,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@renderer/hooks/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));
vi.mock('swr', () => ({
  default: () => ({ data: mocks.preferences, error: undefined, isLoading: false, mutate: mocks.mutate }),
}));
vi.mock('@/common', () => ({
  ipcBridge: { authoring: { setTemplates: { invoke: mocks.save }, getTemplates: { invoke: vi.fn() } } },
}));
vi.mock('@/renderer/pages/settings/components/SettingsPageWrapper', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@arco-design/web-react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@arco-design/web-react')>();
  return { ...actual, Message: { success: vi.fn(), error: vi.fn() } };
});

import AssetNavigator from '@renderer/components/studio/AssetNavigator';
import BuildDrawer from '@renderer/components/studio/BuildDrawer';
import TemplateSettings from '@/renderer/pages/settings/ToolsSettings/templates';
import { DEFAULT_TEMPLATE_PREFERENCES } from '@/renderer/pages/settings/ToolsSettings/templates/templatePreferences';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.preferences = undefined;
});

const sourceFile: ProjectSourceFile = {
  name: 'main.tex',
  relativePath: 'main.tex',
  fullPath: 'D:/Project/main.tex',
  peId: 'root',
  rootName: 'Project',
  rootPath: 'D:/Project',
};

describe('authoring panels', () => {
  it('starts with semantic groups collapsed instead of dumping every project file', () => {
    const onOpen = vi.fn();
    render(
      <AssetNavigator
        files={[sourceFile, { ...sourceFile, name: 'figure.png', relativePath: 'figures/figure.png' }]}
        activeFile={sourceFile}
        disabled={false}
        onOpen={onOpen}
      />
    );
    expect(screen.getByText('main.tex')).toBeVisible();
    expect(screen.queryByText('figure.png')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /studio.latex.assets.figures/ }));
    expect(screen.getByText('figure.png')).toBeVisible();
  });

  it('keeps source selection disabled while unsaved work must be preserved', () => {
    render(<AssetNavigator files={[sourceFile]} activeFile={sourceFile} disabled onOpen={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'main.tex' })).toBeDisabled();
  });

  it('shows a compiler error and navigates through its real location callback', () => {
    const diagnostic = {
      severity: 'error' as const,
      message: 'Undefined control sequence',
      file: 'chapters/ch01.tex',
      line: 6,
    };
    const jump = vi.fn();
    render(
      <BuildDrawer
        result={{ ok: false, diagnostics: [diagnostic], log: 'compiler log' }}
        error={null}
        compiling={false}
        duration={1200}
        expanded
        tab='problems'
        onTab={vi.fn()}
        onToggle={vi.fn()}
        canJump={() => true}
        onJump={jump}
        sourceLine={() => '\\setChapColor{Blue}'}
      />
    );
    expect(screen.getByText('chapters/ch01.tex:6')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'studio.latex.ui.jumpToLine' }));
    expect(jump).toHaveBeenCalledWith(diagnostic);
  });

  it('does not offer an active error jump when the source file cannot be resolved', () => {
    render(
      <BuildDrawer
        result={{ ok: false, diagnostics: [{ severity: 'error', message: 'Error', line: 6 }] }}
        error={null}
        compiling={false}
        duration={null}
        expanded
        tab='problems'
        onTab={vi.fn()}
        onToggle={vi.fn()}
        canJump={() => false}
        onJump={vi.fn()}
        sourceLine={() => null}
      />
    );
    expect(screen.getByRole('button', { name: 'studio.latex.ui.jumpToLine' })).toBeDisabled();
  });
});

describe('template settings', () => {
  it('changes a category default through persisted backend preferences', async () => {
    mocks.preferences = {
      version: 1,
      examplesSeeded: true,
      templates: [
        {
          id: 'a',
          name: 'Paper A',
          category: 'paper',
          source: 'folder',
          location: 'D:/A',
          entrypoint: 'main.tex',
          isDefault: true,
        },
        {
          id: 'b',
          name: 'Paper B',
          category: 'paper',
          source: 'folder',
          location: 'D:/B',
          entrypoint: 'main.tex',
          isDefault: false,
        },
      ],
    };
    render(<TemplateSettings />);
    // Non-default rows are Paper B first, then the bundled slides templates.
    fireEvent.click(screen.getAllByRole('button', { name: 'settings.templates.useDefault' })[0]);
    await waitFor(() => expect(mocks.save).toHaveBeenCalled());
    expect(
      mocks.save.mock.calls[0][0].templates
        .filter((template: { isDefault: boolean }) => template.isDefault)
        .map((template: { id: string }) => template.id)
    ).toEqual(['b', 'open-lecturer-slides-latex-lecture']);
  });

  it('removing a registration updates metadata without deleting any files', async () => {
    mocks.preferences = {
      version: 1,
      examplesSeeded: true,
      templates: [
        {
          id: 'a',
          name: 'Book',
          category: 'book',
          source: 'folder',
          location: 'D:/Book',
          entrypoint: 'main.tex',
          isDefault: true,
        },
      ],
    };
    render(<TemplateSettings />);
    fireEvent.click(screen.getByRole('button', { name: 'settings.templates.remove' }));
    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith({
        version: 1,
        templates: DEFAULT_TEMPLATE_PREFERENCES.templates,
      })
    );
  });
});
