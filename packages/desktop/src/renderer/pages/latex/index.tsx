import { Alert, Button, Empty, Select, Tag } from '@arco-design/web-react';
import { langs } from '@uiw/codemirror-extensions-langs';
import CodeMirror from '@uiw/react-codemirror';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { LatexCompileResponse } from '@/common/adapter/ipcBridge';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useThemeContext } from '@renderer/hooks/context/ThemeContext';

const SAMPLE_SOURCE = `\\documentclass{article}
\\usepackage{amsmath}
\\begin{document}
\\section{Open Lecturer LaTeX Studio}
Edit this source and compile it with a local TeX engine.
\\begin{equation}
  E = mc^2
\\end{equation}
\\end{document}
`;

function usePdfBlobUrl(base64: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!base64) {
      setUrl(null);
      return;
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    const next = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [base64]);

  return url;
}

const LatexStudio: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useThemeContext();
  const {
    data: engineData,
    isLoading: enginesLoading,
    mutate: refreshEngines,
  } = useSWR('authoring/engines', () => ipcBridge.authoring.listEngines.invoke());
  const [source, setSource] = useState(SAMPLE_SOURCE);
  const [engine, setEngine] = useState<string | undefined>(undefined);
  const [result, setResult] = useState<LatexCompileResponse | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  const pdfUrl = usePdfBlobUrl(result?.pdf_base64 ?? null);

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
    <WorkspaceShell
      title={t('common.navigation.latex')}
      actions={
        <div className='flex items-center gap-8px'>
          <Select
            className='w-220px'
            value={engine}
            onChange={(value) => setEngine(value as string)}
            options={engineOptions}
            placeholder={t('studio.latex.engine')}
            disabled={!hasEngine}
          />
          <Button type='primary' loading={compiling} disabled={!hasEngine} onClick={() => void compile()}>
            {compiling ? t('studio.latex.compiling') : t('studio.latex.compile')}
          </Button>
        </div>
      }
    >
      <div className='flex h-full min-h-0 flex-col'>
        <p className='mx-16px mt-12px text-13px text-t-secondary'>{t('studio.latex.description')}</p>

        {!enginesLoading && !hasEngine ? (
          <div className='mx-16px mt-12px'>
            <Alert
              type='warning'
              content={
                <div>
                  <div className='font-600'>{t('studio.latex.noEngine')}</div>
                  <div className='mt-4px text-12px'>{t('studio.latex.noEngineHint')}</div>
                  <Button size='mini' className='mt-8px' onClick={() => void refreshEngines()}>
                    {t('common.refresh')}
                  </Button>
                </div>
              }
            />
          </div>
        ) : null}

        <div className='mt-12px flex min-h-0 flex-1'>
          <section className='flex min-w-0 flex-1 flex-col border-r border-[var(--bg-3)]'>
            <div className='shrink-0 px-12px py-6px text-12px font-600 text-t-secondary'>
              {t('studio.latex.source')}
            </div>
            <div className='min-h-0 flex-1 overflow-hidden'>
              <CodeMirror
                value={source}
                onChange={setSource}
                extensions={[langs.tex()]}
                theme={theme === 'dark' ? 'dark' : 'light'}
                height='100%'
                basicSetup={{ lineNumbers: true, foldGutter: true }}
              />
            </div>
          </section>

          <section className='flex min-w-320px flex-col' style={{ width: '46%' }}>
            <div className='shrink-0 px-12px py-6px text-12px font-600 text-t-secondary'>
              {t('studio.latex.preview')}
            </div>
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
    </WorkspaceShell>
  );
};

export default LatexStudio;
