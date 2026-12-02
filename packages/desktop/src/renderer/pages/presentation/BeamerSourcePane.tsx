import { Alert, Button, Empty, Select, Tag } from '@arco-design/web-react';
import { langs } from '@uiw/codemirror-extensions-langs';
import CodeMirror from '@uiw/react-codemirror';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { LatexCompileResponse } from '@/common/adapter/ipcBridge';
import { useThemeContext } from '@renderer/hooks/context/ThemeContext';
import { usePdfBlobUrl } from '@renderer/hooks/ui/usePdfBlobUrl';

export type BeamerSourcePaneProps = {
  source: string;
  /** True when the user edited the source and it no longer mirrors the slides. */
  detached: boolean;
  onSourceChange: (source: string) => void;
  onRegenerate: () => void;
};

/**
 * Advanced Beamer editing surface for Presentation Studio. The source is a
 * one-way artifact: editing it never rewrites the structured slides.
 */
const BeamerSourcePane: React.FC<BeamerSourcePaneProps> = ({ source, detached, onSourceChange, onRegenerate }) => {
  const { t } = useTranslation();
  const { theme } = useThemeContext();
  const { data: engineData } = useSWR('authoring/engines', () => ipcBridge.authoring.listEngines.invoke());
  const [engine, setEngine] = useState<string | undefined>(undefined);
  const [result, setResult] = useState<LatexCompileResponse | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pdfUrl = usePdfBlobUrl(result?.pdf_base64 ?? null);

  useEffect(() => {
    if (!engine && engineData?.preferred) setEngine(engineData.preferred);
  }, [engine, engineData?.preferred]);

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

  const compile = async () => {
    setCompiling(true);
    setError(null);
    try {
      const response = await ipcBridge.authoring.compileLatex.invoke({
        source,
        engine: engine || undefined,
      });
      setResult(response);
    } catch (compileError) {
      setResult(null);
      setError(compileError instanceof Error ? compileError.message : String(compileError));
    } finally {
      setCompiling(false);
    }
  };

  return (
    <div className='flex min-h-0 flex-1 flex-col pt-8px'>
      <div className='flex flex-wrap items-center gap-8px px-16px pb-8px'>
        {detached ? (
          <Tag color='orange' size='small'>
            {t('studio.presentation.detached')}
          </Tag>
        ) : null}
        <Select
          className='w-200px'
          value={engine}
          onChange={(value) => setEngine(value as string)}
          options={engineOptions}
          placeholder={t('studio.latex.engine')}
          disabled={!hasEngine}
        />
        <Button type='primary' loading={compiling} disabled={!hasEngine} onClick={() => void compile()}>
          {compiling ? t('studio.latex.compiling') : t('studio.latex.compile')}
        </Button>
        <Button onClick={onRegenerate}>{t('studio.presentation.regenerate')}</Button>
      </div>

      {!hasEngine ? (
        <div className='px-16px pb-8px'>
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

      <div className='flex min-h-0 flex-1'>
        <section className='flex min-w-0 flex-1 flex-col border-r border-[var(--bg-3)]'>
          <div className='shrink-0 px-12px py-6px text-12px font-600 text-t-secondary'>{t('studio.latex.source')}</div>
          <div className='min-h-0 flex-1 overflow-hidden'>
            <CodeMirror
              value={source}
              onChange={onSourceChange}
              extensions={[langs.tex()]}
              theme={theme === 'dark' ? 'dark' : 'light'}
              height='100%'
              basicSetup={{ lineNumbers: true, foldGutter: true }}
            />
          </div>
        </section>

        <section className='flex min-w-320px flex-col' style={{ width: '46%' }}>
          <div className='shrink-0 px-12px py-6px text-12px font-600 text-t-secondary'>{t('studio.latex.preview')}</div>
          <div className='min-h-0 flex-1 bg-1'>
            {pdfUrl ? (
              <iframe title={t('studio.latex.preview')} src={pdfUrl} className='size-full border-0' />
            ) : (
              <div className='flex size-full items-center justify-center p-16px'>
                <Empty description={t('studio.latex.preview')} />
              </div>
            )}
          </div>

          <div className='shrink-0 overflow-auto border-t border-[var(--bg-3)] p-12px' style={{ maxHeight: '40%' }}>
            <div className='mb-6px text-12px font-600 text-t-secondary'>{t('studio.latex.diagnostics')}</div>
            {error ? (
              <div className='text-12px text-t-error'>
                {t('studio.latex.compileFailed')} {error}
              </div>
            ) : null}
            {result && result.diagnostics.length > 0 ? (
              <div className='flex flex-col gap-6px'>
                {result.diagnostics.map((diagnostic, index) => (
                  <div key={`${diagnostic.message}-${index}`} className='flex items-start gap-6px text-12px'>
                    <Tag color={diagnostic.severity === 'error' ? 'red' : 'orange'} size='small'>
                      {t(diagnostic.severity === 'error' ? 'studio.latex.error' : 'studio.latex.warning')}
                    </Tag>
                    <span className='min-w-0 text-t-primary'>
                      {diagnostic.message}
                      {diagnostic.line ? ` (${diagnostic.line})` : ''}
                    </span>
                  </div>
                ))}
              </div>
            ) : result || error ? null : (
              <div className='text-12px text-t-tertiary'>{t('studio.latex.noDiagnostics')}</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default BeamerSourcePane;
