/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Tooltip } from '@arco-design/web-react';
import { Download, Export, Inspection, Refresh, Save, Split } from '@icon-park/react';
import chrome from '@renderer/components/workspace/WorkspaceShell.module.css';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { shouldShowDownload } from './previewToolbarUtils';

/**
 * PreviewToolbar 组件属性
 * PreviewToolbar component props
 */
type PreviewToolbarProps = {
  /**
   * 内容类型
   * Content type
   */
  content_type: string;

  /**
   * 是否为 Markdown 文件
   * Whether it's a Markdown file
   */
  isMarkdown: boolean;

  /**
   * 是否为 HTML 文件
   * Whether it's an HTML file
   */
  isHTML: boolean;

  /**
   * 当前视图模式
   * Current view mode
   */
  viewMode: 'source' | 'preview';

  /**
   * 是否启用分屏模式
   * Whether split-screen mode is enabled
   */
  isSplitScreenEnabled: boolean;

  /**
   * 文件名
   * Filename
   */
  file_name?: string;

  /**
   * 是否显示"在系统中打开"按钮
   * Whether to show "Open in System" button
   */
  showOpenInSystemButton: boolean;

  /**
   * 这个 tab 没有内容可操作（超过大小上限，或格式无法渲染）。
   * 视图切换、分屏、审查元素都是对内容的操作，隐藏；
   * 但「在系统中打开」与「下载」照常显示 —— 那是用户唯一的出路。
   *
   * The tab has no content to act on — either it exceeded the size ceiling or its
   * format cannot be rendered. View-mode switching, split screen and inspect all
   * operate on content, so they are hidden; "open in system" and "download" stay,
   * because they are the only way the user reaches the file.
   */
  hasNoRenderableContent?: boolean;

  /**
   * 文件是否在磁盘上（有 file_path）。
   * 刻意与 showOpenInSystemButton 分开传：后者现在也接受纯 fileRef（逃生出口），
   * 不再等价于「文件在磁盘上」，继续复用它会让 Explorer 打开的 code/md tab
   * 悄悄丢掉下载按钮。
   *
   * Whether the file exists on disk (has a file_path). Passed separately from
   * showOpenInSystemButton on purpose: that flag now also accepts a bare fileRef
   * (the escape hatch), so it no longer means "on disk". Reusing it here would
   * silently drop the download button from explorer-opened code/markdown tabs.
   */
  hasFilePath: boolean;

  /**
   * 刷新按钮状态 token；`'hidden'` 或未提供时不渲染。
   * Refresh control state token; not rendered when `'hidden'` or absent.
   */
  refreshState?: string;

  /** 刷新按钮是否可点 / Whether the refresh control accepts a click */
  refreshActionable?: boolean;

  /** 点击刷新 / Reload the current tab */
  onRefresh?: () => void;

  /**
   * 是否显示保存按钮（仅可编辑类型且有可渲染内容时）。
   * Whether to show the save button (only editable types with renderable content).
   */
  showSave?: boolean;

  /** 保存按钮是否可点（有未保存修改时）/ Whether the save control accepts a click (has unsaved edits) */
  saveActionable?: boolean;

  /** 点击保存 / Save the current tab */
  onSave?: () => void;

  /**
   * 设置视图模式
   * Set view mode
   */
  onViewModeChange: (mode: 'source' | 'preview') => void;

  /**
   * 设置分屏模式
   * Set split-screen mode
   */
  onSplitScreenToggle: () => void;

  /**
   * 在系统中打开文件
   * Open file in system
   */
  onOpenInSystem: () => void;

  /**
   * 下载文件
   * Download file
   */
  onDownload: () => void;

  /**
   * 关闭预览面板
   * Close preview panel
   */
  onClose: () => void;

  /**
   * HTML 审核元素模式（仅HTML类型使用）
   * HTML inspect mode (only for HTML type)
   */
  inspectMode?: boolean;

  /**
   * 切换HTML审核元素模式（仅HTML类型使用）
   * Toggle HTML inspect mode (only for HTML type)
   */
  onInspectModeToggle?: () => void;

  /**
   * 左侧额外渲染内容
   * Extra content rendered on the left section
   */
  leftExtra?: React.ReactNode;

  /**
   * 右侧额外渲染内容
   * Extra content rendered on the right section
   */
  rightExtra?: React.ReactNode;
};

/**
 * 预览面板工具栏组件
 * Preview panel toolbar component
 *
 * 包含文件名、视图模式切换、下载按钮、关闭按钮等
 * Contains filename, view mode toggle, download button, close button, etc.
 */
