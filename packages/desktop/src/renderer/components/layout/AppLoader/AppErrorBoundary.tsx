/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button } from '@arco-design/web-react';
import classNames from 'classnames';
import i18n from 'i18next';
import React from 'react';
import { RENDERER_CRASH_LOG_PREFIX } from '@/common/config/constants';

type AppErrorBoundaryProps = {
  children: React.ReactNode;
  /** A change of this value, such as the route, dismisses the error message. */
  resetKey?: string;
  /** Fill the whole window, for the boundary around the entire app. */
  fullScreen?: boolean;
};

type AppErrorBoundaryState = { error: Error | null };

/**
 * Without a boundary React removes the whole tree when rendering fails, which
 * leaves an empty window. This says what happened and offers a way out.
 */
class AppErrorBoundary extends React.Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error(
      `${RENDERER_CRASH_LOG_PREFIX} ${window.location.hash} ${error.stack ?? error.message}${info.componentStack ?? ''}`
    );
  }

  componentDidUpdate(previous: AppErrorBoundaryProps): void {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private reload = (): void => window.location.reload();

  private goHome = (): void => {
    window.location.hash = '#/guid';
    window.location.reload();
  };

  render(): React.ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div
        role='alert'
        className={classNames(
          'flex w-full flex-col items-center justify-center gap-12px bg-bg-1 px-24px text-center',
          this.props.fullScreen ? 'min-h-screen' : 'h-full min-h-240px'
        )}
      >
        <div className='text-18px font-600 text-t-primary'>{i18n.t('common.appError.title')}</div>
        <div className='max-w-420px text-13px leading-20px text-t-secondary'>
          {i18n.t('common.appError.description')}
        </div>
        <div className='flex flex-wrap items-center justify-center gap-10px'>
          <Button type='primary' shape='round' onClick={this.reload}>
            {i18n.t('common.reload')}
          </Button>
          <Button shape='round' onClick={this.goHome}>
            {i18n.t('common.appError.home')}
          </Button>
        </div>
        <div className='max-w-560px break-words text-11px text-t-tertiary'>{error.message.slice(0, 200)}</div>
      </div>
    );
  }
}

export default AppErrorBoundary;
