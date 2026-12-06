import { Alert, Button, Empty, ResizeBox, Select, Spin, Tooltip } from '@arco-design/web-react';
import { Check, FileText, FolderOpen, LoadingOne, PlayOne, Save } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { LatexCompileResponse, LatexDiagnosticDto } from '@/common/adapter/ipcBridge';
import { projectFileRef } from '@/common/types/chatFile';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import StudioTopBar from '@renderer/components/studio/StudioTopBar';
import BuildDrawer, { type BuildTab } from '@renderer/components/studio/BuildDrawer';
import PreviewPane from '@renderer/components/studio/PreviewPane';
import SourceEditor, { type SourceEditorHandle } from '@renderer/components/studio/SourceEditor';
import studioStyles from '@renderer/components/studio/Studio.module.css';
import AssetNavigator from '@renderer/components/studio/AssetNavigator';
import ProjectSourceBrowser, { type ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';
import WorkspaceOpenButton from '@renderer/pages/conversation/components/ChatLayout/WorkspaceOpenButton';
import { useResizableSplit } from '@renderer/hooks/ui/useResizableSplit';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import {
  BEAMER_DOCUMENT_CLASS_PATTERN,
  MAX_SOURCE_BYTES,
  beamerRootPriority,
  fileIdentity,
  isSlidesFile,
  isTexFile,
  normalizedPath,
} from './presentationModel';

const PresentationStudio: React.FC = () => {
  const { t } = useTranslation();
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());
  const [sourceFile, setSourceFile] = useState<ProjectSourceFile | null>(null);
  const [source, setSource] = useState('');
  const [savedSource, setSavedSource] = useState('');
  const [sourceMtime, setSourceMtime] = useState<number | null>(null);
  const [compileEntryIdentity, setCompileEntryIdentity] = useState<string | null>(null);
  const [engine, setEngine] = useState<string | undefined>();
  const [result, setResult] = useState<LatexCompileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [saving, setSaving] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const [buildExpanded, setBuildExpanded] = useState(false);
  const [buildTab, setBuildTab] = useState<BuildTab>('problems');
  const [sourceRatio, setSourceRatio] = useState(0.5);
  const [slidesOpen, setSlidesOpen] = useState(true);
  const editorRef = useRef<SourceEditorHandle>(null);
  const { splitRatio: slidesWidth, createDragHandle } = useResizableSplit({
    defaultWidth: 248,
    minWidth: 200,
    maxWidth: 380,
    unit: 'px',
    storageKey: 'presentation-slides-width',
  });

  const { data: engineData } = useSWR('authoring/engines', () => ipcBridge.authoring.listEngines.invoke());
  const engineOptions = useMemo(
    () =>
      (engineData?.engines ?? [])
        .filter((candidate) => candidate.available)
        .map((candidate) => ({
          label: candidate.version ? `${candidate.label} — ${candidate.version}` : candidate.label,
          value: candidate.id,
        })),
    [engineData]
  );
  const hasEngine = engineOptions.length > 0;
  const isDirty = source !== savedSource;

  const { data: projectDetail, error: projectDetailError } = useSWR(
    projectId ? ['presentation-project', projectId] : null,
    () => ipcBridge.project.get.invoke({ project_id: projectId! })
  );
  const roots = projectDetail?.explorer?.entries.filter((entry) => entry.runtime_status === 'available') ?? [];
  const projectWorkspaceRoot = roots.find((root) => root.pe_id === projectDetail?.explorer.workspace_pe_id) ?? roots[0];
  const rootsKey = roots.map((root) => `${root.pe_id}:${root.display_path}`).join('|');
  const {
    data: projectFiles = [],
    error: projectFilesError,
    isLoading: filesLoading,
  } = useSWR<ProjectSourceFile[]>(
    projectId && roots.length > 0 ? ['presentation-project-files', projectId, rootsKey] : null,
    async () =>
      (
        await Promise.all(
          roots.map(async (root) => {
            const files = await ipcBridge.fs.listWorkspaceFiles.invoke({ root: root.display_path });
            return files.map((file) =>
              Object.assign(file, {
                peId: root.pe_id,
                rootName: root.display_name || root.display_path,
                rootPath: root.display_path,
              })
            );
          })
        )
      )
        .flat()
        .sort((left, right) => normalizedPath(left.relativePath).localeCompare(normalizedPath(right.relativePath)))
  );
  const slidesFiles = useMemo(() => projectFiles.filter(isSlidesFile), [projectFiles]);
  const slideTexFiles = useMemo(() => slidesFiles.filter(isTexFile), [slidesFiles]);
  const slideTexFilesKey = slideTexFiles.map(fileIdentity).join('|');
  const { data: beamerRootFiles, isLoading: rootsLoading } = useSWR<ProjectSourceFile[]>(
    projectId && slideTexFiles.length > 0 ? ['presentation-beamer-roots', projectId, slideTexFilesKey] : null,
    async () => {
      const scanBatch = async (offset: number): Promise<ProjectSourceFile[]> => {
        const batch = slideTexFiles.slice(offset, offset + 16);
        const contents = await Promise.all(
          batch.map(async (file) => {
            try {
              const metadata = await ipcBridge.fs.getContentMetadata.invoke({
                file: projectFileRef(file.peId, file.relativePath),
              });
              if (metadata.size > MAX_SOURCE_BYTES) return '';
              return await ipcBridge.fs.readContent.invoke({
                file: projectFileRef(file.peId, file.relativePath),
                encoding: 'utf8',
              });
            } catch {
              return '';
            }
          })
        );
        const rootsFound: ProjectSourceFile[] = [];
        batch.forEach((file, index) => {
          if (BEAMER_DOCUMENT_CLASS_PATTERN.test(contents[index])) rootsFound.push(file);
        });
        if (offset + batch.length < slideTexFiles.length) {
          rootsFound.push(...(await scanBatch(offset + batch.length)));
        }
        return rootsFound;
      };
      return (await scanBatch(0)).toSorted(
        (left, right) =>
          beamerRootPriority(left) - beamerRootPriority(right) || left.relativePath.localeCompare(right.relativePath)
      );
    }
  );

  const sourceIdentity = useCallback((file: ProjectSourceFile) => fileIdentity(file), []);
  const beamerRoots = beamerRootFiles ?? [];
  const compileEntryFile =
    beamerRoots.find((file) => sourceIdentity(file) === compileEntryIdentity) ?? beamerRoots[0] ?? null;
  const documentOptions = slideTexFiles.map((file) => ({
    value: sourceIdentity(file),
    label: normalizedPath(file.relativePath),
  }));
  const isLoadingProjectFiles = Boolean(projectId && (projectDetail?.explorer == null || filesLoading));

  const openDocument = useCallback(
    async (file: ProjectSourceFile) => {
      const ref = projectFileRef(file.peId, file.relativePath);
      const metadata = await ipcBridge.fs.getContentMetadata.invoke({ file: ref });
      if (metadata.size > MAX_SOURCE_BYTES) throw new Error(t('studio.sources.tooLarge'));
      const content = await ipcBridge.fs.readContent.invoke({ file: ref, encoding: 'utf8' });
      setSourceFile(file);
      setSource(content);
      setSavedSource(content);
      setSourceMtime(metadata.lastModified);
      if (BEAMER_DOCUMENT_CLASS_PATTERN.test(content)) setCompileEntryIdentity(sourceIdentity(file));
      setResult(null);
      setError(null);
      setDuration(null);
    },
    [sourceIdentity, t]
  );

  useEffect(() => {
    if (sourceFile || rootsLoading || !slideTexFiles.length) return;
    const initial = beamerRoots[0] ?? slideTexFiles[0];
    void openDocument(initial).catch((cause: unknown) =>
      setError(cause instanceof Error ? cause.message : String(cause))
    );
  }, [beamerRoots, openDocument, rootsLoading, slideTexFiles, sourceFile]);

  useEffect(() => {
    if (!engine && engineData?.preferred) setEngine(engineData.preferred);
  }, [engine, engineData?.preferred]);

  const switchProject = (nextProjectId: string | undefined) => {
    const next = nextProjectId ?? null;
    setSelectedStudioProjectId(next);
    setProjectId(next);
    setSourceFile(null);
    setSource('');
    setSavedSource('');
    setSourceMtime(null);
    setCompileEntryIdentity(null);
    setResult(null);
    setError(null);
    setDuration(null);
    setBuildExpanded(false);
  };

  const saveSource = async () => {
    if (!sourceFile) return;
    setSaving(true);
    try {
      const file = projectFileRef(sourceFile.peId, sourceFile.relativePath);
      await ipcBridge.fs.writeContent.invoke({ file, data: source, ifMatch: sourceMtime ?? undefined });
      const metadata = await ipcBridge.fs.getContentMetadata.invoke({ file });
      setSavedSource(source);
      setSourceMtime(metadata.lastModified);
    } finally {
      setSaving(false);
    }
  };

  const compile = async () => {
    if (!sourceFile || !compileEntryFile) return;
    const started = performance.now();
    setDuration(null);
    setCompiling(true);
    setError(null);
    try {
      const currentFile = projectFileRef(sourceFile.peId, sourceFile.relativePath);
      const metadata = await ipcBridge.fs.getContentMetadata.invoke({ file: currentFile });
      if (!isDirty && sourceMtime !== null && metadata.lastModified !== sourceMtime) {
        throw new Error(t('studio.latex.externalChange'));
      }
      if (isDirty) await saveSource();
      const response = await ipcBridge.authoring.compileLatex.invoke({
        source,
        workspace: compileEntryFile.rootPath,
        relative_path: compileEntryFile.relativePath,
        engine: engine || undefined,
      });
      setResult(response);
      setBuildExpanded(!response.ok);
    } catch (cause) {
      setResult(null);
      setError(cause instanceof Error ? cause.message : String(cause));
      setBuildExpanded(true);
    } finally {
      setDuration(performance.now() - started);
      setCompiling(false);
    }
  };

  const diagnostics = result?.diagnostics ?? [];
  const diagnosticMatchesSource = (diagnostic: LatexDiagnosticDto) => {
    if (!sourceFile || !diagnostic.line) return false;
    if (!diagnostic.file) return sourceIdentity(sourceFile) === sourceIdentity(compileEntryFile ?? sourceFile);
    const path = normalizedPath(diagnostic.file).toLowerCase();
    const relativePath = normalizedPath(sourceFile.relativePath).toLowerCase();
    return path === relativePath || path.endsWith(`/${relativePath}`) || relativePath.endsWith(`/${path}`);
  };
  const canJump = (diagnostic: LatexDiagnosticDto) => diagnosticMatchesSource(diagnostic);
  const onJump = (diagnostic: LatexDiagnosticDto) => {
    if (!diagnostic.line || !canJump(diagnostic)) return;
    editorRef.current?.jumpToLine(diagnostic.line);
  };
  const handleFileOpen = (file: ProjectSourceFile) => {
    if (!isTexFile(file) || fileIdentity(file) === (sourceFile ? sourceIdentity(sourceFile) : '')) return;
    void openDocument(file).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)));
  };

  return (
    <WorkspaceShell
      title={t('common.navigation.presentation')}
      className={studioStyles.studio}
      contentClassName='!overflow-hidden'
      header={
        <StudioTopBar
          title={t('common.navigation.presentation')}
          icon={<FileText size={18} />}
          activeProjectId={projectId}
          onSelectProject={switchProject}
          projectDisabled={isDirty || compiling || saving}
          actions={
            <>
              <ProjectSourceBrowser
                disabled={isDirty || compiling || saving}
                projectId={projectId}
                onProjectChange={switchProject}
                importExtensions={['tex']}
                showProjectSelector={false}
                onImport={(file) => {
                  void openDocument(file).catch((cause: unknown) =>
                    setError(cause instanceof Error ? cause.message : String(cause))
                  );
                }}
              />
              {projectWorkspaceRoot ? (
                <WorkspaceOpenButton workspacePath={projectWorkspaceRoot.display_path} isTemporary={false} />
              ) : null}
              <Tooltip content={t('studio.presentation.slides')}>
                <Button
                  type='text'
                  size='mini'
                  icon={<FolderOpen size={16} />}
                  aria-label={t('studio.presentation.slides')}
                  aria-pressed={slidesOpen}
                  onClick={() => setSlidesOpen((open) => !open)}
                />
              </Tooltip>
            </>
          }
        />
      }
    >
      <div className='flex h-full min-h-0 flex-col'>
        <div className={studioStyles.toolbar}>
          <div className={studioStyles.contextControls}>
            <label className={`${studioStyles.field} ${studioStyles.documentField}`}>
              <span>{t('studio.latex.document')}</span>
              <Select
                size='small'
                className={studioStyles.documentSelect}
                value={sourceFile ? sourceIdentity(sourceFile) : undefined}
                options={documentOptions}
                aria-label={t('studio.latex.selectDocument')}
                placeholder={t('studio.latex.selectDocument')}
                disabled={!slideTexFiles.length || isDirty || compiling || saving}
                onChange={(value) => {
                  const next = slideTexFiles.find((file) => sourceIdentity(file) === value);
                  if (next) handleFileOpen(next);
                }}
              />
            </label>
            {sourceFile ? (
              <span className={`${studioStyles.saveState} ${isDirty ? studioStyles.unsaved : ''}`} role='status'>
                {saving ? <LoadingOne size={13} /> : !isDirty ? <Check size={13} /> : null}
                {t(saving ? 'studio.latex.ui.saving' : isDirty ? 'studio.latex.unsaved' : 'studio.latex.saved')}
              </span>
            ) : null}
            {isDirty ? (
              <Button
                type='text'
                size='small'
                icon={<Save size={14} />}
                disabled={compiling || saving}
                onClick={() =>
                  void saveSource().catch((cause: unknown) =>
                    setError(cause instanceof Error ? cause.message : String(cause))
                  )
                }
              >
                {t('common.save')}
              </Button>
            ) : null}
          </div>
          <div className={studioStyles.compileControls}>
            <label className={studioStyles.field}>
              <span>{t('studio.latex.ui.root')}</span>
              <Select
                size='small'
                className={studioStyles.rootSelect}
                value={compileEntryFile ? sourceIdentity(compileEntryFile) : undefined}
                options={beamerRoots.map((file) => ({
                  value: sourceIdentity(file),
                  label: normalizedPath(file.relativePath),
                }))}
                aria-label={t('studio.latex.ui.root')}
                placeholder={t('studio.latex.selectDocument')}
                disabled={!beamerRoots.length || isDirty || compiling || saving}
                onChange={(value) => setCompileEntryIdentity(value as string)}
              />
            </label>
            <label className={`${studioStyles.field} ${studioStyles.engineField}`}>
              <span>{t('studio.latex.engine')}</span>
              <Select
                size='small'
                className={studioStyles.engineSelect}
                value={engine}
                options={engineOptions}
                aria-label={t('studio.latex.engine')}
                placeholder={t('studio.latex.engine')}
                disabled={!hasEngine}
                onChange={(value) => setEngine(value as string)}
              />
            </label>
            <Button
              size='small'
              type='primary'
              className={studioStyles.compileButton}
              icon={<PlayOne size={14} />}
              loading={compiling}
              disabled={!hasEngine || !compileEntryFile || !sourceFile || saving}
              onClick={() => void compile()}
            >
              {t(compiling ? 'studio.latex.compiling' : 'studio.latex.compile')}
            </Button>
          </div>
        </div>

        {projectId && (projectDetailError || projectFilesError) ? (
          <Alert className='mx-12px mt-8px' type='error' content={t('studio.sources.loadFailed')} />
        ) : null}
        {projectId && projectDetail && roots.length === 0 ? (
          <Alert className='mx-12px mt-8px' type='warning' content={t('studio.sources.unavailableRoots')} />
        ) : null}
        {projectId && slideTexFiles.length > 0 && !rootsLoading && beamerRoots.length === 0 ? (
          <Alert className='mx-12px mt-8px' type='info' content={t('studio.presentation.noBeamerSlides')} />
        ) : null}
        {!hasEngine ? (
          <Alert
            className='mx-12px mt-8px'
            type='warning'
            content={
              <div>
                <div className='font-600'>{t('studio.latex.noEngine')}</div>
                <div className='mt-4px text-12px'>{t('studio.latex.noEngineHint')}</div>
              </div>
            }
          />
        ) : null}

        <div className={studioStyles.main}>
          {slidesOpen ? (
            <aside className={studioStyles.assetPane} style={{ width: slidesWidth }}>
              {isLoadingProjectFiles ? (
                <div className={`${studioStyles.scrollPane} flex items-center justify-center`}>
                  <Spin />
                </div>
              ) : (
                <AssetNavigator
                  files={slidesFiles}
                  activeFile={sourceFile}
                  disabled={compiling || isDirty || saving}
                  onOpen={handleFileOpen}
                />
              )}
              {createDragHandle({ className: 'end-0' })}
            </aside>
          ) : null}

          {sourceFile ? (
            <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
              <div className={`${studioStyles.authoring} !h-auto min-h-0`}>
                <ResizeBox.Split
                  className={studioStyles.split}
                  size={sourceRatio}
                  min={0.25}
                  max={0.75}
                  onMoving={(_event, ratio) => setSourceRatio(Number(ratio))}
                  panes={[
                    <SourceEditor
                      key='source'
                      ref={editorRef}
                      source={source}
                      name={sourceFile.name}
                      path={normalizedPath(sourceFile.relativePath)}
                      onChange={(nextSource) => {
                        setSource(nextSource);
                        setResult(null);
                        setError(null);
                      }}
                      editable={!compiling && !saving}
                      diagnostics={diagnostics}
                    />,
                    <PreviewPane
                      key='preview'
                      result={result}
                      error={error}
                      compiling={compiling}
                      outputName={compileEntryFile ? compileEntryFile.name.replace(/\.tex$/i, '.pdf') : undefined}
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
                sourceLine={(diagnostic) =>
                  diagnostic.line && canJump(diagnostic) ? (source.split('\n')[diagnostic.line - 1] ?? null) : null
                }
              />
            </div>
          ) : (
            <div className='flex min-w-0 flex-1 items-center justify-center bg-1'>
              <Empty
                description={projectId ? t('studio.presentation.noBeamerSlides') : t('studio.sources.selectProject')}
              />
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
};

export default PresentationStudio;
