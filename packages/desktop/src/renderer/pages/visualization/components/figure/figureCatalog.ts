import type { ScientificFigurePanel, ScientificFigureSpec } from '@/common/adapter/ipcBridge';

export const FIGURE_GROUPS = {
  relationship: [
    'scatter',
    'line',
    'scatterLine',
    'errorBar',
    'step',
    'stem',
    'area',
    'fit',
    'residual',
    'predictedObserved',
    'calibrationCurve',
  ],
  groups: [
    'bar',
    'box',
    'violin',
    'boxPoints',
    'violinPoints',
    'meanSd',
    'meanSe',
    'meanCi',
    'confidenceInterval',
    'forest',
    'blandAltman',
  ],
  distribution: [
    'histogram',
    'histogramFit',
    'density',
    'ecdf',
    'qq',
    'pp',
    'correlation',
    'correlationHeatmap',
    'pair',
  ],
  field: [
    'heatmap',
    'contour',
    'filledContour',
    'densityMap',
    'histogram2d',
    'hexbin',
    'matrix',
    'quiver',
    'streamline',
    'phaseDiagram',
  ],
  three: ['scatter3d', 'line3d', 'surface', 'wireframe', 'contour3d', 'parametricSurface', 'waterfall'],
  signal: [
    'timeSeries',
    'multiChannel',
    'fft',
    'psd',
    'spectrogram',
    'autocorrelation',
    'crossCorrelation',
    'peaks',
    'filterResponse',
    'bodeMagnitude',
    'bodePhase',
    'bode',
    'nyquist',
    'waterfallSpectrum',
  ],
  specialty: [
    'polar',
    'smith',
    'phaseSpace',
    'ternary',
    'doseResponse',
    'calibration',
    'roc',
    'precisionRecall',
    'confusionMatrix',
    'kaplanMeier',
    'arrhenius',
  ],
  image: ['image', 'imageProfile'],
} as const;

export const FIGURE_MODELS = [
  'linear',
  'polynomial',
  'exponential',
  'power',
  'logarithmic',
  'logistic',
  'gaussian',
  'lorentzian',
  'multiPeak',
  'custom',
] as const;
export const ANNOTATIONS = [
  'text',
  'arrow',
  'line',
  'region',
  'threshold',
  'equation',
  'pointLabel',
  'peakLabel',
  'pValue',
  'significanceBracket',
  'confidenceInterval',
  'referenceLine',
  'inset',
] as const;
export const THREE_DIMENSIONAL = [
  'scatter3d',
  'line3d',
  'surface',
  'wireframe',
  'contour3d',
  'parametricSurface',
  'waterfall',
  'waterfallSpectrum',
];

/** A reproducible single-panel figure; additional panels retain independent variable mappings. */
export function defaultFigureSpec(x: string, ys: string[]): ScientificFigureSpec {
  return {
    panels: [{ kind: 'scatterLine', x, ys, z: '', group: '', title: '', row: 0, column: 0, rowSpan: 1, columnSpan: 1 }],
    rows: 1,
    columns: 1,
    sharedX: false,
    sharedY: false,
    sharedLegend: false,
    widthMm: 180,
    heightMm: 120,
    dpi: 300,
    fontSize: 9,
    lineWidth: 1,
    markerSize: 3,
    palette: 'scientific',
    colormap: 'viridis',
    xScale: 'linear',
    yScale: 'linear',
    bins: 15,
    confidence: 0.95,
    model: 'linear',
    degree: 2,
    peaks: 2,
    equation: 'p0*x+p1',
    initialParameters: [],
    confidenceBand: false,
    predictionBand: false,
    residualPanel: false,
    showEquation: false,
    uncertainty: 'none',
    errorRepresentation: 'bars',
    xError: '',
    xErrorUpper: '',
    yError: '',
    yErrorUpper: '',
    propagationEquation: 'x*y',
    sampleRate: 0,
    segmentSize: 64,
    cutoff: 0.1,
    filterOrder: 4,
    elevation: 30,
    azimuth: -60,
    parametric: {
      x: 'cos(u)*sin(v)',
      y: 'sin(u)*sin(v)',
      z: 'cos(v)',
      uMin: 0,
      uMax: 2 * Math.PI,
      vMin: 0,
      vMax: Math.PI,
    },
    uColumn: '',
    vColumn: '',
    eventColumn: '',
    distribution: 'norm',
    annotations: [],
    statisticalTest: 'none',
  };
}

/** Arrange without overlap. Custom spans can be edited afterwards. */
export function arrangePanels(panels: ScientificFigurePanel[], rows: number, columns: number): ScientificFigurePanel[] {
  return panels.slice(0, rows * columns).map((panel, index) =>
    Object.assign({}, panel, {
      row: Math.floor(index / columns),
      column: index % columns,
      rowSpan: 1,
      columnSpan: 1,
    })
  );
}

/** Describe a figure to an assistant without placing embedded image pixels in the text prompt. */
export function getFigureContext(spec: ScientificFigureSpec): Record<string, unknown> {
  const context: Record<string, unknown> = { ...spec };
  if (spec.image) {
    const { data: _pixels, layers, ...metadata } = spec.image;
    context.image = { ...metadata, layers: layers?.map(({ name }) => ({ name })) };
  }
  return context;
}
