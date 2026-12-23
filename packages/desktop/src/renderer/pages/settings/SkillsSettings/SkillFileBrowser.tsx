/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2026 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import type { SkillFileNode } from '@/common/adapter/ipcBridge';
import CodeEditor from '@/renderer/pages/conversation/Preview/components/editors/CodeEditor';
import MarkdownViewer from '@/renderer/pages/conversation/Preview/components/viewers/MarkdownViewer';
import { Empty, Spin, Tree } from '@arco-design/web-react';
import { FileText } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

type SkillFileBrowserProps = {
  skill: {
    location: string;
  };
};

const findFirstFile = (nodes: SkillFileNode[]): SkillFileNode | undefined => {
  for (const node of nodes) {
    if (node.type === 'file') return node;
    const nested = findFirstFile(node.children ?? []);
    if (nested) return nested;
  }
  return undefined;
};

export const findPreferredSkillFile = (nodes: SkillFileNode[]): SkillFileNode | undefined =>
  nodes.find((node) => node.type === 'file' && node.relativePath.toLowerCase() === 'skill.md') ?? findFirstFile(nodes);

const toSkillRoot = (skillLocation: string): string =>
  skillLocation.replace(/[\\/]SKILL\.md$/i, '').replace(/[\\/]$/, '');

const toAbsoluteFilePath = (skillRoot: string, relativePath: string): string => {
  const separator = skillRoot.includes('\\') ? '\\' : '/';
  return `${skillRoot}${separator}${relativePath.replaceAll('/', separator)}`;
};

const SkillFileBrowser: React.FC<SkillFileBrowserProps> = ({ skill }) => {
  const { t } = useTranslation();
  const [nodes, setNodes] = useState<SkillFileNode[]>([]);
  const [selectedPath, setSelectedPath] = useState('');
  const [content, setContent] = useState('');
  const [loadingTree, setLoadingTree] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const isMarkdown = /\.md$/i.test(selectedPath);
  const markdownContent = /^skill\.md$/i.test(selectedPath)
    ? content.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)(?:[ \t]*\r?\n)*/, '')
    : content;
  const skillRoot = useMemo(() => toSkillRoot(skill.location), [skill.location]);
  const absoluteFilePath = useMemo(
    () => (selectedPath ? toAbsoluteFilePath(skillRoot, selectedPath) : undefined),
    [selectedPath, skillRoot]
  );

  const loadFile = useCallback(
    async (relativePath: string) => {
      setSelectedPath(relativePath);
      setLoadingContent(true);
      setLoadFailed(false);
      try {
        const nextContent = await ipcBridge.fs.readSkillFile.invoke({
          skill_location: skill.location,
          relative_path: relativePath,
        });
        setContent(nextContent);
      } catch (error) {
        console.error('[SkillFileBrowser] Failed to read skill file:', error);
        setContent('');
        setLoadFailed(true);
      } finally {
        setLoadingContent(false);
      }
    },
    [skill.location]
  );

  useEffect(() => {
    let active = true;
    setLoadingTree(true);
    setLoadFailed(false);
    setNodes([]);
    setSelectedPath('');
    setContent('');

    void ipcBridge.fs.listSkillFiles
      .invoke({ skill_location: skill.location })
      .then((nextNodes) => {
        if (!active) return;
        setNodes(nextNodes);
        const preferred = findPreferredSkillFile(nextNodes);
        if (preferred) void loadFile(preferred.relativePath);
      })
      .catch((error) => {
        console.error('[SkillFileBrowser] Failed to list skill files:', error);
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoadingTree(false);
      });

    return () => {
      active = false;
    };
  }, [loadFile, skill.location]);

  if (loadingTree) {
    return (
      <div className='h-320px flex items-center justify-center'>
        <Spin />
      </div>
    );
  }

  if (loadFailed && !selectedPath) {
    return (
      <div className='h-240px flex items-center justify-center text-13px text-t-tertiary'>
        {t('settings.skillsHub.detailFilesError', { defaultValue: "Could not load this skill's files." })}
      </div>
    );
  }

  return (
    <div className='flex h-520px min-h-0 flex-col overflow-hidden rounded-12px border border-solid border-[var(--workspace-line)] bg-base sm:flex-row'>
      <div
        data-testid='skill-file-tree-panel'
        className='max-h-132px shrink-0 overflow-auto border-b border-solid border-[var(--workspace-line)] bg-1 p-8px sm:max-h-none sm:w-164px sm:border-b-0 sm:border-e'
      >
        <Tree
          data-testid='skill-file-tree'
          className='[&_.arco-tree-node-title]:text-12px'
          treeData={nodes}
          selectedKeys={selectedPath ? [selectedPath] : []}
          actionOnClick={['select', 'expand']}
          fieldNames={{ children: 'children', title: 'name', key: 'relativePath' }}
          onSelect={(_keys, extra) => {
            const node = extra?.node?.props?.dataRef as SkillFileNode | undefined;
            if (node?.type === 'file') void loadFile(node.relativePath);
          }}
        />
      </div>

      <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
        <div className='flex h-40px shrink-0 items-center gap-8px border-b border-solid border-[var(--workspace-line)] bg-1 px-12px text-t-secondary'>
          <FileText theme='outline' size={14} className='shrink-0' aria-hidden='true' />
          <span className='min-w-0 truncate text-12px font-500' title={selectedPath}>
            {selectedPath}
          </span>
        </div>

        <div className='min-h-0 flex-1 overflow-hidden'>
          {loadingContent ? (
            <div className='size-full flex items-center justify-center'>
              <Spin />
            </div>
          ) : loadFailed ? (
            <div className='size-full flex items-center justify-center text-13px text-t-tertiary'>
              {t('settings.skillsHub.detailFilesError', { defaultValue: "Could not load this skill's files." })}
            </div>
          ) : !selectedPath ? (
            <Empty />
          ) : isMarkdown ? (
            <MarkdownViewer
              content={markdownContent}
              viewMode='preview'
              file_path={absoluteFilePath}
              workspace={skillRoot}
            />
          ) : (
            <CodeEditor value={content} onChange={() => undefined} fileName={selectedPath} readOnly />
          )}
        </div>
      </div>
    </div>
  );
};

export default SkillFileBrowser;
