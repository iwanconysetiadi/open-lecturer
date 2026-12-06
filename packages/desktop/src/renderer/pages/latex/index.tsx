import { Alert, Button, ResizeBox, Select, Tooltip } from '@arco-design/web-react';
import { Check, FileText, FolderOpen, ListView, LoadingOne, PlayOne, Save } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { LatexCompileResponse, LatexDiagnosticDto } from '@/common/adapter/ipcBridge';
import { WorkspaceHeader, WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useResizableSplit } from '@renderer/hooks/ui/useResizableSplit';
import ProjectSourceBrowser from '@renderer/components/workspace/ProjectSourceBrowser';
import type { ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';
import WorkspaceOpenButton from '@renderer/pages/conversation/components/ChatLayout/WorkspaceOpenButton';
import { projectFileRef } from '@/common/types/chatFile';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';

import AssetNavigator from './AssetNavigator';
import BuildDrawer, { type BuildTab } from './BuildDrawer';
import DocumentInspector, { type InspectorTab } from './DocumentInspector';
import PreviewPane from './PreviewPane';
import SourceEditor, { type SourceEditorHandle } from './SourceEditor';
import { assetKind, diagnosticFile, fileIdentity, fileName, normalizedPath } from './documentModel';
import styles from './LatexStudio.module.css';

const LATEX_DOCUMENT_CLASS_PATTERN = /(^|\n)\s*\\documentclass(?:\s*\[[^\]]*\])?\s*\{/m;

const LatexStudio: React.FC = () => {
  const { t } = useTranslation();
  const { projects } = useSidebarProjects();
  const {
    data: engineData,
    isLoading: enginesLoading,
    mutate: refreshEngines,
  } = useSWR('authoring/engines', () => ipcBridge.authoring.listEngines.invoke());
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());
  const [source, setSource] = useState('');
  const [savedSource, setSavedSource] = useState('');
  const [sourceFile, setSourceFile] = useState<ProjectSourceFile | null>(null);
  const [sourceMtime, setSourceMtime] = useState<number | null>(null);
  const [compileEntryIdentity, setCompileEntryIdentity] = useState<string | null>(null);
  const [engine, setEngine] = useState<string | undefined>(undefined);
  const [result, setResult] = useState<LatexCompileResponse | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const [buildExpanded, setBuildExpanded] = useState(false);
  const [buildTab, setBuildTab] = useState<BuildTab>('problems');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('document');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [assetsOpen, setAssetsOpen] = useState(true);
  const [sourceRatio, setSourceRatio] = useState(0.5);
  const [lastCompileRoot, setLastCompileRoot] = useState<ProjectSourceFile | null>(null);
  const editorRef = useRef<SourceEditorHandle>(null);
  const { splitRatio: assetWidth, createDragHandle } = useResizableSplit({
    defaultWidth: 248,
    minWidth: 200,
    maxWidth: 360,
    unit: 'px',
    storageKey: 'latex-assets-width',
  });
  const projectName = projects.find((project) => project.projectId === projectId)?.name;
  const {
    data: projectDetail,
    error: projectDetailError,
  } = useSWR(projectId ? ['latex-project', projectId] : null, () =>
    ipcBridge.project.get.invoke({ project_id: projectId! })
  );
  const roots = projectDetail?.explorer?.entries.filter((entry) => entry.runtime_status === 'available') ?? [];
  const projectWorkspaceRoot =
    roots.find((root) => root.pe_id === projectDetail?.explorer.workspace_pe_id) ?? roots[0];
  const rootsKey = roots.map((root) => `${root.pe_id}:${root.display_path}`).join('|');
  const {
    data: projectFiles = [],
    error: projectFilesError,
  } = useSWR<ProjectSourceFile[]>(
    projectId && roots.length > 0 ? ['latex-project-tex-files', projectId, rootsKey] : null,
    async () =>
      (
        await Promise.all(
          roots.map(async (root) => {
            const files = await ipcBridge.fs.listWorkspaceFiles.invoke({ root: root.display_path });
            return files.map((file) => ({
              ...file,
              peId: root.pe_id,
              rootName: root.display_name || root.display_path,
              rootPath: root.display_path,
            }));
          })
        )
      )
        .flat()
        .sort((a, b) => a.relativePath.localeCompare(b.relativePath))
  );
  const projectTexFiles = useMemo(
    () => projectFiles.filter((file) => file.name.toLowerCase().endsWith('.tex')),
    [projectFiles]
  );
  const sourceIdentity = useCallback((file: ProjectSourceFile) => `${file.peId}:${file.relativePath}`, []);
  const projectTexFilesKey = projectTexFiles.map(sourceIdentity).join('|');
  const { data: projectEntryFile } = useSWR<ProjectSourceFile | null>(
    projectId && projectTexFiles.length > 0 ? ['latex-project-entrypoint', projectId, projectTexFilesKey] : null,
    async () => {
      const priority = (file: ProjectSourceFile) => {
        const path = file.relativePath.replaceAll('\\', '/').toLowerCase();
        const name = path.split('/').pop();
        if (path === 'main.tex') return 0;
        if (/(^|\/)manuscript\/main\.tex$/.test(path)) return 1;
        if (name === 'main.tex') return 2;
        if (name === 'thesis.tex') return 3;
        if (name === 'paper.tex') return 4;
        return path.includes('/') ? 6 : 5;
      };
      const candidates = [...projectTexFiles].sort(
        (left, right) => priority(left) - priority(right) || left.relativePath.localeCompare(right.relativePath)
      );
      for (let offset = 0; offset < candidates.length; offset += 24) {
        const batch = candidates.slice(offset, offset + 24);
        const sources = await Promise.all(
          batch.map(async (file) => {
            try {
              return await ipcBridge.fs.readContent.invoke({
                file: projectFileRef(file.peId, file.relativePath),
                encoding: 'utf8',
              });
            } catch {
              return '';
            }
          })
        );
        const entryIndex = sources.findIndex((content) => LATEX_DOCUMENT_CLASS_PATTERN.test(content));
        if (entryIndex >= 0) return batch[entryIndex];
      }
      return null;
    }
  );
  const compileEntryFile =
    projectTexFiles.find((file) => sourceIdentity(file) === compileEntryIdentity) ?? projectEntryFile;
  const documentOptions = useMemo(
    () => projectTexFiles.map((file) => ({ value: sourceIdentity(file), label: normalizedPath(file.relativePath) })),
    [projectTexFiles, sourceIdentity]
  );
  const openDocument = useCallback(
    async (file: ProjectSourceFile) => {
      const ref = projectFileRef(file.peId, file.relativePath);
      const [content, metadata] = await Promise.all([
        ipcBridge.fs.readContent.invoke({ file: ref, encoding: 'utf8' }),
        ipcBridge.fs.getContentMetadata.invoke({ file: ref }),
      ]);
      setSourceFile(file);
      setSource(content);
      setSavedSource(content);
      setSourceMtime(metadata.lastModified);
      // A standalone document (it declares \documentclass) can be compiled
      // directly. Included fragments keep the current project root so Compile
      // still produces a complete PDF.
      if (LATEX_DOCUMENT_CLASS_PATTERN.test(content)) {
        setCompileEntryIdentity(sourceIdentity(file));
      }
      setResult(null);
      setError(null);
    },
    [sourceIdentity]
  );

  useEffect(() => {
    if (sourceFile || !projectEntryFile) return;
    void openDocument(projectEntryFile).catch((readError) =>
      setError(readError instanceof Error ? readError.message : String(readError))
    );
  }, [openDocument, projectEntryFile, sourceFile]);

  useEffect(() => {
    if (!engine && engineData?.preferred) setEngine(engineData.preferred);
  }, [engine, engineData?.preferred]);

  const engineOptions = useMemo(
    () =>
      (engineData?.engines ?? [])
        .filter((candidate) => candidate.available)
        .map((candidate) => ({
          label: candidate.label,
          value: candidate.id,
        })),
    [engineData]
  );
  const hasEngine = engineOptions.length > 0;
  const isDirty = source !== savedSource;

  const saveSource = async () => {
    if (!sourceFile) return;
    const file = projectFileRef(sourceFile.peId, sourceFile.relativePath);
    setSaving(true);
    try {
      await ipcBridge.fs.writeContent.invoke({
        file,
        data: source,
        ifMatch: sourceMtime ?? undefined,
      });
      const metadata = await ipcBridge.fs.getContentMetadata.invoke({ file });
      setSavedSource(source);
      setSourceMtime(metadata.lastModified);
    } finally {
      setSaving(false);
    }
  };

  const switchProject = (value: string | undefined) => {
    const next = value ?? null;
    setSelectedStudioProjectId(next);
    setProjectId(next);
    setSource('');
    setSavedSource('');
    setSourceFile(null);
    setSourceMtime(null);
    setCompileEntryIdentity(null);
    setLastCompileRoot(null);
    setDuration(null);
    setBuildExpanded(false);
    setResult(null);
    setError(null);
  };

  const compile = async () => {
    const started = performance.now();
    setLastCompileRoot(compileEntryFile ?? sourceFile);
    setDuration(null);
    setCompiling(true);
    setError(null);
    try {
      const file = projectFileRef(sourceFile!.peId, sourceFile!.relativePath);
      const currentMetadata = await ipcBridge.fs.getContentMetadata.invoke({ file });
      if (!isDirty && sourceMtime !== null && currentMetadata.lastModified !== sourceMtime) {
        throw new Error(t('studio.latex.externalChange'));
      }
      if (isDirty) await saveSource();
      const compileFile = compileEntryFile ?? sourceFile!;
      const response = await ipcBridge.authoring.compileLatex.invoke({
        source,
        workspace: compileFile.rootPath,
        relative_path: compileFile.relativePath,
        engine: engine || undefined,
      });
      setSavedSource(source);
      setResult(response);
      setBuildExpanded(!response.ok);
      if (!response.ok) setBuildTab('problems');
    } catch (compileError) {
      setResult(null);
      setError(compileError instanceof Error ? compileError.message : String(compileError));
      setBuildExpanded(true);
      setBuildTab('problems');
    } finally {
      setDuration(performance.now() - started);
      setCompiling(false);
    }
  };

  const openInspector = (tab: InspectorTab) => {
    setInspectorTab(tab);
    setInspectorOpen(true);
  };
  const targetFor = (diagnostic: LatexDiagnosticDto) => diagnosticFile(diagnostic, projectTexFiles, lastCompileRoot);
  const canJump = (diagnostic: LatexDiagnosticDto): boolean => {
    const file = targetFor(diagnostic);
    return Boolean(
      diagnostic.line && file && (!isDirty || (sourceFile && fileIdentity(file) === fileIdentity(sourceFile)))
    );
  };
  const jumpToDiagnostic = async (diagnostic: LatexDiagnosticDto) => {
    const file = targetFor(diagnostic);
    if (!file || !canJump(diagnostic)) return;
    if (!sourceFile || fileIdentity(file) !== fileIdentity(sourceFile)) {
      const previousResult = result;
      await openDocument(file);
      setResult(previousResult);
    }
    requestAnimationFrame(() => editorRef.current?.jumpToLine(diagnostic.line!));
  };
  const activeDiagnostics = (result?.diagnostics ?? []).filter((diagnostic) => {
    const file = targetFor(diagnostic);
    return Boolean(file && sourceFile && fileIdentity(file) === fileIdentity(sourceFile));
  });
  const reportReadError = (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause));
  const openAsset = (file: ProjectSourceFile) => {
    if (file.name.toLowerCase().endsWith('.tex')) void openDocument(file).catch(reportReadError);
    else openInspector(assetKind(file) === 'references' ? 'citations' : 'assets');
  };
  const onJump = (diagnostic: LatexDiagnosticDto) => {
    void jumpToDiagnostic(diagnostic).catch(reportReadError);
  };
  return (
    <WorkspaceShell
      title={t('studio.latex.ui.title')}
      className={styles.studio}
      contentClassName='!overflow-hidden'
      header={
        <WorkspaceHeader
          title={t('studio.latex.ui.title')}
          icon={<FileText size={18} />}
          context={
            <nav className={styles.breadcrumb} aria-label={t('common.navigation.projects')}>
              <span>{t('common.navigation.projects')}</span>
              <span>/</span>
              <span>{projectName ?? t('workspace.entry.noProject')}</span>
              <span>/</span>
              <span title={sourceFile ? normalizedPath(sourceFile.relativePath) : undefined}>
                {sourceFile ? normalizedPath(sourceFile.relativePath) : t('common.navigation.latex')}
              </span>
            </nav>
          }
          actions={
            <>
              <ProjectSourceBrowser
                disabled={compiling || isDirty || saving}
                projectId={projectId}
                onProjectChange={switchProject}
                importExtensions={['tex']}
                showProjectSelector={false}
                onImport={async (file, content) => {
                  const metadata = await ipcBridge.fs.getContentMetadata.invoke({
                    file: projectFileRef(file.peId, file.relativePath),
                  });
                  setSourceFile(file);
                  setSource(content);
                  setSavedSource(content);
                  setSourceMtime(metadata.lastModified);
                  if (LATEX_DOCUMENT_CLASS_PATTERN.test(content)) {
                    setCompileEntryIdentity(sourceIdentity(file));
                  }
                  setResult(null);
                  setError(null);
                }}
              />
              {projectWorkspaceRoot ? (
                <WorkspaceOpenButton workspacePath={projectWorkspaceRoot.display_path} isTemporary={false} />
              ) : null}
              <Tooltip content={t('studio.latex.assets.title')}>
                <Button
                  type='text'
                  size='mini'
                  icon={<FolderOpen size={16} />}
                  aria-label={t('studio.latex.assets.title')}
                  aria-pressed={assetsOpen}
                  onClick={() => setAssetsOpen((open) => !open)}
                />
              </Tooltip>
              <Tooltip content={t('studio.latex.ui.inspector')}>
                <Button
                  type='text'
                  size='mini'
                  icon={<ListView size={16} />}
                  aria-label={t('studio.latex.ui.inspector')}
                  aria-pressed={inspectorOpen}
                  onClick={() => setInspectorOpen((open) => !open)}
                />
              </Tooltip>
            </>
          }
        />
      }
    >
      <div className='flex h-full min-h-0 flex-col'>
        {projectId && (projectDetailError || projectFilesError) ? (
          <Alert className='mx-12px mt-8px' type='error' content={t('studio.sources.loadFailed')} />
        ) : null}
        {projectId && projectDetail && roots.length === 0 ? (
          <Alert className='mx-12px mt-8px' type='warning' content={t('studio.sources.unavailableRoots')} />
        ) : null}
        <div className={styles.toolbar}>
          <div className={styles.contextControls}>
            <label className={`${styles.field} ${styles.projectField}`}>
              <span>{t('workspace.entry.projectLabel')}</span>
              <Select
                size='small'
                className={styles.projectSelect}
                value={projectId ?? undefined}
                aria-label={t('workspace.entry.projectLabel')}
                options={projects.map((project) => ({ value: project.projectId, label: project.name }))}
                placeholder={t('workspace.entry.noProject')}
                disabled={compiling || isDirty || saving}
                onChange={switchProject}
              />
            </label>
            <label className={`${styles.field} ${styles.documentField}`}>
              <span>{t('studio.latex.document')}</span>
              <Select
                size='small'
                className={styles.documentSelect}
                value={sourceFile ? sourceIdentity(sourceFile) : undefined}
                options={documentOptions}
                aria-label={t('studio.latex.selectDocument')}
                placeholder={t('studio.latex.selectDocument')}
                disabled={!projectTexFiles.length || compiling || isDirty || saving}
                onChange={(value) => {
                  const next = projectTexFiles.find((file) => sourceIdentity(file) === value);
                  if (next) void openDocument(next).catch(reportReadError);
                }}
              />
            </label>
            {sourceFile ? (
              <span className={styles.saveState + (isDirty ? ' ' + styles.unsaved : '')} role='status'>
                {saving ? <LoadingOne size={13} className={styles.spinning} /> : !isDirty ? <Check size={13} /> : null}
                {t(saving ? 'studio.latex.ui.saving' : isDirty ? 'studio.latex.unsaved' : 'studio.latex.saved')}
              </span>
            ) : null}
            {sourceFile && compileEntryFile && fileIdentity(sourceFile) !== fileIdentity(compileEntryFile) ? (
              <span className={styles.subtleLabel}>
                {t('studio.latex.editingIncludedFile', { file: fileName(sourceFile) })}
              </span>
            ) : null}
            {isDirty ? (
              <Button
                type='text'
                size='small'
                disabled={compiling || saving}
                icon={<Save size={14} />}
                onClick={() => void saveSource().catch(reportReadError)}
              >
                {t('common.save')}
              </Button>
            ) : null}
          </div>
          <div className={styles.compileControls}>
            <label className={styles.field}>
              <span>{t('studio.latex.ui.root')}</span>
              <Select
                size='small'
                className={styles.rootSelect}
                value={compileEntryFile ? sourceIdentity(compileEntryFile) : undefined}
                options={documentOptions}
                placeholder={t('studio.latex.ui.root')}
                aria-label={t('studio.latex.compileRoot')}
                disabled={!projectTexFiles.length || compiling || isDirty || saving}
                onChange={(value) => setCompileEntryIdentity(value as string)}
              />
            </label>
            <label className={`${styles.field} ${styles.engineField}`}>
              <span>{t('studio.latex.engine')}</span>
              <Select
                size='small'
                className={styles.engineSelect}
                value={engine}
                onChange={setEngine}
                aria-label={t('studio.latex.engine')}
                placeholder={t('studio.latex.engine')}
                disabled={!hasEngine || compiling}
                renderFormat={(option) =>
                  engineOptions.find((candidate) => candidate.value === option?.value)?.label ?? ''
                }
              >
                {engineOptions.map((option) => (
                  <Select.Option key={option.value} value={option.value}>
                    <div>{option.label}</div>
                    <div className='max-w-280px truncate text-10px text-t-secondary'>
                      {engineData?.engines.find((candidate) => candidate.id === option.value)?.version}
                    </div>
                  </Select.Option>
                ))}
              </Select>
            </label>
            <Button
              size='small'
              type='primary'
              className={styles.compileButton}
              loading={compiling}
              disabled={!hasEngine || !sourceFile || !compileEntryFile || saving}
              icon={<PlayOne size={15} fill='currentColor' />}
              onClick={() => void compile()}
            >
              {t(compiling ? 'studio.latex.compiling' : 'studio.latex.compile')}
            </Button>
          </div>
        </div>
        {!projectId ? (
          <Alert type='info' content={t('studio.latex.selectProject')} />
        ) : projectTexFiles.length === 0 ? (
          <Alert type='info' content={t('studio.latex.noProjectDocuments')} />
        ) : null}
        {!enginesLoading && !hasEngine ? (
          <Alert
            type='warning'
            content={
              <div className='flex flex-wrap items-center gap-8px'>
                <span>
                  {t('studio.latex.noEngine')} {t('studio.latex.noEngineHint')}
                </span>
                <Button size='mini' onClick={() => void refreshEngines()}>
                  {t('common.refresh')}
                </Button>
              </div>
            }
          />
        ) : null}
        <div className={styles.main}>
          {assetsOpen ? (
            <aside className={styles.assetPane} style={{ width: assetWidth }}>
              <AssetNavigator
                files={projectFiles}
                activeFile={sourceFile}
                disabled={compiling || isDirty || saving}
                onOpen={openAsset}
              />
              {createDragHandle({ className: 'end-0' })}
            </aside>
          ) : null}
          <div className={styles.authoring}>
            <ResizeBox.Split
              className={styles.split}
              size={sourceRatio}
              min={0.25}
              max={0.75}
              onMoving={(_event, ratio) => setSourceRatio(Number(ratio))}
              panes={[
                <SourceEditor
                  key='source'
                  ref={editorRef}
                  source={source}
                  name={sourceFile ? fileName(sourceFile) : undefined}
                  path={sourceFile?.relativePath}
                  onChange={setSource}
                  editable={Boolean(sourceFile) && !saving && !compiling}
                  diagnostics={activeDiagnostics}
                  onCitations={() => openInspector('citations')}
                  onAssets={() => openInspector('assets')}
                />,
                <PreviewPane
                  key='preview'
                  result={result}
                  error={error}
                  compiling={compiling}
                  outputName={compileEntryFile ? fileName(compileEntryFile).replace(/\.tex$/i, '.pdf') : undefined}
                  canJump={canJump}
                  onJump={onJump}
                  onProblems={() => {
                    setBuildTab('problems');
                    setBuildExpanded(true);
                  }}
                />,
              ]}
            />
          </div>
          {inspectorOpen ? (
            <DocumentInspector
              source={source}
              files={projectFiles}
              activeTab={inspectorTab}
              onTab={setInspectorTab}
              compileRoot={compileEntryFile ?? null}
              canEdit={Boolean(sourceFile) && !saving && !compiling}
              onClose={() => setInspectorOpen(false)}
              onJump={(line) => editorRef.current?.jumpToLine(line)}
              onInsert={(text) => editorRef.current?.insert(text)}
            />
          ) : null}
        </div>
        <BuildDrawer
          result={result}
          error={error}
          compiling={compiling}
          duration={duration}
          expanded={buildExpanded}
          tab={buildTab}
          onTab={(tab) => {
            setBuildTab(tab);
            setBuildExpanded(true);
          }}
          onToggle={() => setBuildExpanded((open) => !open)}
          canJump={canJump}
          onJump={onJump}
          sourceLine={(diagnostic) => {
            const file = targetFor(diagnostic);
            return file && sourceFile && fileIdentity(file) === fileIdentity(sourceFile) && diagnostic.line
              ? (source.split('\n')[diagnostic.line - 1] ?? null)
              : null;
          }}
        />
      </div>
    </WorkspaceShell>
  );
};

export default LatexStudio;
