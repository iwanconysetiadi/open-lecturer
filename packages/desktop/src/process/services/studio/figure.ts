import { spawn } from 'node:child_process';
import type { ScientificFigureRequest, ScientificFigureResult } from '@/common/adapter/ipcBridge';
import { FIGURE_ENGINE } from './figureEngine';

const MAX_PAYLOAD = 32 * 1024 ** 2;
let activeRenders = 0;
const invalid = (): never => {
  throw new Error('FIGURE_INVALID_SPEC');
};
function validatePng(data: string): void {
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=\r\n]+$/.test(data)) invalid();
  const header = Buffer.from(data.slice(data.indexOf(',') + 1, data.indexOf(',') + 89), 'base64');
  if (header.length < 24 || header.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') invalid();
  const width = header.readUInt32BE(16);
  const height = header.readUInt32BE(20);
  if (!width || !height || width * height > 16000000) throw new Error('FIGURE_IMAGE_TOO_LARGE');
}

/** Validate at the process boundary before starting a bounded local compute worker. */
export function validateFigure(request: ScientificFigureRequest): void {
  if (!request || !['svg', 'png', 'pdf', 'ipynb'].includes(request.format)) invalid();
  if (Buffer.byteLength(JSON.stringify(request), 'utf8') > MAX_PAYLOAD) throw new Error('FIGURE_PAYLOAD_LIMIT');
  const { dataset, spec } = request;
  if (!dataset || !Array.isArray(dataset.columns) || !Array.isArray(dataset.rows) || dataset.rows.length > 100000)
    invalid();
  if (!spec || !Array.isArray(spec.panels) || !spec.panels.length || spec.panels.length > 12) invalid();
  const bounded = (value: number, min: number, max: number) => {
    if (!Number.isFinite(value) || value < min || value > max) invalid();
  };
  bounded(spec.rows, 1, 6);
  bounded(spec.columns, 1, 6);
  bounded(spec.widthMm, 40, 600);
  bounded(spec.heightMm, 40, 600);
  bounded(spec.dpi, 72, 600);
  bounded(spec.fontSize, 5, 30);
  bounded(spec.lineWidth, 0.1, 5);
  bounded(spec.markerSize, 1, 20);
  bounded(spec.bins, 2, 100);
  bounded(spec.confidence, 0.5, 0.999);
  bounded(spec.degree, 1, 8);
  bounded(spec.peaks, 1, 5);
  bounded(spec.sampleRate, 0, 1e12);
  bounded(spec.segmentSize, 4, 4096);
  bounded(spec.cutoff, 0.000001, 1e12);
  bounded(spec.filterOrder, 1, 12);
  bounded(spec.elevation, -90, 90);
  bounded(spec.azimuth, -360, 360);
  if (!spec.parametric) invalid();
  for (const key of ['x', 'y', 'z'] as const)
    if (typeof spec.parametric[key] !== 'string' || spec.parametric[key].length > 512) invalid();
  for (const value of [spec.parametric.uMin, spec.parametric.uMax, spec.parametric.vMin, spec.parametric.vMax])
    bounded(value, -1e6, 1e6);
  if (spec.parametric.uMin >= spec.parametric.uMax || spec.parametric.vMin >= spec.parametric.vMax) invalid();
  if (
    !Number.isInteger(spec.rows) ||
    !Number.isInteger(spec.columns) ||
    !Number.isInteger(spec.bins) ||
    !Number.isInteger(spec.segmentSize) ||
    !Number.isInteger(spec.filterOrder) ||
    !Number.isInteger(spec.degree) ||
    !Number.isInteger(spec.peaks)
  )
    invalid();
  if ((spec.widthMm / 25.4) * spec.dpi * ((spec.heightMm / 25.4) * spec.dpi) > 40000000)
    throw new Error('FIGURE_EXPORT_SIZE');
  for (const panel of spec.panels) {
    if (panel.source && !['dataset', 'imagePixels', 'imageProfile'].includes(panel.source)) invalid();
    if (
      typeof panel.kind !== 'string' ||
      !Array.isArray(panel.ys) ||
      panel.ys.length > 24 ||
      !panel.ys.every((name) => dataset.columns.includes(name))
    )
      invalid();
    for (const value of [panel.row, panel.column, panel.rowSpan, panel.columnSpan])
      if (!Number.isInteger(value)) invalid();
    if (panel.title && (typeof panel.title !== 'string' || panel.title.length > 200)) invalid();
  }
  if (!Array.isArray(spec.annotations) || spec.annotations.length > 40) invalid();
  for (const item of spec.annotations) {
    if (item.panel !== undefined && (!Number.isInteger(item.panel) || item.panel < 0 || item.panel >= 12)) invalid();
    if (typeof item.text !== 'string' || item.text.length > 500) invalid();
    for (const value of [item.x, item.y, item.x2, item.y2]) bounded(value, -1e15, 1e15);
  }
  if (
    !Array.isArray(spec.initialParameters) ||
    spec.initialParameters.length > 16 ||
    !spec.initialParameters.every(Number.isFinite)
  )
    invalid();
  if (
    typeof spec.equation !== 'string' ||
    spec.equation.length > 512 ||
    typeof spec.propagationEquation !== 'string' ||
    spec.propagationEquation.length > 512
  )
    invalid();
  if (
    !['norm', 'expon', 'lognorm'].includes(spec.distribution) ||
    !['scientific', 'grayscale', 'colorblind'].includes(spec.palette)
  )
    invalid();
  if (!['viridis', 'plasma', 'inferno', 'magma', 'cividis', 'coolwarm', 'gray', 'turbo'].includes(spec.colormap))
    invalid();
  for (const scale of [spec.xScale, spec.yScale]) if (!['linear', 'log', 'symlog'].includes(scale)) invalid();
  if (
    !['none', 'sd', 'se', 'ci', 'columns', 'propagated'].includes(spec.uncertainty) ||
    !['bars', 'band', 'both'].includes(spec.errorRepresentation)
  )
    invalid();
  if (!['none', 'welch', 'anova', 'mannWhitney'].includes(spec.statisticalTest)) invalid();
  if (spec.image) {
    validatePng(spec.image.data);
    bounded(spec.image.pixelSize, 0.000000001, 1e12);
    bounded(spec.image.scaleBar, 0, 1e12);
    bounded(spec.image.threshold, -1, 1);
    if (
      spec.image.unit.length > 30 ||
      ![0, 4].includes(spec.image.roi.length) ||
      spec.image.profile.length !== 4 ||
      spec.image.channels.length > 3
    )
      invalid();
    for (const layer of spec.image.layers ?? []) validatePng(layer.data);
    for (const value of [...spec.image.roi, ...spec.image.profile]) bounded(value, 0, 16000000);
    for (const value of spec.image.channels) if (!Number.isInteger(value) || value < 0 || value > 3) invalid();
    if (
      spec.image.layers &&
      (spec.image.layers.length > 2 ||
        spec.image.layers.some((layer) => !/^data:image\/png;base64,[A-Za-z0-9+/=\r\n]+$/.test(layer.data)))
    )
      invalid();
  }
}

