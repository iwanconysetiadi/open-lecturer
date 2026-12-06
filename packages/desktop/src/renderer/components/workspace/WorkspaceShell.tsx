import React from 'react';
import classNames from 'classnames';
import styles from './WorkspaceShell.module.css';

export type WorkspaceHeaderProps = {
  title: React.ReactNode;
  icon?: React.ReactNode;
  context?: React.ReactNode;
  actions?: React.ReactNode;
  /** Custom header content for conversation and file panel controls. */
  children?: React.ReactNode;
  className?: string;
};

/** Shared page chrome with consistent identity, context controls, and trailing actions. */
export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  title,
  icon,
  context,
  actions,
  children,
  className,
}) => (
  <header className={classNames(styles.header, className)} data-workspace-header>
    {children ?? (
      <>
        <div className={styles.identity}>
          {icon ? (
            <span className={styles.headerIcon} aria-hidden='true'>
              {icon}
            </span>
          ) : null}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {context ? <div className={styles.headerContext}>{context}</div> : null}
        {actions ? <div className={styles.headerActions}>{actions}</div> : null}
      </>
    )}
  </header>
);

export type WorkspaceShellProps = {
  /** Page title; the page owns the translated string. */
  title: React.ReactNode;
  /** Page identity icon, rendered using the shared header dimensions. */
  icon?: React.ReactNode;
  /** Optional custom header that replaces the default title bar. */
  header?: React.ReactNode;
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
  icon,
  header,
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
    <div className={classNames('size-full min-h-0 flex flex-col bg-base text-t-primary', styles.shell, className)}>
      {header ?? (
        <WorkspaceHeader
          title={title}
          icon={icon}
          context={
            projectName || badge ? (
              <>
                {projectName ? <span className={styles.project}>{projectName}</span> : null}
                {badge}
              </>
            ) : undefined
          }
          actions={actions}
        />
      )}

      <div className={classNames('flex min-h-0 flex-1', styles.body)}>
        <main className={classNames('min-w-0 flex-1 overflow-auto', styles.main, contentClassName)}>{children}</main>
        {aside ? (
          <aside
            className={classNames('shrink-0 overflow-auto border-s border-[var(--bg-3)] bg-1', styles.aside)}
            style={asideWidth ? { width: asideWidth } : undefined}
          >
            {aside}
          </aside>
        ) : null}
      </div>
    </div>
  );
};
