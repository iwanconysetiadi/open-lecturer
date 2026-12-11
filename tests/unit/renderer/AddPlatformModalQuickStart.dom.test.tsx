import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key) }),
}));

const models = ['gpt-5.2', 'gpt-5.2-mini', 'gpt-4o', 'text-embedding-3-large', 'dall-e-3', 'o3'];

vi.mock('@renderer/hooks/agent/useModeModeList', () => ({
  default: () => ({
    data: { models: models.map((value) => ({ label: value, value })) },
    isLoading: false,
    error: undefined,
    mutate: vi.fn(),
  }),
}));

vi.mock('@renderer/hooks/system/useProtocolDetection', () => ({
  default: () => ({ reset: vi.fn(), result: null, isDetecting: false, error: null, suggestion: null }),
}));

vi.mock('@/renderer/components/base/OlModal', () => ({
  default: ({ visible, children }: { visible?: boolean; children?: React.ReactNode }) =>
    visible ? <div>{children}</div> : null,
}));

vi.mock('@/common', () => ({ ipcBridge: { mode: { fetchModelList: { invoke: vi.fn() } } } }));

import AddPlatformModal from '@/renderer/pages/settings/components/AddPlatformModal';

const renderModal = () =>
  render(<AddPlatformModal modalProps={{ visible: true }} modalCtrl={{ close: vi.fn() }} onSubmit={vi.fn()} />);

describe('AddPlatformModal quick start', () => {
  beforeAll(() => {
    // Arco's responsive Grid reads matchMedia, which jsdom does not provide.
    window.matchMedia ??= ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  });

  it('shows popular providers as one-click choices', () => {
    renderModal();
    const popular = screen.getByTestId('popular-platforms');
    for (const name of ['OpenAI', 'Anthropic', 'Gemini', 'DeepSeek', 'OpenRouter']) {
      expect(popular).toHaveTextContent(name);
    }
  });

  it('ticks a few popular models once a provider is chosen and its model list is available', async () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'OpenAI' }));
    await waitFor(() => {
      const text = document.body.textContent ?? '';
      expect(text).toContain('gpt-5.2');
      expect(text).toContain('gpt-4o');
      expect(text).toContain('o3');
    });
    // Non-chat models are not auto-selected (they may still appear as dropdown options).
    const selected = Array.from(document.querySelectorAll('.arco-select-view-value, .arco-tag')).map(
      (el) => el.textContent
    );
    expect(selected.join(' ')).not.toContain('dall-e-3');
  });
});
