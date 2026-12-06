import { Tabs } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import LibraryPanel from './LibraryPanel';
import UsagePanel from './UsagePanel';

/** References destination: Zotero library plus citation health for a project. */
const ReferencesPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <main className='size-full overflow-auto bg-canvas px-24px py-24px'>
      <div className='mx-auto max-w-1200px flex flex-col gap-20px'>
        <header className='flex flex-col gap-6px'>
          <h1 className='m-0 text-24px font-600 text-t-primary'>{t('zotero.title')}</h1>
          <p className='m-0 text-14px text-t-secondary'>{t('zotero.description')}</p>
        </header>

        <Tabs defaultActiveTab='library' type='line'>
          <Tabs.TabPane key='library' title={t('zotero.tabLibrary')}>
            <LibraryPanel />
          </Tabs.TabPane>
          <Tabs.TabPane key='usage' title={t('zotero.tabUsage')}>
            <UsagePanel />
          </Tabs.TabPane>
        </Tabs>
      </div>
    </main>
  );
};

export default ReferencesPage;