// eslint-disable-next-line max-len
const PreviewToolbar: React.FC<PreviewToolbarProps> = ({
  content_type,
  isMarkdown,
  isHTML,
  viewMode,
  isSplitScreenEnabled,
  showOpenInSystemButton,
  hasNoRenderableContent = false,
  hasFilePath,
  refreshState,
  refreshActionable = false,
  onRefresh,
  showSave = false,
  saveActionable = false,
  onSave,
  onViewModeChange,
  onSplitScreenToggle,
  onOpenInSystem,
  onDownload,
  inspectMode,
  onInspectModeToggle,
  leftExtra,
  rightExtra,
}) => {
  const { t } = useTranslation();
  const isDiff = content_type === 'diff';
  const preferActionButtonsInFront = Boolean(leftExtra);
  // 下载的隐藏规则看的是「文件是否在磁盘上」，用 hasFilePath 而不是
  // showOpenInSystemButton（后者已包含纯 fileRef 的情况）。
  // The download rule keys off "is the file on disk", so use hasFilePath rather
  // than showOpenInSystemButton (which now also covers bare-fileRef tabs).
  const showDownload = shouldShowDownload(content_type, hasFilePath);

  const openButton = showOpenInSystemButton ? (
    <Tooltip content={t('preview.openInSystemApp')}>
      <Button
        type='text'
        icon={<Export size={16} />}
        onClick={onOpenInSystem}
        aria-label={t('preview.openInSystemApp')}
      />
    </Tooltip>
  ) : null;
  const downloadButton = showDownload ? (
    <Tooltip content={t('preview.downloadFile')}>
      <Button
        type='text'
        icon={<Download size={16} />}
        onClick={() => void onDownload()}
        aria-label={t('preview.downloadFile')}
      />
    </Tooltip>
  ) : null;
  const refreshLabel =
    refreshState === 'updated'
      ? t('preview.refresh.hasUpdate')
      : refreshState === 'idle-no-signal'
        ? t('preview.refresh.noSignalSource')
        : refreshState === 'disabled'
          ? t('preview.refresh.unavailable')
          : t('preview.refresh.tooltip');

  return (
    <div className={chrome.panelToolbar}>
      <div className={chrome.panelTabs}>
        {(isMarkdown || isHTML || isDiff) && !hasNoRenderableContent && (
          <>
            <Button
              type='text'
              aria-pressed={viewMode === 'source'}
              onClick={() => {
                try {
                  onViewModeChange('source');
                } catch {
                  /* Keep the current view if unavailable. */
                }
              }}
            >
              {isHTML ? t('preview.code') : t('preview.source')}
            </Button>
            <Button
              type='text'
              aria-pressed={viewMode === 'preview'}
              onClick={() => {
                try {
                  onViewModeChange('preview');
                } catch {
                  /* Keep the current view if unavailable. */
                }
              }}
            >
              {t('preview.preview')}
            </Button>
            {!isDiff && (
              <Tooltip content={isSplitScreenEnabled ? t('preview.closeSplitScreen') : t('preview.openSplitScreen')}>
                <Button
                  type='text'
                  icon={<Split size={16} />}
                  aria-pressed={isSplitScreenEnabled}
                  aria-label={isSplitScreenEnabled ? t('preview.closeSplitScreen') : t('preview.openSplitScreen')}
                  onClick={() => {
                    try {
                      onSplitScreenToggle();
                    } catch {
                      /* Keep the current layout if unavailable. */
                    }
                  }}
                />
              </Tooltip>
            )}
          </>
        )}
        {preferActionButtonsInFront && openButton}
        {preferActionButtonsInFront && downloadButton}
        {leftExtra ? <div className={chrome.panelMetadata}>{leftExtra}</div> : null}
      </div>
      <div className={chrome.panelActions}>
        {refreshState !== undefined && refreshState !== 'hidden' && (
          <Tooltip content={refreshLabel}>
            <Button
              type='text'
              icon={<Refresh size={16} />}
              data-testid='preview-refresh'
              data-refresh-state={refreshState}
              className={refreshState === 'updated' ? chrome.attention : undefined}
              disabled={!refreshActionable}
              onClick={onRefresh}
              aria-label={refreshLabel}
            />
          </Tooltip>
        )}
        {rightExtra}
        {!preferActionButtonsInFront && openButton}
        {!preferActionButtonsInFront && downloadButton}
        {isHTML && !hasNoRenderableContent && onInspectModeToggle && (
          <Tooltip
            content={inspectMode ? t('preview.html.inspectElementDisable') : t('preview.html.inspectElementEnable')}
          >
            <Button
              type='text'
              icon={<Inspection size={16} />}
              aria-pressed={inspectMode}
              aria-label={
                inspectMode ? t('preview.html.inspectElementDisable') : t('preview.html.inspectElementEnable')
              }
              onClick={onInspectModeToggle}
            />
          </Tooltip>
        )}
        {showSave && (
          <Tooltip content={saveActionable ? t('preview.save.tooltip') : t('preview.save.clean')}>
            <Button
              type='text'
              icon={<Save size={16} />}
              data-testid='preview-save'
              disabled={!saveActionable}
              className={saveActionable ? chrome.attention : undefined}
              onClick={onSave}
              aria-label={t('common.save')}
            />
          </Tooltip>
        )}
      </div>
    </div>
  );
};

export default PreviewToolbar;
