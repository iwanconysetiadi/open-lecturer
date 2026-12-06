import { Alert, Button, Spin, Tag } from '@arco-design/web-react';
import { BookOpen } from '@icon-park/react';
import React, { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ipcBridge } from '@/common';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';
import { getZoteroStatus } from '@renderer/services/zotero';
import LibraryPanel from './LibraryPanel';
import styles from './ReferencesPage.module.css';

const ComparePanel = React.lazy(() => import('./ComparePanel'));
const AskPanel = React.lazy(() => import('./AskPanel'));
const DiscoverPanel = React.lazy(() => import('./DiscoverPanel'));

type PanelBoundaryProps = {
  children: React.ReactNode;
  title: string;
  failureMessage: string;
  retryLabel: string;
};
type PanelBoundaryState = { hasError: boolean };

class PanelBoundary extends React.Component<PanelBoundaryProps, PanelBoundaryState> {
  state: PanelBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PanelBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const diagnostic = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack,
    };
    console.error(`References panel failed to render (${this.props.title}):`, diagnostic);
    void ipcBridge.application.writeRendererLog
      .invoke({
        level: 'error',
        tag: 'references',
        message: `Panel render failed: ${this.props.title}`,
        data: diagnostic,
      })
      .catch((logError: unknown) => console.error('Could not persist References panel diagnostic:', logError));
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className='flex flex-col items-start gap-10px py-16px'>
          <Alert type='error' title={this.props.title} content={this.props.failureMessage} />
          <Button onClick={() => window.location.reload()}>{this.props.retryLabel}</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

/** References destination: Zotero library and research tools. */
const ReferencesPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'library' | 'compare' | 'ask' | 'discover'>('library');
  const [connected, setConnected] = useState<boolean | null>(null);
  const panelProps = { failureMessage: t('zotero.panelFailed'), retryLabel: t('common.retry') };

  useEffect(() => {
    let cancelled = false;
    void getZoteroStatus()
      .then((status) => {
        if (!cancelled) setConnected(status.connected);
      })
      .catch(() => {
        if (!cancelled) setConnected(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tabs = [
    { key: 'library', label: t('zotero.tabLibrary') },
    { key: 'ask', label: t('zotero.tabAsk') },
    { key: 'compare', label: t('zotero.tabCompare') },
    { key: 'discover', label: t('zotero.tabDiscover') },
  ] as const;

  return (
    <main className={styles.page}>
      <WorkspaceHeader
        title={t('zotero.library')}
        icon={<BookOpen />}
        context={
          <nav className={styles.headerTabs} role='tablist' aria-label={t('zotero.library')}>
            {tabs.map((tab) => (
              <Button
                key={tab.key}
                type='text'
                role='tab'
                aria-selected={activeTab === tab.key}
                className={styles.headerTab}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </Button>
            ))}
          </nav>
        }
        actions={
          connected !== null ? (
            <Tag size='small' color={connected ? 'green' : 'gray'}>
              {connected ? t('zotero.connected') : t('zotero.disconnectedTitle')}
            </Tag>
          ) : null
        }
      />
      <section className={styles.workspace} role='tabpanel'>
        {activeTab === 'library' ? (
          <PanelBoundary {...panelProps} title={t('zotero.tabLibrary')}>
            <LibraryPanel />
          </PanelBoundary>
        ) : activeTab === 'compare' ? (
          <PanelBoundary {...panelProps} title={t('zotero.tabCompare')}>
            <Suspense fallback={<Spin loading className='w-full' />}>
              <ComparePanel />
            </Suspense>
          </PanelBoundary>
        ) : activeTab === 'ask' ? (
          <PanelBoundary {...panelProps} title={t('zotero.tabAsk')}>
            <Suspense fallback={<Spin loading className='w-full' />}>
              <AskPanel />
            </Suspense>
          </PanelBoundary>
        ) : (
          <PanelBoundary {...panelProps} title={t('zotero.tabDiscover')}>
            <Suspense fallback={<Spin loading className='w-full' />}>
              <DiscoverPanel />
            </Suspense>
          </PanelBoundary>
        )}
      </section>
    </main>
  );
};

export default ReferencesPage;
