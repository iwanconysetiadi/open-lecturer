/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Tooltip } from '@arco-design/web-react';
import { act, cleanup, render } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanupSiderTooltips, getSiderTooltipProps } from '@/renderer/utils/ui/siderTooltip';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const popups = () => Array.from(document.querySelectorAll<HTMLElement>('.arco-tooltip'));

const Open: React.FC<{ show: boolean; sider?: boolean }> = ({ show, sider }) =>
  show ? (
    <Tooltip content='hint' {...(sider ? getSiderTooltipProps(true) : {})} popupVisible>
      <span>target</span>
    </Tooltip>
  ) : null;

const flush = () => act(() => vi.advanceTimersByTime(1000));

describe('cleanupSiderTooltips', () => {
  it.each([
    ['a sidebar tooltip', true],
    ['any other tooltip', false],
  ])('lets React take down %s afterwards', (_label, sider) => {
    vi.useFakeTimers();
    const view = render(<Open show sider={sider} />);
    flush();
    expect(popups()).toHaveLength(1);

    cleanupSiderTooltips();

    expect(() => {
      view.rerender(<Open show={false} />);
      flush();
      view.unmount();
    }).not.toThrow();
  });

  it('hides a lingering sidebar tooltip and leaves other tooltips alone', () => {
    vi.useFakeTimers();
    render(
      <>
        <Open show sider />
        <Open show />
      </>
    );
    flush();

    cleanupSiderTooltips();

    const sidebar = document.querySelector<HTMLElement>('.sider-tooltip-popup');
    const other = popups().find((node) => !node.classList.contains('sider-tooltip-popup'));
    expect(sidebar?.style.display).toBe('none');
    expect(other).toBeDefined();
    expect(other?.style.display).not.toBe('none');
  });
});
