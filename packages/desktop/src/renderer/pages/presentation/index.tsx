import { Alert, Button, Empty, Input, Radio, Select } from '@arco-design/web-react';
import { Delete, Download, Down, Left, PlayOne, Plus, Right, Slide, Up } from '@icon-park/react';
import classNames from 'classnames';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { usePdfBlobUrl } from '@renderer/hooks/ui/usePdfBlobUrl';
import ProjectSourceBrowser, { type ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';
import { projectFileRef } from '@/common/types/chatFile';
import PptViewer from '@renderer/pages/conversation/Preview/components/viewers/PptViewer';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import {
  buildBeamerSource,
  createEmptyDeck,
  createSlide,
  presentationFileName,
  type PresentationDeck,
  type PresentationSlide,
  type SlideLayout,
} from './deck';
import { buildPptxBlob, downloadPresentationFile } from './pptx';
import BeamerSourcePane from './BeamerSourcePane';
import { importDeck } from './importDeck';

const STORAGE_KEY = 'presentation-deck-v2';

function deckStorageKey(projectId: string | null): string {
  return `${STORAGE_KEY}:${projectId ?? 'global'}`;
}

function loadDeck(projectId: string | null): PresentationDeck {
  try {
    const raw = localStorage.getItem(deckStorageKey(projectId));
    if (raw) return JSON.parse(raw) as PresentationDeck;
    // Migrate the pre-project deck into the global slot.
    if (projectId === null) {
      const legacy = localStorage.getItem('presentation-deck-v1');
      if (legacy) return JSON.parse(legacy) as PresentationDeck;
    }
  } catch {
    // Corrupt storage falls back to a fresh deck.
  }
  return createEmptyDeck();
}

const BEAMER_STORAGE_KEY = 'presentation-beamer-v1';

function beamerStorageKey(projectId: string | null): string {
  return `${BEAMER_STORAGE_KEY}:${projectId ?? 'global'}`;
}

function loadBeamerSource(projectId: string | null): string | null {
  try {
    return localStorage.getItem(beamerStorageKey(projectId));
  } catch {
    return null;
  }
}

const SlidePreview: React.FC<{
  slide?: PresentationSlide;
  deckTitle: string;
  audience: string;
  emptyLabel: string;
}> = ({ slide, deckTitle, audience, emptyLabel }) => {
  if (!slide) {
    return (
      <div className='flex items-center justify-center rounded-8px border border-[var(--bg-3)] p-16px'>
        <Empty description={emptyLabel} />
      </div>
    );
  }

  const bullets = slide.content.map((line) => line.trim()).filter(Boolean);

  return (
    <div
      className='w-full overflow-hidden rounded-8px border border-[var(--bg-3)] bg-base p-16px'
      style={{ aspectRatio: '16 / 9' }}
    >
      <div className='text-18px font-600 text-t-primary'>{slide.title || deckTitle || ' '}</div>
      {slide.layout === 'title' && audience ? (
        <div className='mt-8px text-13px text-t-secondary'>{audience}</div>
      ) : null}
      {slide.layout === 'content' && bullets.length > 0 ? (
        <ul className='m-0 mt-10px list-disc pl-20px text-13px text-t-primary'>
          {bullets.map((bullet, index) => (
            <li key={`${bullet}-${index}`}>{bullet}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};

const PresentationStudio: React.FC = () => {
  const { t } = useTranslation();
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());
  const [deck, setDeck] = useState<PresentationDeck>(() => loadDeck(projectId));
  const [mode, setMode] = useState<'slides' | 'beamer' | 'json' | 'project'>('slides');
  const [projectPresentation, setProjectPresentation] = useState<ProjectSourceFile | null>(null);
  const [beamerSource, setBeamerSource] = useState<string | null>(() => loadBeamerSource(projectId));
  const [selectedId, setSelectedId] = useState<string>(() => deck.slides[0]?.id ?? '');
  const [presenting, setPresenting] = useState(false);
  const [presentIndex, setPresentIndex] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const { data: engineData } = useSWR('authoring/engines', () => ipcBridge.authoring.listEngines.invoke());
  const hasEngine = (engineData?.engines ?? []).some((engine) => engine.available);
  const pdfUrl = usePdfBlobUrl(pdfBase64);

  useEffect(() => {
    try {
      localStorage.setItem(deckStorageKey(projectId), JSON.stringify(deck));
    } catch {
      // Storage may be unavailable; the deck still works in memory.
    }
  }, [deck, projectId]);

  useEffect(() => {
    try {
      const key = beamerStorageKey(projectId);
      if (beamerSource === null) localStorage.removeItem(key);
      else localStorage.setItem(key, beamerSource);
    } catch {
      // Storage may be unavailable; the source still works in memory.
    }
  }, [beamerSource, projectId]);

  useEffect(() => {
    if (!deck.slides.some((slide) => slide.id === selectedId)) {
      setSelectedId(deck.slides[0]?.id ?? '');
    }
  }, [deck.slides, selectedId]);

  useEffect(() => {
    if (!presenting) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPresenting(false);
      if (event.key === 'ArrowRight' || event.key === ' ') {
        setPresentIndex((index) => Math.min(index + 1, Math.max(deck.slides.length - 1, 0)));
      }
      if (event.key === 'ArrowLeft') {
        setPresentIndex((index) => Math.max(index - 1, 0));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [presenting, deck.slides.length]);

  const selected = deck.slides.find((slide) => slide.id === selectedId) ?? deck.slides[0];

  const changeProject = (value: string | undefined) => {
    const next = value ?? null;
    try {
      localStorage.setItem(deckStorageKey(projectId), JSON.stringify(deck));
      if (beamerSource) localStorage.setItem(beamerStorageKey(projectId), beamerSource);
    } catch {
      // Ignore storage failures; switching still works in memory.
    }
    setSelectedStudioProjectId(next);
    setProjectId(next);
    const nextDeck = loadDeck(next);
    setDeck(nextDeck);
    setSelectedId(nextDeck.slides[0]?.id ?? '');
    setBeamerSource(loadBeamerSource(next));
    setPdfBase64(null);
    setExportError(null);
    setProjectPresentation(null);
    setMode('slides');
  };

  const updateDeck = (patch: Partial<PresentationDeck>) => {
    setDeck((current) => ({ ...current, ...patch }));
  };

  const updateSlide = (id: string, patch: Partial<PresentationSlide>) => {
    setDeck((current) => ({
      ...current,
      slides: current.slides.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)),
    }));
  };

  const addSlide = () => {
    const slide = createSlide('content');
    setDeck((current) => ({ ...current, slides: [...current.slides, slide] }));
    setSelectedId(slide.id);
  };

  const removeSlide = (id: string) => {
    setDeck((current) => ({ ...current, slides: current.slides.filter((slide) => slide.id !== id) }));
  };

  const moveSlide = (index: number, direction: -1 | 1) => {
    setDeck((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.slides.length) return current;
      const slides = [...current.slides];
      [slides[index], slides[target]] = [slides[target], slides[index]];
      return { ...current, slides };
    });
  };

  const exportPdf = async () => {
    setExporting(true);
    setExportError(null);
    setPdfBase64(null);
    try {
      const result = await ipcBridge.authoring.compileLatex.invoke({
        source: mode === 'beamer' ? (beamerSource ?? buildBeamerSource(deck)) : buildBeamerSource(deck),
        engine: engineData?.preferred ?? undefined,
      });
      if (!result.ok || !result.pdf_base64) {
        const message = result.diagnostics.find((diagnostic) => diagnostic.severity === 'error')?.message;
        throw new Error(message || t('studio.presentation.exportFailed'));
      }
      setPdfBase64(result.pdf_base64);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : String(error));
    } finally {
      setExporting(false);
    }
  };

  const exportPptx = async () => {
    setExportingPptx(true);
    setExportError(null);
    try {
      const blob = await buildPptxBlob(deck);
      downloadPresentationFile(blob, presentationFileName(deck));
    } catch (error) {
      setExportError(error instanceof Error ? error.message : String(error));
    } finally {
      setExportingPptx(false);
    }
  };

  const startPresenting = () => {
    const index = Math.max(
      deck.slides.findIndex((slide) => slide.id === selectedId),
      0
    );
    setPresentIndex(index);
    setPresenting(true);
  };

  const currentPresentSlide = deck.slides[presentIndex];

  return (
    <>
      <WorkspaceShell
        title={t('common.navigation.presentation')}
        icon={<Slide size={18} />}
        actions={
          <div className='flex flex-wrap items-center gap-8px'>
            <ProjectSourceBrowser
              disabled={exporting || exportingPptx}
              projectId={projectId}
              onProjectChange={changeProject}
              importExtensions={['tex', 'md', 'txt', 'json', 'pptx']}
              onImport={(file, content) => {
                if (/\.pptx$/i.test(file.name)) {
                  setProjectPresentation(file);
                  setMode('project');
                } else if (/\.tex$/i.test(file.name)) {
                  setBeamerSource(content);
                  setMode('beamer');
                } else {
                  const imported = importDeck(content, file.name, t('studio.sources.invalidDeck'));
                  setDeck(imported);
                  setSelectedId(imported.slides[0]?.id ?? '');
                  setBeamerSource(null);
                  setMode('slides');
                }
                setPdfBase64(null);
                setExportError(null);
              }}
            />
            <Button
              icon={<PlayOne theme='outline' size='14' />}
              disabled={mode === 'project' || mode === 'beamer' || deck.slides.length === 0}
              onClick={startPresenting}
            >
              {t('studio.presentation.present')}
            </Button>
            <Button
              icon={<Download theme='outline' size='14' />}
              loading={exportingPptx}
              disabled={mode === 'project' || mode === 'beamer' || deck.slides.length === 0}
              onClick={() => void exportPptx()}
            >
              {exportingPptx ? t('studio.presentation.exporting') : t('studio.presentation.exportPptx')}
            </Button>
            <Button
              type='primary'
              loading={exporting}
              disabled={
                !hasEngine ||
                mode === 'project' ||
                (mode === 'beamer' ? !beamerSource?.trim() : deck.slides.length === 0)
              }
              onClick={() => void exportPdf()}
            >
              {exporting ? t('studio.presentation.exporting') : t('studio.presentation.exportPdf')}
            </Button>
          </div>
        }
      >
        <div className='flex h-full min-h-0 flex-col'>
          <p className='mx-16px mt-12px text-13px text-t-secondary'>{t('studio.presentation.description')}</p>

          {!hasEngine && mode !== 'project' ? (
            <div className='mx-16px mt-8px'>
              <Alert
                type='warning'
                content={
                  <div>
                    <div className='font-600'>{t('studio.latex.noEngine')}</div>
                    <div className='mt-4px text-12px'>{t('studio.latex.noEngineHint')}</div>
                  </div>
                }
              />
            </div>
          ) : null}

          <div className='mx-16px mt-12px flex items-center gap-8px'>
            <Radio.Group type='button' size='small' value={mode} onChange={(value) => setMode(value as typeof mode)}>
              <Radio value='slides'>{t('studio.presentation.tabSlides')}</Radio>
              <Radio value='beamer'>{t('studio.presentation.tabBeamer')}</Radio>
              <Radio value='json'>{t('studio.sources.deckSource')}</Radio>
              {projectPresentation ? <Radio value='project'>{projectPresentation.name}</Radio> : null}
            </Radio.Group>
          </div>

          {mode === 'slides' ? (
            <div className='mt-12px flex min-h-0 flex-1'>
              <section className='flex w-240px shrink-0 flex-col border-r border-[var(--bg-3)]'>
                <div className='flex items-center justify-between px-12px py-8px'>
                  <span className='text-12px font-600 text-t-secondary'>{t('studio.presentation.slides')}</span>
                  <Button size='mini' icon={<Plus theme='outline' size='12' />} onClick={addSlide}>
                    {t('studio.presentation.addSlide')}
                  </Button>
                </div>
                <div className='flex-1 overflow-auto px-8px pb-8px'>
                  {deck.slides.map((slide, index) => (
                    <div
                      key={slide.id}
                      role='button'
                      tabIndex={0}
                      aria-current={slide.id === selectedId ? 'true' : undefined}
                      className={classNames(
                        'mb-4px flex cursor-pointer items-center justify-between gap-6px rounded-8px border px-8px py-6px',
                        slide.id === selectedId ? 'border-primary bg-1' : 'border-transparent hover:bg-1'
                      )}
                      onClick={() => setSelectedId(slide.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedId(slide.id);
                        }
                      }}
                    >
                      <span className='min-w-0 truncate text-12px font-500 text-t-primary'>
                        {index + 1}. {slide.title || t(`studio.presentation.layouts.${slide.layout}`)}
                      </span>
                      <span className='flex shrink-0 items-center gap-2px'>
                        <Button
                          size='mini'
                          type='text'
                          disabled={index === 0}
                          onClick={(event) => {
                            event.stopPropagation();
                            moveSlide(index, -1);
                          }}
                        >
                          <Up theme='outline' size='12' />
                        </Button>
                        <Button
                          size='mini'
                          type='text'
                          disabled={index === deck.slides.length - 1}
                          onClick={(event) => {
                            event.stopPropagation();
                            moveSlide(index, 1);
                          }}
                        >
                          <Down theme='outline' size='12' />
                        </Button>
                        <Button
                          size='mini'
                          type='text'
                          onClick={(event) => {
                            event.stopPropagation();
                            removeSlide(slide.id);
                          }}
                        >
                          <Delete theme='outline' size='12' />
                        </Button>
                      </span>
                    </div>
                  ))}
                  {deck.slides.length === 0 ? <Empty description={t('studio.presentation.emptyDeck')} /> : null}
                </div>
              </section>

              <section className='flex min-w-0 flex-1 flex-col gap-8px overflow-auto p-12px'>
                <div className='grid gap-8px' style={{ gridTemplateColumns: 'minmax(0, 1fr) 180px' }}>
                  <div>
                    <div className='mb-4px text-12px text-t-secondary'>{t('studio.presentation.deckTitle')}</div>
                    <Input
                      value={deck.title}
                      onChange={(value) => updateDeck({ title: value })}
                      placeholder={t('studio.presentation.deckTitle')}
                    />
                  </div>
                  <div>
                    <div className='mb-4px text-12px text-t-secondary'>{t('studio.presentation.audience')}</div>
                    <Input
                      value={deck.audience}
                      onChange={(value) => updateDeck({ audience: value })}
                      placeholder={t('studio.presentation.audience')}
                    />
                  </div>
                </div>

                {selected ? (
                  <div className='flex flex-col gap-8px'>
                    <div className='grid gap-8px' style={{ gridTemplateColumns: 'minmax(0, 1fr) 160px' }}>
                      <Input
                        value={selected.title}
                        onChange={(value) => updateSlide(selected.id, { title: value })}
                        placeholder={t('studio.presentation.slideTitle')}
                      />
                      <Select
                        value={selected.layout}
                        onChange={(value) => updateSlide(selected.id, { layout: value as SlideLayout })}
                        options={[
                          { label: t('studio.presentation.layouts.title'), value: 'title' },
                          { label: t('studio.presentation.layouts.content'), value: 'content' },
                          { label: t('studio.presentation.layouts.section'), value: 'section' },
                        ]}
                      />
                    </div>
                    <Input.TextArea
                      value={selected.content.join('\n')}
                      onChange={(value) => updateSlide(selected.id, { content: value.split('\n') })}
                      placeholder={t('studio.presentation.content')}
                      autoSize={{ minRows: 6, maxRows: 14 }}
                    />
                    <Input.TextArea
                      value={selected.notes}
                      onChange={(value) => updateSlide(selected.id, { notes: value })}
                      placeholder={t('studio.presentation.notes')}
                      autoSize={{ minRows: 3, maxRows: 8 }}
                    />
                  </div>
                ) : null}
              </section>

              <section className='flex w-360px shrink-0 flex-col border-l border-[var(--bg-3)]'>
                <div className='px-12px py-8px text-12px font-600 text-t-secondary'>
                  {t('studio.presentation.preview')}
                </div>
                <div className='px-12px'>
                  <SlidePreview
                    slide={selected}
                    deckTitle={deck.title}
                    audience={deck.audience}
                    emptyLabel={t('studio.presentation.emptyDeck')}
                  />
                </div>
                {exportError ? (
                  <div className='px-12px pt-8px text-12px text-t-error'>
                    {t('studio.presentation.exportFailed')} {exportError}
                  </div>
                ) : null}
                {pdfUrl ? (
                  <iframe
                    title={t('studio.presentation.exportPdf')}
                    src={pdfUrl}
                    className='mx-12px my-12px min-h-240px flex-1 border-0'
                  />
                ) : null}
              </section>
            </div>
          ) : mode === 'project' && projectPresentation ? (
            <section className='mt-12px flex min-h-0 flex-1 flex-col'>
              <Alert type='info' content={t('studio.sources.pptxHint')} className='mx-16px mb-8px' />
              <div className='min-h-0 flex-1'>
                <PptViewer
                  key={`${projectPresentation.peId}:${projectPresentation.relativePath}`}
                  fileRef={projectFileRef(projectPresentation.peId, projectPresentation.relativePath)}
                />
              </div>
            </section>
          ) : mode === 'json' ? (
            <section className='m-16px flex min-h-0 flex-1 flex-col gap-8px'>
              <Button
                className='self-start'
                icon={<Download size={14} />}
                onClick={() =>
                  downloadPresentationFile(
                    new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json' }),
                    presentationFileName(deck).replace(/\.pptx$/, '.json')
                  )
                }
              >
                {t('studio.sources.exportSource')}
              </Button>
              <pre className='m-0 min-h-0 flex-1 overflow-auto rounded-8px bg-1 p-16px font-mono text-12px text-t-primary'>
                {JSON.stringify(deck, null, 2)}
              </pre>
            </section>
          ) : (
            <BeamerSourcePane
              key={projectId ?? 'global'}
              source={beamerSource ?? buildBeamerSource(deck)}
              detached={beamerSource !== null}
              onSourceChange={setBeamerSource}
              onRegenerate={() => setBeamerSource(null)}
            />
          )}
        </div>
      </WorkspaceShell>

      {presenting && currentPresentSlide ? (
        <div className='fixed inset-0 z-50 flex flex-col bg-black'>
          <div className='flex shrink-0 items-center justify-between px-16px py-10px text-white'>
            <span className='truncate text-14px'>{deck.title || t('common.navigation.presentation')}</span>
            <div className='flex items-center gap-12px'>
              <span className='text-12px text-white/70'>
                {presentIndex + 1} / {deck.slides.length}
              </span>
              <Button size='small' onClick={() => setPresenting(false)}>
                {t('studio.presentation.exitPresent')}
              </Button>
            </div>
          </div>
          <div className='flex min-h-0 flex-1 items-center justify-center p-24px'>
            <div className='w-full max-w-1100px' style={{ aspectRatio: '16 / 9' }}>
              <div className='size-full overflow-auto rounded-8px bg-white p-48px text-black'>
                <div className='text-36px font-600 leading-tight'>{currentPresentSlide.title || deck.title || ' '}</div>
                {currentPresentSlide.layout === 'title' && deck.audience ? (
                  <div className='mt-16px text-20px text-black/60'>{deck.audience}</div>
                ) : null}
                {currentPresentSlide.layout === 'content' && currentPresentSlide.content.some((line) => line.trim()) ? (
                  <ul className='m-0 mt-20px list-disc pl-28px text-24px leading-relaxed'>
                    {currentPresentSlide.content
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line, index) => (
                        <li key={`${line}-${index}`}>{line}</li>
                      ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </div>
          <div className='flex shrink-0 items-center justify-center gap-12px py-14px'>
            <Button
              icon={<Left theme='outline' size='14' />}
              disabled={presentIndex === 0}
              onClick={() => setPresentIndex((index) => Math.max(index - 1, 0))}
            >
              {t('common.back')}
            </Button>
            <Button
              icon={<Right theme='outline' size='14' />}
              disabled={presentIndex >= deck.slides.length - 1}
              onClick={() => setPresentIndex((index) => Math.min(index + 1, deck.slides.length - 1))}
            >
              {t('common.forward')}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default PresentationStudio;
