import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Collapse, Dropdown, Menu, Message, Select, Spin, Tooltip } from '@arco-design/web-react';
import { Copy, Down, Download, Pic, PlayOne, Robot } from '@icon-park/react';
import { useTranslation } from 'react-i18next';
import { ipcBridge } from '@/common';
import type { ScientificFigureResult, ScientificFigureSpec } from '@/common/adapter/ipcBridge';
import type { ScientificDataset } from '../../dataUtils';
import FigureControls from './FigureControls';
import { FIGURE_GROUPS } from './figureCatalog';
import styles from '../../ScientificDataStudio.module.css';

type Props = {
  dataset: ScientificDataset;
  spec: ScientificFigureSpec;
  onChange: (spec: ScientificFigureSpec) => void;
  onAssistant: () => void;
};

function saveResult(result: ScientificFigureResult, name: string, format: string): void {
  const raw = atob(result.data);
  const blob = new Blob([Uint8Array.from(raw, (letter) => letter.charCodeAt(0))], { type: result.mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${name.replace(/[^\w-]+/g, '-') || 'figure'}.${format}`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A single scientific figure document with independent panels and an interchangeable export format. */
const ScientificFigure: React.FC<Props> = ({ dataset, spec, onChange, onAssistant }) => {
  const { t } = useTranslation();
  const text = (key: string) => t(`common.visualization.scientific.${key}`);
  const [active, setActive] = useState(0);
  const [intent, setIntent] = useState<keyof typeof FIGURE_GROUPS>('relationship');
  const [result, setResult] = useState<ScientificFigureResult | null>(null);
  const [receipt, setReceipt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const panel = spec.panels[active] ?? spec.panels[0];
  useEffect(() => {
    const group = Object.entries(FIGURE_GROUPS).find(([, kinds]) => (kinds as readonly string[]).includes(panel.kind));
    if (group) setIntent(group[0] as keyof typeof FIGURE_GROUPS);
  }, [panel.kind]);
  const signature = JSON.stringify({ dataset, spec });
  const stale = receipt !== signature;
  const reportError = (failure: unknown) => {
    const code = failure instanceof Error ? failure.message : '';
    const key =
      code === 'FIGURE_IMAGE_SOURCE_LIMIT'
        ? 'imageSourceLimit'
        : code === 'FIGURE_PYTHON_REQUIRED' || code === 'FIGURE_DEPENDENCIES_REQUIRED'
          ? 'dependenciesRequired'
          : code === 'FIGURE_BUSY'
            ? 'busyError'
            : code === 'FIGURE_TIMEOUT'
              ? 'timeout'
              : code === 'FIGURE_SELECT_IMAGE'
                ? 'selectImage'
                : code === 'FIGURE_UNEVEN_SAMPLING' || code === 'FIGURE_SIGNAL_ORDER'
                  ? 'samplingError'
                  : code === 'FIGURE_OVERLAPPING_PANELS' || code === 'FIGURE_INVALID_LAYOUT'
                    ? 'layoutError'
                    : code === 'FIGURE_SELECT_COLUMNS' || code === 'FIGURE_NEEDS_SPATIAL_DATA'
                      ? 'columnsError'
                      : code === 'FIGURE_INVALID_EQUATION' || code === 'FIGURE_INVALID_PARAMETERS'
                        ? 'equationError'
                        : code === 'STUDIO_DESKTOP_REQUIRED'
                          ? 'desktopRequired'
                          : 'renderError';
    setError(text(key));
  };
  const render = async (format: 'svg' | 'png' | 'pdf' | 'ipynb', download = false) => {
    const ticket = ++sequence.current;
    const snapshot = signature;
    setBusy(true);
    setError('');
    try {
      const response = await ipcBridge.scientificStudio.renderFigure.invoke({ dataset, spec, format });
      if (ticket !== sequence.current) return;
      if (download) saveResult(response, dataset.name, format);
      else {
        setResult(response);
        setReceipt(snapshot);
      }
    } catch (failure) {
      reportError(failure);
    } finally {
      if (ticket === sequence.current) setBusy(false);
    }
  };
  const copy = async () => {
    setBusy(true);
    setError('');
    try {
      const response = await ipcBridge.scientificStudio.renderFigure.invoke({ dataset, spec, format: 'png' });
      const raw = atob(response.data);
      const bytes = Uint8Array.from(raw, (letter) => letter.charCodeAt(0));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Blob([bytes], { type: 'image/png' }) })]);
      Message.success(t('common.visualization.toolbar.exportCopied'));
    } catch (failure) {
      reportError(failure);
    } finally {
      setBusy(false);
    }
  };
  const changeKind = (kind: string) =>
    onChange({
      ...spec,
      uncertainty: kind === 'errorBar' ? 'columns' : spec.uncertainty,
      panels: spec.panels.map((p, index) => (index === active ? { ...p, kind } : p)),
    });

  return (
    <div className={styles.figureWorkspace}>
      <section data-studio='figure' className='flex min-h-0 min-w-0 flex-1 flex-col bg-base'>
        <header className={styles.figureToolbar}>
          <h2>{t('common.visualization.figureStudio')}</h2>
          <div className={styles.figureSelectors}>
            <Select
              size='small'
              aria-label={text('intent')}
              value={intent}
              className={styles.intentSelect}
              onChange={(value: keyof typeof FIGURE_GROUPS) => setIntent(value)}
              options={Object.keys(FIGURE_GROUPS).map((value) => ({ value, label: text(`intents.${value}`) }))}
            />
            <Select
              size='small'
              aria-label={text('plot')}
              value={panel.kind}
              className={styles.plotSelect}
              onChange={changeKind}
              options={FIGURE_GROUPS[intent].map((value) => ({ value, label: text(`plots.${value}`) }))}
            />
          </div>
          <div className={styles.figureActions}>
            <Button
              size='small'
              type='primary'
              icon={<PlayOne size={14} fill='currentColor' />}
              loading={busy}
              onClick={() => void render('svg')}
            >
              {text('render')}
            </Button>
            <Dropdown
              trigger='click'
              position='br'
              droplist={
                <Menu>
                  {(['svg', 'png', 'pdf', 'ipynb'] as const).map((format) => (
                    <Menu.Item key={format} disabled={busy} onClick={() => void render(format, true)}>
                      {text(`export.${format}`)}
                    </Menu.Item>
                  ))}
                </Menu>
              }
            >
              <Button size='small' disabled={busy} icon={<Download size={14} />}>
                {t('common.visualization.toolbar.export')}
                <Down size={12} />
              </Button>
            </Dropdown>
            <Tooltip content={t('common.visualization.toolbar.exportCopy')}>
              <Button
                size='small'
                type='text'
                icon={<Copy size={16} />}
                disabled={busy}
                onClick={() => void copy()}
                aria-label={t('common.visualization.toolbar.exportCopy')}
              />
            </Tooltip>
            <Tooltip content={t('common.visualization.askGita')}>
              <Button
                size='small'
                type='text'
                icon={<Robot size={16} />}
                onClick={onAssistant}
                aria-label={t('common.visualization.askGita')}
              />
            </Tooltip>
          </div>
        </header>
        {error ? (
          <div className='m-10px'>
            <Alert type='error' content={error} closable onClose={() => setError('')} />
          </div>
        ) : null}
        <div className={styles.figureCanvas}>
          <Spin loading={busy} className={styles.figureStage}>
            {result ? (
              <figure className={styles.figurePaper}>
                <img
                  alt={text('preview')}
                  src={`data:image/svg+xml;base64,${result.data}`}
                  className='block h-auto w-full'
                />
                <figcaption className='mt-8px text-10px text-t-secondary'>
                  {stale ? text('stale') : text('ready')} · {spec.widthMm.toFixed(1)} × {spec.heightMm.toFixed(1)} mm ·{' '}
                  {spec.dpi} DPI
                </figcaption>
              </figure>
            ) : (
              <div className={styles.figureEmpty}>
                <span className={styles.figureEmptyIcon} aria-hidden='true'>
                  <Pic size={28} fill='currentColor' strokeWidth={1.5} />
                </span>
                <h3>{text('empty')}</h3>
                <p>{text('emptyHint')}</p>
              </div>
            )}
          </Spin>
          {result?.summary.length ? (
            <Collapse className='mt-12px'>
              <Collapse.Item name='results' header={text('results')}>
                <pre className='overflow-auto text-10px text-t-secondary'>
                  {JSON.stringify(result.summary, null, 2)}
                </pre>
              </Collapse.Item>
            </Collapse>
          ) : null}
          {result?.warnings.length ? (
            <Alert
              className='mt-12px'
              type='warning'
              title={text('methods')}
              content={
                <div className='text-11px'>
                  {result.warnings.map((warning) => (
                    <div key={warning}>{text(`warnings.${warning}`)}</div>
                  ))}
                </div>
              }
            />
          ) : null}
        </div>
        <footer className='border-t border-border-2 px-12px py-6px text-10px text-t-secondary'>
          {text('localExecution')} · {spec.panels.length} {text('panels')} · {text('reproducible')}
        </footer>
      </section>
      <FigureControls
        spec={spec}
        active={active}
        columns={dataset.columns}
        onChange={onChange}
        onActive={setActive}
        onError={reportError}
      />
    </div>
  );
};
export default ScientificFigure;