/** Export the exact renderer and specification as a reproducible, editable notebook. */
export function createFigureNotebook(request: ScientificFigureRequest): string {
  validateFigure(request);
  const payload = JSON.stringify({ ...request, format: 'svg' });
  const code = [
    'import json, base64, importlib.metadata, sys',
    'from IPython.display import SVG, display',
    "print('Python', sys.version)",
    "for package in ('numpy', 'scipy', 'matplotlib'): print(package, importlib.metadata.version(package))",
    FIGURE_ENGINE,
    `request = json.loads(${JSON.stringify(payload)})`,
    'result = render_figure(request)',
    "display(SVG(base64.b64decode(result['data'])))",
    "print(json.dumps({'summary': result['summary'], 'warnings': result['warnings']}, indent=2))",
    "for fmt in ('svg', 'png', 'pdf'):\n    request['format'] = fmt\n    output = render_figure(request)\n    with open('scientific-figure.'+fmt, 'wb') as file: file.write(base64.b64decode(output['data']))",
    "with open('figure-provenance.json', 'w', encoding='utf-8') as file: json.dump({'source': request['dataset']['source'], 'provenance': request['dataset'].get('provenance'), 'spec': request['spec']}, file, indent=2)",
  ];
  return JSON.stringify(
    {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
        language_info: { name: 'python' },
      },
      cells: [
        {
          id: 'information',
          cell_type: 'markdown',
          metadata: {},
          source: [
            '# Scientific Figure\n',
            'Exact figure specification and source data from Open Lecturer. NumPy, SciPy and Matplotlib are required. No external data upload is performed.\n',
            'Fit bands use a first-order covariance approximation with Student t critical values. Group confidence intervals assume independent observations.\n',
          ],
        },
        ...code.map((source, index) => ({
          id: `figure-${index}`,
          cell_type: 'code',
          metadata: {},
          execution_count: null as null,
          outputs: [] as unknown[],
          source: source.split('\n').map((line) => `${line}\n`),
        })),
      ],
    },
    null,
    2
  );
}

