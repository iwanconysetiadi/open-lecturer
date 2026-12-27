/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AppErrorBoundary from '@/renderer/components/layout/AppLoader/AppErrorBoundary';
import { RENDERER_CRASH_LOG_PREFIX } from '@/common/config/constants';

vi.mock('i18next', () => ({ default: { t: (key: string) => key } }));

const Broken: React.FC = () => {
  throw new Error('boom');
};

describe('AppErrorBoundary', () => {
  const reload = vi.fn();
  let logged: string[];

  beforeEach(() => {
    logged = [];
    vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      logged.push(String(args[0]));
    });
    vi.stubGlobal('location', { hash: '#/settings/agent', reload });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    reload.mockClear();
  });

  it('shows its content while nothing fails', () => {
    render(
      <AppErrorBoundary>
        <span>page</span>
      </AppErrorBoundary>
    );

    expect(screen.getByText('page')).toBeInTheDocument();
  });

  it('shows a message with a way to reload instead of an empty screen', () => {
    render(
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>
    );

    expect(screen.getByText('common.appError.title')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'common.reload' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('offers the home page, because reloading the same page may fail again', () => {
    render(
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.appError.home' }));

    expect(window.location.hash).toBe('#/guid');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reports the failing page to the app log', () => {
    render(
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>
    );

    const report = logged.find((line) => line.startsWith(RENDERER_CRASH_LOG_PREFIX));
    expect(report).toContain('#/settings/agent');
    expect(report).toContain('boom');
  });

  it('clears the message when the user moves to another page', () => {
    const { rerender } = render(
      <AppErrorBoundary resetKey='/a'>
        <Broken />
      </AppErrorBoundary>
    );

    rerender(
      <AppErrorBoundary resetKey='/b'>
        <span>next page</span>
      </AppErrorBoundary>
    );

    expect(screen.getByText('next page')).toBeInTheDocument();
  });
});
