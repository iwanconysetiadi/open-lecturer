import { Button, Select, Spin, Tooltip } from '@arco-design/web-react';
import { CloseOne, Download, FilePdf, FullScreen, OffScreen } from '@icon-park/react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LatexCompileResponse, LatexDiagnosticDto } from '@/common/adapter/ipcBridge';
import { usePdfBlobUrl } from '@renderer/hooks/ui/usePdfBlobUrl';
import styles from './LatexStudio.module.css';

type Props = {
  result: LatexCompileResponse | null;
  error: string | null;
  compiling: boolean;
  outputName?: string;
  canJump: (diagnostic: LatexDiagnosticDto) => boolean;
  onJump: (diagnostic: LatexDiagnosticDto) => void;
  onProblems: () => void;
};

export default function PreviewPane({ result, error, compiling, outputName, canJump, onJump, onProblems }: Props) {
  const { t } = useTranslation();
  const pdfUrl = usePdfBlobUrl(result?.pdf_base64 ?? null);
  const [zoom, setZoom] = useState('width');
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [expanded]);
  const firstError = result?.diagnostics.find((diagnostic) => diagnostic.severity === 'error');
  const failed = Boolean(error || (result && !result.ok));
  const fragment = zoom === 'width' ? 'view=FitH' : `zoom=${zoom}`;
  return (
    <section className={`${styles.previewPane} ${expanded ? styles.previewExpanded : ''}`}>
      <div className={styles.paneHeader}>
        <FilePdf size={16} className='text-primary' />
        <span className={styles.fileTitle}>{t('studio.latex.preview')}</span>
        <div className='ml-auto flex items-center gap-2px'>
          <Select
            size='mini'
            className={styles.zoomSelect}
            value={zoom}
            disabled={!pdfUrl}
            aria-label={t('studio.latex.ui.previewZoom')}
            onChange={setZoom}
            options={[
              { value: 'width', label: t('studio.latex.ui.fitWidth') },
              ...['75', '100', '125', '150'].map((value) => ({ value, label: `${value}%` })),
            ]}
          />
          <Tooltip content={t('studio.latex.ui.exportPdf')}>
            <Button
              type='text'
              size='mini'
              disabled={!pdfUrl}
              href={pdfUrl ?? undefined}
              anchorProps={{ download: outputName ?? 'document.pdf' }}
              icon={<Download size={15} />}
              aria-label={t('studio.latex.ui.exportPdf')}
            />
          </Tooltip>
          <Tooltip content={t(expanded ? 'studio.latex.ui.restorePreview' : 'studio.latex.ui.expandPreview')}>
            <Button
              type='text'
              size='mini'
              icon={expanded ? <OffScreen size={15} /> : <FullScreen size={15} />}
              aria-label={t(expanded ? 'studio.latex.ui.restorePreview' : 'studio.latex.ui.expandPreview')}
              aria-pressed={expanded}
              onClick={() => setExpanded((value) => !value)}
            />
          </Tooltip>
        </div>
      </div>
      <div className={styles.pdfCanvas}>
        {pdfUrl ? (
          <iframe
            title={t('studio.latex.preview')}
            src={`${pdfUrl}#${fragment}&navpanes=0`}
            className={styles.pdfFrame}
          />
        ) : (
          <div className={styles.previewEmpty} role='status'>
            {compiling ? (
              <Spin size={28} />
            ) : failed ? (
              <CloseOne size={30} className='text-danger' />
            ) : (
              <FilePdf size={32} className='text-primary' />
            )}
            <h2>
              {t(
                compiling
                  ? 'studio.latex.compiling'
                  : failed
                    ? 'studio.latex.ui.buildFailed'
                    : 'studio.latex.ui.noPreview'
              )}
            </h2>
            <p>
              {compiling
                ? t('studio.latex.ui.compilingHint')
                : failed
                  ? (firstError?.message ?? error ?? t('studio.latex.compileFailed'))
                  : t('studio.latex.ui.compileHint')}
            </p>
            {firstError?.file || firstError?.line ? (
              <code className={styles.errorLocation}>
                {firstError.file}
                {firstError.line ? `:${firstError.line}` : ''}
              </code>
            ) : null}
            {failed ? (
              <div className='mt-12px flex flex-wrap justify-center gap-6px'>
                {firstError && canJump(firstError) ? (
                  <Button size='small' type='outline' onClick={() => onJump(firstError)}>
                    {t('studio.latex.ui.jumpToError')}
                  </Button>
                ) : null}
                <Button size='small' type='text' onClick={onProblems}>
                  {t('studio.latex.ui.viewDiagnostics')}
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