function worker(
  request: ScientificFigureRequest,
  executable: string,
  prefix: string[]
): Promise<ScientificFigureResult> {
  return new Promise((resolve, reject) => {
    const program =
      FIGURE_ENGINE +
      String.raw`
import sys
try:
    request=__request
    print(json.dumps(render_figure(request), allow_nan=False))
except Exception as error:
    message=str(error)
    print(json.dumps({'error':message if message.startswith('FIGURE_') and message.replace('_','').isalnum() else 'FIGURE_COMPUTATION_FAILED'}))
`;
    const bootstrap =
      "import json,sys; packet=json.load(sys.stdin); exec(packet['program'], {'__request':packet['request']})";
    const child = spawn(executable, [...prefix, '-I', '-X', 'utf8', '-c', bootstrap], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, OPENBLAS_NUM_THREADS: '1', OMP_NUM_THREADS: '1' },
    });
    const buffers: Buffer[] = [];
    let size = 0;
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('FIGURE_TIMEOUT'));
    }, 90000);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.stdin.on('error', () => undefined);
    child.stdout.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > 64 * 1024 ** 2) {
        child.kill();
        reject(new Error('FIGURE_OUTPUT_LIMIT'));
      } else buffers.push(chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < 8192) stderr += chunk.toString();
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(
          new Error(
            stderr.includes('ModuleNotFoundError') ? 'FIGURE_DEPENDENCIES_REQUIRED' : 'FIGURE_COMPUTATION_FAILED'
          )
        );
        return;
      }
      try {
        const result = JSON.parse(Buffer.concat(buffers).toString('utf8')) as ScientificFigureResult & {
          error?: string;
        };
        if (result.error) reject(new Error(result.error));
        else resolve(result);
      } catch {
        reject(new Error('FIGURE_COMPUTATION_FAILED'));
      }
    });
    child.stdin.end(JSON.stringify({ program, request }));
  });
}

/** Execute only the fixed renderer; user expressions are restricted by a Python AST allowlist. */
export async function renderScientificFigure(request: ScientificFigureRequest): Promise<ScientificFigureResult> {
  validateFigure(request);
  if (request.format === 'ipynb')
    return {
      data: Buffer.from(createFigureNotebook(request)).toString('base64'),
      mime: 'application/x-ipynb+json',
      summary: [],
      warnings: [],
    };
  if (activeRenders >= 2) throw new Error('FIGURE_BUSY');
  activeRenders++;
  try {
    const candidates: [string, string[]][] = process.env.OPEN_LECTURER_PYTHON
      ? [[process.env.OPEN_LECTURER_PYTHON, []]]
      : process.platform === 'win32'
        ? [
            ['python', []],
            ['py', ['-3']],
          ]
        : [
            ['python3', []],
            ['python', []],
          ];
    for (const [executable, prefix] of candidates) {
      try {
        return await worker(request, executable, prefix);
      } catch (error) {
        if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
      }
    }
    throw new Error('FIGURE_PYTHON_REQUIRED');
  } finally {
    activeRenders--;
  }
}
