import { Button } from '@arco-design/web-react';
import { CheckOne, CloseOne, Down, Info, LoadingOne, Up } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { LatexCompileResponse, LatexDiagnosticDto } from '@/common/adapter/ipcBridge';
import styles from './LatexStudio.module.css';

export type BuildTab = 'problems' | 'warnings' | 'buildLog' | 'output';
type Props = {
  result: LatexCompileResponse | null;
  error: string | null;
  compiling: boolean;
  duration: number | null;
  expanded: boolean;
  tab: BuildTab;
  onTab: (tab: BuildTab) => void;
  onToggle: () => void;
  canJump: (diagnostic: LatexDiagnosticDto) => boolean;
  onJump: (diagnostic: LatexDiagnosticDto) => void;
  sourceLine: (diagnostic: LatexDiagnosticDto) => string | null;
};

export default function BuildDrawer({
  result,
  error,
  compiling,
  duration,
  expanded,
  tab,
  onTab,
  onToggle,
  canJump,
  onJump,
  sourceLine,
}: Props) {
  const { t } = useTranslation();
  const diagnostics = result?.diagnostics ?? [];
  const errors = diagnostics.filter((item) => item.severity === 'error');
  const warnings = diagnostics.filter((item) => item.severity === 'warning');
  const failed = Boolean(error || (result && !result.ok));
  const status = compiling ? 'compiling' : failed ? 'buildFailed' : result?.ok ? 'buildSuccessful' : 'ready';
  const Icon = compiling ? LoadingOne : failed ? CloseOne : result?.ok ? CheckOne : Info;
  const count = { problems: errors.length + (error ? 1 : 0), warnings: warnings.length };
  const entries = tab === 'warnings' ? warnings : errors;
  return (
    <footer className={styles.buildDrawer}>
      <div className={styles.buildHeader}>
        <div className={styles.buildTabs} role='tablist' aria-label={t('studio.latex.diagnostics')}>
          {(['problems', 'warnings', 'buildLog', 'output'] as const).map((key) => (
            <Button
              key={key}
              type='text'
              role='tab'
              aria-selected={tab === key && expanded}
              className={`${styles.buildTab} ${expanded && tab === key ? styles.activeTab : ''}`}
              onClick={() => onTab(key)}
            >
              {t(`studio.latex.ui.${key}`)}
              {key === 'problems' || key === 'warnings' ? (
                <span className={key === 'problems' && count[key] ? styles.errorCount : styles.count}>
                  {count[key]}
                </span>
              ) : null}
            </Button>
          ))}
        </div>
        <span
          className={`${styles.buildStatus} ${failed ? styles.failed : result?.ok ? styles.success : ''}`}
          role='status'
        >
          <Icon size={14} className={compiling ? styles.spinning : undefined} />
          {t(status === 'compiling' ? 'studio.latex.compiling' : `studio.latex.ui.${status}`)}
          {duration !== null && !compiling ? (
            <span className={styles.duration}>{(duration / 1000).toFixed(1)} s</span>
          ) : null}
        </span>
        <Button
          type='text'
          size='mini'
          icon={expanded ? <Down size={14} /> : <Up size={14} />}
          aria-expanded={expanded}
          aria-label={t(expanded ? 'studio.latex.ui.collapseBuild' : 'studio.latex.ui.expandBuild')}
          onClick={onToggle}
        />
      </div>
      {expanded ? (
        <div className={styles.buildContent} role='tabpanel' aria-label={t(`studio.latex.ui.${tab}`)}>
          {tab === 'buildLog' ? (
            <pre className={styles.log}>{result?.log ?? error ?? t('studio.latex.ui.noBuildLog')}</pre>
          ) : tab === 'output' ? (
            <div className={styles.output}>
              <span className={styles.subtleLabel}>{t('studio.latex.projectOutput')}</span>
              <code>{result?.artifact_path ?? t('studio.latex.ui.noOutput')}</code>
            </div>
          ) : (
            <div className={styles.problemList}>
              {error && tab === 'problems' ? (
                <div className={styles.problemRow}>
                  <CloseOne size={16} className='text-danger' />
                  <span>{error}</span>
                </div>
              ) : null}
              {entries.map((diagnostic, index) => (
                <div key={`${index}:${diagnostic.message}`} className={styles.problemRow}>
                  {diagnostic.severity === 'error' ? (
                    <CloseOne size={16} className='text-danger' />
                  ) : (
                    <Info size={16} className='text-warning' />
                  )}
                  <div className='min-w-0 flex-1'>
                    <div className={styles.problemMessage}>{diagnostic.message}</div>
                    {diagnostic.file || diagnostic.line ? (
                      <div className={styles.problemLocation}>
                        {diagnostic.file}
                        {diagnostic.line ? `:${diagnostic.line}` : ''}
                      </div>
                    ) : null}
                    {sourceLine(diagnostic) ? (
                      <pre className={styles.sourceSnippet}>{sourceLine(diagnostic)}</pre>
                    ) : null}
                  </div>
                  {diagnostic.line ? (
                    <Button size='mini' type='text' disabled={!canJump(diagnostic)} onClick={() => onJump(diagnostic)}>
                      {t('studio.latex.ui.jumpToLine', { line: diagnostic.line })}
                    </Button>
                  ) : null}
                </div>
              ))}
              {!entries.length && !(error && tab === 'problems') ? (
                <div className={styles.drawerEmpty}>{t('studio.latex.noDiagnostics')}</div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </footer>
  );
}
