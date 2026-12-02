import React from 'react';
import classNames from 'classnames';

export type WorkspaceShellProps = {
  /** Page title; the page owns the translated string. */
  title: React.ReactNode;
  /** Active project name shown next to the title. */
  projectName?: string;
  /** Optional status/badge rendered beside the title. */
  badge?: React.ReactNode;
  /** Header actions, aligned to the trailing edge. */
  actions?: React.ReactNode;
  /** Main artifact area. */
  children: React.ReactNode;
  /** Optional contextual panel (cowork / inspector / preview). */
  aside?: React.ReactNode;
  /** Starting width for the contextual panel, in pixels. */
  asideWidth?: number;
  className?: string;
  contentClassName?: string;
};

/**
 * Shared workspace scaffold: compact header, main artifact area, and an
 * optional contextual panel. It owns no copy — every visible string is passed
 * in by the page, so the shell stays i18n-neutral.
 *
 * This is the Wave 0 contract. Wave 1 wires it into the migrated pages.
 */
export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  title,
  projectName,
  badge,
  actions,
  children,
  aside,
  asideWidth,
  className,
  contentClassName,
}) => {
  return (
    <div className={classNames('size-full min-h-0 flex flex-col bg-base text-t-primary', className)}>
      <header className='shrink-0 flex h-48px items-center gap-12px border-b border-[var(--bg-3)] bg-base px-16px'>
        <div className='flex min-w-0 items-center gap-8px'>
          <h1 className='m-0 truncate text-16px font-600 leading-24px'>{title}</h1>
          {projectName ? (
            <span className='shrink-0 rounded-full bg-2 px-8px py-2px text-12px text-t-secondary'>{projectName}</span>
          ) : null}
          {badge}
        </div>
        {actions ? <div className='ms-auto flex shrink-0 items-center gap-8px'>{actions}</div> : null}
      </header>

      <div className='flex min-h-0 flex-1'>
        <main className={classNames('min-w-0 flex-1 overflow-auto', contentClassName)}>{children}</main>
        {aside ? (
          <aside
            className='shrink-0 overflow-auto border-s border-[var(--bg-3)] bg-1'
            style={asideWidth ? { width: asideWidth } : undefined}
          >
            {aside}
          </aside>
        ) : null}
      </div>
    </div>
  );
};
