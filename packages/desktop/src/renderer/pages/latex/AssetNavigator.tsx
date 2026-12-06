import { Button, Empty, Input, Radio, Tree } from '@arco-design/web-react';
import {
  BookOpen,
  Code,
  Data,
  Down,
  FileText,
  FolderOpen,
  Pic,
  Quote,
  Right,
  Search,
  TableFile,
} from '@icon-park/react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';
import { assetKind, buildFileTree, fileIdentity, fileName, type AssetKind, type FileTreeNode } from './documentModel';
import styles from '../../components/studio/Studio.module.css';

const GROUPS: AssetKind[] = ['manuscript', 'figures', 'tables', 'references', 'data', 'templates', 'other'];
const ICONS = {
  manuscript: BookOpen,
  figures: Pic,
  tables: TableFile,
  references: Quote,
  data: Data,
  templates: Code,
  other: FileText,
};
type DisplayTreeNode = { key: string; title: React.ReactNode; children?: DisplayTreeNode[]; disabled?: boolean };

type Props = {
  files: ProjectSourceFile[];
  activeFile: ProjectSourceFile | null;
  disabled: boolean;
  onOpen: (file: ProjectSourceFile) => void;
};

/** Project asset groups and an optional folder tree share the existing source selection. */
export default function AssetNavigator({ files, activeFile, disabled, onOpen }: Props) {
  const { t } = useTranslation();
  const [view, setView] = useState('assets');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<AssetKind[]>(['manuscript']);
  const [showAll, setShowAll] = useState<AssetKind[]>([]);
  const filtered = useMemo(
    () => files.filter((file) => file.relativePath.toLowerCase().includes(query.toLowerCase())),
    [files, query]
  );
  const tree = useMemo(() => buildFileTree(filtered), [filtered]);
  const activeKey = activeFile ? fileIdentity(activeFile) : undefined;
  const row = (file: ProjectSourceFile) => {
    const Icon = ICONS[assetKind(file)];
    return (
      <Button
        key={fileIdentity(file)}
        type='text'
        long
        disabled={disabled}
        className={`${styles.fileRow} ${activeKey === fileIdentity(file) ? styles.selected : ''}`}
        title={file.relativePath}
        onClick={() => onOpen(file)}
      >
        <Icon size={15} />
        <span className='min-w-0 truncate'>{fileName(file)}</span>
      </Button>
    );
  };
  const treeData = (nodes: FileTreeNode[]): DisplayTreeNode[] =>
    nodes.map((node) => ({
      key: node.key,
      disabled: Boolean(node.file) && disabled,
      title: (
        <span className={styles.treeTitle} title={node.file?.relativePath ?? node.title}>
          {node.file ? <FileText size={14} /> : <FolderOpen size={14} />}
          <span className='truncate'>{node.title}</span>
        </span>
      ),
      children: node.children ? treeData(node.children) : undefined,
    }));
  return (
    <div className={styles.navigator}>
      <div className={styles.navigatorHeader}>
        <Radio.Group
          type='button'
          size='small'
          value={view}
          onChange={setView}
          aria-label={t('studio.latex.assets.title')}
        >
          <Radio value='assets'>{t('studio.latex.assets.title')}</Radio>
          <Radio value='files'>{t('studio.latex.ui.files')}</Radio>
        </Radio.Group>
        <Input
          size='small'
          prefix={<Search size={14} />}
          value={query}
          allowClear
          placeholder={t('studio.sources.search')}
          aria-label={t('studio.sources.search')}
          onChange={setQuery}
        />
      </div>
      <div className={styles.scrollPane}>
        {!filtered.length ? (
          <Empty description={t('studio.sources.empty')} />
        ) : view === 'files' ? (
          <Tree
            key={`${query}:${activeFile?.peId ?? ''}`}
            size='small'
            blockNode
            treeData={treeData(tree)}
            selectedKeys={activeKey ? [activeKey] : []}
            defaultExpandedKeys={[
              ...tree.map((node) => node.key),
              ...(activeFile
                ? activeFile.relativePath
                    .replaceAll('\\', '/')
                    .split('/')
                    .slice(0, -1)
                    .map((_part, index, parts) => `${activeFile.peId}/${parts.slice(0, index + 1).join('/')}`)
                : []),
            ]}
            onSelect={(keys) => {
              const file = files.find((candidate) => fileIdentity(candidate) === keys[0]);
              if (file) onOpen(file);
            }}
          />
        ) : (
          GROUPS.map((kind) => {
            const groupFiles = filtered.filter((file) => assetKind(file) === kind);
            const open = Boolean(query) || expanded.includes(kind);
            const Icon = ICONS[kind];
            const visibleFiles = query || showAll.includes(kind) ? groupFiles : groupFiles.slice(0, 8);
            return (
              <section key={kind} className={styles.assetGroup}>
                <Button
                  type='text'
                  long
                  className={styles.groupHeader}
                  aria-expanded={open}
                  onClick={() =>
                    setExpanded((previous) =>
                      previous.includes(kind) ? previous.filter((key) => key !== kind) : [...previous, kind]
                    )
                  }
                >
                  {open ? <Down size={11} /> : <Right size={11} />}
                  <Icon size={15} />
                  <span>{t(`studio.latex.assets.${kind}`)}</span>
                  <span className={styles.count}>{groupFiles.length}</span>
                </Button>
                {open ? (
                  <div className={styles.groupFiles}>
                    {visibleFiles.map(row)}
                    {!groupFiles.length ? <span className={styles.muted}>—</span> : null}
                    {!query && groupFiles.length > 8 ? (
                      <Button
                        type='text'
                        size='mini'
                        className={styles.showMore}
                        onClick={() =>
                          setShowAll((previous) =>
                            previous.includes(kind) ? previous.filter((key) => key !== kind) : [...previous, kind]
                          )
                        }
                      >
                        {showAll.includes(kind)
                          ? t('studio.latex.ui.showLess')
                          : t('studio.latex.ui.showMore', { count: groupFiles.length - 8 })}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </section>
            );
          })
        )}
      </div>
      <div className={styles.navigatorFooter}>{t('studio.sources.count', { count: files.length })}</div>
    </div>
  );
}
