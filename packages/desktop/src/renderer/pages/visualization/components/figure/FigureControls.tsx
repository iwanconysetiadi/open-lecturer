import React, { useEffect, useState } from 'react';
import { Button, Checkbox, Collapse, Input, InputNumber, Select, Slider } from '@arco-design/web-react';
import { useTranslation } from 'react-i18next';
import { ipcBridge } from '@/common';
import type { ScientificFigurePanel, ScientificFigureSpec } from '@/common/adapter/ipcBridge';
import { ANNOTATIONS, arrangePanels, FIGURE_MODELS, THREE_DIMENSIONAL } from './figureCatalog';
import styles from '../../ScientificDataStudio.module.css';

type Props = {
  spec: ScientificFigureSpec;
  active: number;
  columns: string[];
  onChange: (spec: ScientificFigureSpec) => void;
  onActive: (index: number) => void;
  onError: (error: unknown) => void;
};

/** Inspectors edit a serializable specification; computation runs only on explicit user action. */
const FigureControls: React.FC<Props> = ({ spec, active, columns, onChange, onActive, onError }) => {
  const { t } = useTranslation();
  const text = (key: string) => t(`common.visualization.scientific.${key}`);
  const panel = spec.panels[active] ?? spec.panels[0];
  const usesDataset = !['parametricSurface', 'image', 'imageProfile'].includes(panel.kind);
  const scalesAllowed =
    usesDataset &&
    !THREE_DIMENSIONAL.includes(panel.kind) &&
    !['matrix', 'heatmap', 'correlation', 'correlationHeatmap', 'confusionMatrix', 'pair', 'ternary'].includes(
      panel.kind
    );
  const needsZ = [
    'heatmap',
    'contour',
    'filledContour',
    'scatter3d',
    'line3d',
    'surface',
    'wireframe',
    'contour3d',
  ].includes(panel.kind);
  const needsGroup = [
    'box',
    'violin',
    'boxPoints',
    'violinPoints',
    'meanSd',
    'meanSe',
    'meanCi',
    'confidenceInterval',
    'forest',
    'phaseDiagram',
    'histogram',
    'histogramFit',
    'density',
    'ecdf',
    'qq',
    'pp',
  ].includes(panel.kind);
  const [annotation, setAnnotation] = useState({ kind: 'text', text: '', x: 0, y: 0, x2: 1, y2: 1 });
  const [parameters, setParameters] = useState(spec.initialParameters.join(', '));
  const [sections, setSections] = useState(['data', 'layout']);
  useEffect(() => {
    const section = panel.kind === 'parametricSurface' ? 'camera' : panel.kind.startsWith('image') ? 'image' : null;
    if (section) setSections((current) => (current.includes(section) ? current : [...current, section]));
  }, [panel.kind]);
  const [unit, setUnit] = useState('mm');
  const factor = unit === 'cm' ? 10 : unit === 'in' ? 25.4 : 1;
  const set = <K extends keyof ScientificFigureSpec>(key: K, value: ScientificFigureSpec[K]) =>
    onChange({ ...spec, [key]: value });
  const patch = (value: Partial<ScientificFigurePanel>) =>
    set(
      'panels',
      spec.panels.map((p, i) => (i === active ? { ...p, ...value } : p))
    );
  const field = (label: string, control: React.ReactNode) => (
    <div className={styles.figureField}>
      <div className={styles.figureLabel}>{text(label)}</div>
      {control}
    </div>
  );
  const numeric = (key: keyof ScientificFigureSpec, min: number, max: number, step = 1) =>
    field(
      String(key),
      <InputNumber
        size='small'
        aria-label={text(String(key))}
        min={min}
        max={max}
        step={step}
        value={spec[key] as number}
        onChange={(value) => {
          if (typeof value === 'number') set(key, value as never);
        }}
        className='w-full'
      />
    );
  const choices = (key: keyof ScientificFigureSpec, values: readonly string[]) =>
    field(
      String(key),
      <Select
        size='small'
        aria-label={text(String(key))}
        value={spec[key] as string}
        onChange={(value: string) => set(key, value as never)}
        options={values.map((value) => ({ value, label: text(`options.${value}`) }))}
      />
    );
  const column = (label: string, value: string, change: (next: string) => void, optional = true) =>
    field(
      label,
      <Select
        size='small'
        aria-label={text(label)}
        value={value || undefined}
        allowClear={optional}
        onChange={(next: string) => change(next ?? '')}
        options={columns.map((name) => ({ label: name, value: name }))}
      />
    );
  const check = (key: keyof ScientificFigureSpec) => (
    <div className='mb-6px'>
      <Checkbox checked={spec[key] as boolean} onChange={(value) => set(key, value as never)}>
        {text(String(key))}
      </Checkbox>
    </div>
  );
  const image = spec.image;
  const updateImage = (value: Partial<NonNullable<ScientificFigureSpec['image']>>) => {
    if (image) set('image', { ...image, ...value });
  };

  return (
    <aside className={styles.figureInspector} aria-label={text('inspector')}>
      <h3 className='mb-10px mt-0 text-13px font-600'>{text('inspector')}</h3>
      {field(
        'panel',
        <Select
          size='small'
          aria-label={text('panel')}
          value={active}
          onChange={onActive}
          options={spec.panels.map((p, index) => ({
            value: index,
            label: `(${String.fromCharCode(97 + index)}) ${text(`plots.${p.kind}`)}`,
          }))}
        />
      )}
      {panel.kind === 'parametricSurface' ? (
        <p className='text-11px text-t-secondary'>{text('parametricHint')}</p>
      ) : null}
      <Collapse activeKey={sections} onChange={(_key, keys) => setSections(keys)} bordered={false}>
        <Collapse.Item name='data' header={text('data')}>
          {spec.image && usesDataset
            ? field(
                'panelSource',
                <Select
                  size='small'
                  value={panel.source ?? 'dataset'}
                  onChange={(source: ScientificFigurePanel['source']) => patch({ source })}
                  options={['dataset', 'imagePixels', 'imageProfile'].map((value) => ({
                    value,
                    label: text(`sources.${value}`),
                  }))}
                />
              )
            : null}
          {usesDataset ? column('x', panel.x, (x) => patch({ x }), false) : null}
          {usesDataset
            ? field(
                'ys',
                <Select
                  size='small'
                  aria-label={text('ys')}
                  mode='multiple'
                  value={panel.ys}
                  onChange={(ys: string[]) => patch({ ys })}
                  options={columns.map((name) => ({ value: name, label: name }))}
                />
              )
            : null}
          {needsZ ? column('z', panel.z ?? '', (z) => patch({ z })) : null}
          {needsGroup ? column('group', panel.group ?? '', (group) => patch({ group })) : null}
          {['quiver', 'streamline'].includes(panel.kind) ? (
            <>
              {column('uColumn', spec.uColumn, (value) => set('uColumn', value))}
              {column('vColumn', spec.vColumn, (value) => set('vColumn', value))}
            </>
          ) : null}
          {panel.kind === 'kaplanMeier'
            ? column('eventColumn', spec.eventColumn, (value) => set('eventColumn', value))
            : null}
          {field(
            'title',
            <Input
              size='small'
              aria-label={text('title')}
              value={panel.title}
              maxLength={200}
              onChange={(title) => patch({ title })}
            />
          )}
          {scalesAllowed ? (
            <div className={styles.figureFieldPair}>
              {choices('xScale', ['linear', 'log', 'symlog'])}
              {choices('yScale', ['linear', 'log', 'symlog'])}
            </div>
          ) : null}
        </Collapse.Item>
        <Collapse.Item name='layout' header={text('layout')}>
          {field(
            'layout',
            <Select
              size='small'
              aria-label={text('layout')}
              value={`${spec.rows}x${spec.columns}`}
              options={['1x1', '1x2', '2x1', '2x2', '3x1', '1x3', '2x3', '3x2', '3x3', '3x4'].map((value) => ({
                value,
                label: value.replace('x', ' × '),
              }))}
              onChange={(value: string) => {
                const [rows, cols] = value.split('x').map(Number);
                const panels = [...spec.panels];
                while (panels.length < rows * cols) panels.push({ ...panel });
                onChange({ ...spec, rows, columns: cols, panels: arrangePanels(panels, rows, cols) });
                onActive(0);
              }}
            />
          )}
          <div className={styles.figureFieldPair}>
            {numeric('rows', 1, 6)}
            {numeric('columns', 1, 6)}
          </div>
          <div className='grid grid-cols-2 gap-7px'>
            {(['row', 'column', 'rowSpan', 'columnSpan'] as const).map((key) => (
              <React.Fragment key={key}>
                {field(
                  key,
                  <InputNumber
                    size='small'
                    aria-label={text(key)}
                    min={key.endsWith('Span') ? 1 : 0}
                    max={6}
                    value={panel[key]}
                    onChange={(v) => {
                      if (typeof v === 'number') patch({ [key]: v });
                    }}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
          <div className='mb-9px flex gap-5px'>
            <Button
              size='mini'
              disabled={spec.panels.length >= 12 || spec.panels.length >= spec.rows * spec.columns}
              onClick={() => {
                const panels = arrangePanels([...spec.panels, { ...panel }], spec.rows, spec.columns);
                set('panels', panels);
                onActive(panels.length - 1);
              }}
            >
              {text('addPanel')}
            </Button>
            <Button
              size='mini'
              disabled={spec.panels.length <= 1}
              onClick={() => {
                set(
                  'panels',
                  spec.panels.filter((_, index) => index !== active)
                );
                onActive(0);
              }}
            >
              {text('removePanel')}
            </Button>
          </div>
          {check('sharedX')}
          {check('sharedY')}
          {check('sharedLegend')}
        </Collapse.Item>
        <Collapse.Item name='model' header={text('model')}>
          {choices('model', FIGURE_MODELS)}
          {numeric('degree', 1, 8)}
          {numeric('peaks', 1, 5)}
          {field(
            'equation',
            <Input
              size='small'
              aria-label={text('equation')}
              value={spec.equation}
              maxLength={512}
              onChange={(value) => set('equation', value)}
            />
          )}
          {field(
            'initialParameters',
            <Input
              size='small'
              aria-label={text('initialParameters')}
              value={parameters}
              onChange={(value) => {
                setParameters(value);
                const values = value.trim()
                  ? value.split(',').map((part) => (part.trim() ? Number(part) : Number.NaN))
                  : [];
                set('initialParameters', values);
              }}
            />
          )}
          <p className='text-10px text-t-tertiary'>{text('equationHint')}</p>
          {numeric('confidence', 0.5, 0.999, 0.01)}
          {check('confidenceBand')}
          {check('predictionBand')}
          {check('residualPanel')}
          {check('showEquation')}
          <p className='text-10px text-t-tertiary'>{text('bandHint')}</p>
        </Collapse.Item>
        <Collapse.Item name='uncertainty' header={text('uncertainty')}>
          {choices('uncertainty', ['none', 'columns', 'sd', 'se', 'ci', 'propagated'])}
          {column('xError', spec.xError, (v) => set('xError', v))}
          {column('xErrorUpper', spec.xErrorUpper, (v) => set('xErrorUpper', v))}
          {column('yError', spec.yError, (v) => set('yError', v))}
          {column('yErrorUpper', spec.yErrorUpper, (v) => set('yErrorUpper', v))}
          {choices('errorRepresentation', ['bars', 'band', 'both'])}
          {field(
            'propagationEquation',
            <Input
              size='small'
              aria-label={text('propagationEquation')}
              value={spec.propagationEquation}
              onChange={(v) => set('propagationEquation', v)}
            />
          )}
          <p className='text-10px text-t-tertiary'>{text('uncertaintyHint')}</p>
        </Collapse.Item>
        <Collapse.Item name='statistics' header={text('statistics')}>
          {numeric('bins', 2, 100)}
          {choices('distribution', ['norm', 'expon', 'lognorm'])}
          {choices('statisticalTest', ['none', 'welch', 'anova', 'mannWhitney'])}
          <p className='text-10px text-t-tertiary'>{text('statisticsHint')}</p>
        </Collapse.Item>
        <Collapse.Item name='signal' header={text('signal')}>
          {numeric('sampleRate', 0, 1e12, 0.1)}
          {numeric('segmentSize', 4, 4096)}
          {numeric('cutoff', 0.000001, 1e12, 0.1)}
          {numeric('filterOrder', 1, 12)}
          <p className='text-10px text-t-tertiary'>{text('signalHint')}</p>
        </Collapse.Item>
        <Collapse.Item name='camera' header={text('camera')}>
          {THREE_DIMENSIONAL.includes(panel.kind) ? (
            <>
              {field(
                'elevation',
                <Slider min={-90} max={90} value={spec.elevation} onChange={(v) => set('elevation', v as number)} />
              )}
              {field(
                'azimuth',
                <Slider min={-180} max={180} value={spec.azimuth} onChange={(v) => set('azimuth', v as number)} />
              )}
            </>
          ) : (
            <p className='text-11px text-t-secondary'>{text('cameraHint')}</p>
          )}
          {panel.kind === 'parametricSurface' ? (
            <>
              {(['x', 'y', 'z'] as const).map((key) =>
                field(
                  `parametric${key.toUpperCase()}`,
                  <Input
                    key={key}
                    size='small'
                    value={spec.parametric[key]}
                    onChange={(value) => set('parametric', { ...spec.parametric, [key]: value })}
                  />
                )
              )}
              {(['uMin', 'uMax', 'vMin', 'vMax'] as const).map((key) =>
                field(
                  key,
                  <InputNumber
                    key={key}
                    size='small'
                    value={spec.parametric[key]}
                    onChange={(value) => {
                      if (typeof value === 'number') set('parametric', { ...spec.parametric, [key]: value });
                    }}
                  />
                )
              )}
            </>
          ) : null}
        </Collapse.Item>
        <Collapse.Item name='image' header={text('image')}>
          <p className='text-10px text-t-secondary'>{text('imageHint')}</p>
          <Button
            size='small'
            onClick={() => {
              void ipcBridge.scientificStudio.selectFigureImage
                .invoke()
                .then((selected) => {
                  if (selected)
                    set('image', {
                      ...selected,
                      pixelSize: 1,
                      unit: 'px',
                      scaleBar: 0,
                      threshold: -1,
                      roi: [],
                      profile: [0, 0, 1, 0],
                      channels: [0, 1, 2],
                    });
                })
                .catch(onError);
            }}
          >
            {text('loadImage')}
          </Button>
          {image ? (
            <>
              <p className='text-11px text-t-secondary'>{image.name}</p>
              {(['pixelSize', 'scaleBar', 'threshold'] as const).map((key) => (
                <React.Fragment key={key}>
                  {field(
                    key,
                    <InputNumber
                      size='small'
                      value={image[key]}
                      min={key === 'threshold' ? -1 : 0}
                      step={0.1}
                      onChange={(v) => {
                        if (typeof v === 'number') updateImage({ [key]: v });
                      }}
                    />
                  )}
                </React.Fragment>
              ))}
              <Button
                size='mini'
                disabled={(image.layers?.length ?? 0) >= 2}
                onClick={() => {
                  void ipcBridge.scientificStudio.selectFigureImage
                    .invoke()
                    .then((layer) => {
                      if (layer) updateImage({ layers: [...(image.layers ?? []), layer] });
                    })
                    .catch(onError);
                }}
              >
                {text('addImageChannel')}
              </Button>
              {image.layers?.map((layer, index) => (
                <div key={index} className='my-5px flex items-center gap-4px text-10px'>
                  <span className='truncate'>{layer.name}</span>
                  <Button
                    size='mini'
                    onClick={() => updateImage({ layers: image.layers?.filter((_, i) => i !== index) })}
                  >
                    {text('remove')}
                  </Button>
                </div>
              ))}
              {field('unit', <Input size='small' value={image.unit} onChange={(v) => updateImage({ unit: v })} />)}
              <Checkbox
                checked={image.roi.length === 4}
                onChange={(enabled) => updateImage({ roi: enabled ? [0, 0, 1, 1] : [] })}
              >
                {text('roi')}
              </Checkbox>
              {(['roi', 'profile', 'channels'] as const).map((key) => (
                <div key={key}>
                  {field(
                    key,
                    <div className='grid grid-cols-2 gap-4px'>
                      {image[key].map((value, i) => (
                        <InputNumber
                          key={i}
                          size='small'
                          min={0}
                          value={value}
                          onChange={(v) => {
                            if (typeof v === 'number')
                              updateImage({ [key]: image[key].map((old, j) => (i === j ? v : old)) });
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </>
          ) : null}
        </Collapse.Item>
        <Collapse.Item name='annotations' header={text('annotations')}>
          {field(
            'annotationType',
            <Select
              size='small'
              value={annotation.kind}
              onChange={(kind: string) => setAnnotation({ ...annotation, kind })}
              options={ANNOTATIONS.map((kind) => ({ value: kind, label: text(`annotation.${kind}`) }))}
            />
          )}
          {field(
            'annotationText',
            <Input
              size='small'
              value={annotation.text}
              maxLength={500}
              onChange={(value) => setAnnotation({ ...annotation, text: value })}
            />
          )}
          <div className='grid grid-cols-2 gap-6px'>
            {(['x', 'y', 'x2', 'y2'] as const).map((key) => (
              <React.Fragment key={key}>
                {field(
                  key,
                  <InputNumber
                    size='small'
                    value={annotation[key]}
                    onChange={(v) => {
                      if (typeof v === 'number') setAnnotation({ ...annotation, [key]: v });
                    }}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
          <Button
            size='mini'
            disabled={spec.annotations.length >= 40}
            onClick={() => set('annotations', [...spec.annotations, { ...annotation, panel: active }])}
          >
            {text('addAnnotation')}
          </Button>
          {spec.annotations.map((item, index) => (
            <div key={index} className='mt-5px flex items-center justify-between gap-4px text-10px'>
              <span className='truncate'>
                {text(`annotation.${item.kind}`)} · {item.text}
              </span>
              <Button
                size='mini'
                onClick={() =>
                  set(
                    'annotations',
                    spec.annotations.filter((_, i) => i !== index)
                  )
                }
              >
                {text('remove')}
              </Button>
            </div>
          ))}
        </Collapse.Item>
        <Collapse.Item name='publication' header={text('publication')}>
          {field(
            'preset',
            <Select
              size='small'
              aria-label={text('preset')}
              onChange={(v: string) => {
                const dimensions: Record<string, number[]> = {
                  single: [89, 70],
                  double: [180, 120],
                  nature: [183, 120],
                  ieee: [88.9, 70],
                  presentation: [254, 142.875],
                  teaching: [200, 150],
                  poster: [400, 300],
                };
                const size = dimensions[v];
                if (size) onChange({ ...spec, widthMm: size[0], heightMm: size[1] });
              }}
              options={['single', 'double', 'nature', 'ieee', 'presentation', 'teaching', 'poster', 'custom'].map(
                (value) => ({ value, label: text(`options.${value}`) })
              )}
            />
          )}
          {field('unit', <Select size='small' value={unit} onChange={setUnit} options={['mm', 'cm', 'in']} />)}
          {(['widthMm', 'heightMm'] as const).map((key) => (
            <React.Fragment key={key}>
              {field(
                key,
                <InputNumber
                  size='small'
                  value={spec[key] / factor}
                  min={40 / factor}
                  max={600 / factor}
                  step={0.1}
                  onChange={(value) => {
                    if (typeof value === 'number') set(key, value * factor);
                  }}
                />
              )}
            </React.Fragment>
          ))}
          {field(
            'dpi',
            <Select
              size='small'
              value={spec.dpi}
              onChange={(value: number) => set('dpi', value)}
              options={[150, 300, 600].map((value) => ({ value, label: String(value) }))}
            />
          )}
          {numeric('fontSize', 5, 30)}
          {numeric('lineWidth', 0.1, 5, 0.1)}
          {numeric('markerSize', 1, 20)}
          {choices('palette', ['scientific', 'colorblind', 'grayscale'])}
          {choices('colormap', ['viridis', 'plasma', 'inferno', 'magma', 'cividis', 'coolwarm', 'gray', 'turbo'])}
        </Collapse.Item>
      </Collapse>
    </aside>
  );
};
export default FigureControls;
