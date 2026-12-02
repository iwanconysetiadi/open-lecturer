import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { createFigureNotebook, renderScientificFigure, validateFigure } from '@process/services/studio/figure';
import { FIGURE_ENGINE } from '@process/services/studio/figureEngine';
import {
  arrangePanels,
  defaultFigureSpec,
  FIGURE_GROUPS,
  getFigureContext,
} from '@renderer/pages/visualization/components/figure/figureCatalog';
import { SAMPLE_DATASET } from '@renderer/pages/visualization/dataUtils';
import type { ScientificFigureRequest } from '@/common/adapter/ipcBridge';

const request = (): ScientificFigureRequest => ({
  dataset: SAMPLE_DATASET,
  spec: defaultFigureSpec('day', ['control', 'treatment']),
  format: 'svg',
});

describe('Scientific figure document validation', () => {
  it('keeps image pixels out of assistant text while preserving calibration metadata', () => {
    const spec = request().spec;
    spec.image = {
      data: 'secret-pixel-main',
      name: 'microscopy.png',
      pixelSize: 0.5,
      unit: 'um',
      scaleBar: 10,
      threshold: -1,
      roi: [],
      profile: [0, 0, 1, 0],
      channels: [0, 1, 2],
      layers: [{ name: 'channel.png', data: 'secret-pixel-layer' }],
    };
    const context = getFigureContext(spec);
    expect(JSON.stringify(context)).not.toContain('secret-pixel');
    expect(context.image).toMatchObject({ name: 'microscopy.png', pixelSize: 0.5, layers: [{ name: 'channel.png' }] });
    expect(spec.image.data).toBe('secret-pixel-main');
  });
  it('rejects unbounded image exports', () => {
    const value = request();
    value.spec.widthMm = 600;
    value.spec.heightMm = 600;
    value.spec.dpi = 600;
    expect(() => validateFigure(value)).toThrow('FIGURE_EXPORT_SIZE');
  });
  it('rejects non-finite settings before spawning a worker', () => {
    const value = request();
    value.spec.confidence = Number.NaN;
    expect(() => validateFigure(value)).toThrow('FIGURE_INVALID_SPEC');
  });
  it('rejects invalid columns at the process boundary', () => {
    const value = request();
    value.spec.panels[0].ys = ['not-a-column'];
    expect(() => validateFigure(value)).toThrow('FIGURE_INVALID_SPEC');
  });
  it('rejects non-PNG image payloads', () => {
    const value = request();
    value.spec.image = {
      data: 'file:///private',
      name: 'private',
      pixelSize: 1,
      unit: 'px',
      scaleBar: 0,
      threshold: -1,
      roi: [0, 0, 1, 1],
      profile: [0, 0, 1, 0],
      channels: [0, 1, 2],
    };
    expect(() => validateFigure(value)).toThrow('FIGURE_INVALID_SPEC');
  });
  it('keeps panel variable mappings independent while arranging a grid', () => {
    const panel = request().spec.panels[0];
    const arranged = arrangePanels([panel, { ...panel, ys: ['control'] }], 1, 2);
    expect(arranged[1]).toMatchObject({ row: 0, column: 1, ys: ['control'] });
    expect(panel.column).toBe(0);
  });
  it('exports the exact specification and source data without eval of user Python', () => {
    const value = request();
    value.spec.panels[0].kind = 'violinPoints';
    const notebook = JSON.parse(createFigureNotebook(value));
    expect(notebook.nbformat).toBe(4);
    const source = notebook.cells.flatMap((cell: { source: string[] }) => cell.source).join('');
    expect(source).toContain('violinPoints');
    expect(source).toContain('FIRST_ORDER_INDEPENDENT_UNCERTAINTY_PROPAGATION');
  });
});

const python = process.env.OPEN_LECTURER_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const hasPython =
  spawnSync(python, ['-I', '-c', 'import numpy,scipy,matplotlib'], { windowsHide: true, timeout: 20000 }).status === 0;

describe.runIf(hasPython)('Scientific figure computation with installed Python', () => {
  it('supports textual labels in confusion matrices', async () => {
    const value = request();
    value.spec.panels[0].kind = 'confusionMatrix';
    value.spec.panels[0].x = 'actual';
    value.spec.panels[0].ys = ['predicted'];
    value.dataset = {
      name: 'Classes',
      source: 'classes.csv',
      columns: ['actual', 'predicted'],
      rows: [
        { actual: 'Human', predicted: 'Human' },
        { actual: 'Mouse', predicted: 'Human' },
        { actual: 'Mouse', predicted: 'Mouse' },
      ],
    };
    const result = await renderScientificFigure(value);
    expect(Buffer.from(result.data, 'base64').toString()).toContain('Mouse');
  }, 30000);

  it('does not silently reinterpret an SE column as SD for another SE conversion', async () => {
    const value = request();
    value.spec.panels[0].ys = ['control'];
    value.spec.uncertainty = 'se';
    value.dataset = {
      ...value.dataset,
      columns: [...value.dataset.columns, 'control_se'],
      rows: value.dataset.rows.map((row) => ({ ...row, control_se: '.1' })),
    };
    await expect(renderScientificFigure(value)).rejects.toThrow('FIGURE_SELECT_UNCERTAINTY');
  }, 30000);
  it('preserves Unicode variable names through the native worker', async () => {
    const value = request();
    value.spec.panels[0].x = '温度 (°C)';
    value.spec.panels[0].ys = ['Sinyal (μm)'];
    value.dataset = {
      name: 'Unicode',
      source: 'unicode.csv',
      columns: ['温度 (°C)', 'Sinyal (μm)'],
      rows: [
        { '温度 (°C)': '1', 'Sinyal (μm)': '2' },
        { '温度 (°C)': '2', 'Sinyal (μm)': '4' },
      ],
    };
    const result = await renderScientificFigure(value);
    expect(Buffer.from(result.data, 'base64').toString()).toContain('Sinyal (μm)');
  }, 30000);
  it('renders image data in inset zooms instead of an empty scatter placeholder', () => {
    const script =
      FIGURE_ENGINE +
      String.raw`
buffer=io.BytesIO(); plt.imsave(buffer,np.arange(256).reshape(16,16),cmap='viridis',format='png')
spec=__spec
spec['image']={'data':'data:image/png;base64,'+base64.b64encode(buffer.getvalue()).decode(),'name':'test.png','pixelSize':1,'unit':'px','scaleBar':0,'threshold':-1,'roi':[],'profile':[0,0,15,0],'channels':[0,1,2]}
spec['annotations']=[{'kind':'inset','text':'','x':2,'y':2,'x2':8,'y2':8}]
figure,axis=plt.subplots(); panel=dict(spec['panels'][0],kind='image'); draw_image(axis,spec,'image'); annotations(axis,spec,0,{},panel)
print(json.dumps({'images':len(axis.child_axes[0].images)}))
`;
    const result = spawnSync(
      python,
      ['-I', '-c', "import json,sys; p=json.load(sys.stdin); exec(p['script'],{'__spec':p['spec']})"],
      {
        input: JSON.stringify({ script, spec: request().spec }),
        windowsHide: true,
        timeout: 30000,
        maxBuffer: 1024 ** 2,
      }
    );
    expect(result.status, result.stderr.toString()).toBe(0);
    expect(JSON.parse(result.stdout.toString())).toEqual({ images: 1 });
  }, 35000);
  it('renders vector fields from X, Y, U and V without requiring Z', async () => {
    const value = request();
    value.spec.panels[0].kind = 'quiver';
    value.spec.panels[0].ys = ['control'];
    value.spec.uColumn = 'u';
    value.spec.vColumn = 'v';
    value.dataset = {
      ...value.dataset,
      columns: [...value.dataset.columns, 'u', 'v'],
      rows: value.dataset.rows.map((row) => ({ ...row, u: '1', v: '.5' })),
    };
    await expect(renderScientificFigure(value)).resolves.toMatchObject({ mime: 'image/svg+xml' });
  }, 30000);

  it('labels parametric geometry independently from the dataset variables', async () => {
    const value = request();
    value.spec.panels[0].kind = 'parametricSurface';
    const result = await renderScientificFigure(value);
    const svg = Buffer.from(result.data, 'base64').toString();
    expect(svg).toContain('>X(u, v)</text>');
    expect(svg).toContain('>Z(u, v)</text>');
  }, 30000);
  it('preserves category names in a grouped bar plot', async () => {
    const value = request();
    value.spec.panels[0].kind = 'bar';
    value.spec.panels[0].x = 'category';
    value.dataset = {
      ...value.dataset,
      columns: [...value.dataset.columns, 'category'],
      rows: value.dataset.rows
        .slice(0, 3)
        .map((row, index) => ({ ...row, category: ['Reference', 'Treatment A', 'Treatment B'][index] })),
    };
    const result = await renderScientificFigure(value);
    expect(Buffer.from(result.data, 'base64').toString()).toContain('Treatment A');
  }, 30000);

  it('uses actual image ROI pixels as a distribution source', () => {
    const script =
      FIGURE_ENGINE +
      String.raw`
buffer=io.BytesIO(); plt.imsave(buffer,np.ones((16,16))*.5,cmap='gray',vmin=0,vmax=1,format='png')
spec=__spec
spec['image']={'data':'data:image/png;base64,'+base64.b64encode(buffer.getvalue()).decode(),'name':'roi-test.png','pixelSize':2,'unit':'um','scaleBar':0,'threshold':-1,'roi':[2,2,4,5],'profile':[0,0,15,0],'channels':[0,1,2]}
panel=dict(spec['panels'][0],kind='histogram',source='imagePixels')
derived,mapping=image_source({},panel,spec)
print(json.dumps({'rows':len(derived['rows']),'columns':derived['columns'],'first':derived['rows'][0]['Intensity']}))
`;
    const result = spawnSync(
      python,
      ['-I', '-c', "import json,sys; p=json.load(sys.stdin); exec(p['script'],{'__spec':p['spec']})"],
      {
        input: JSON.stringify({ script, spec: request().spec }),
        windowsHide: true,
        timeout: 30000,
        maxBuffer: 1024 ** 2,
      }
    );
    expect(result.status, result.stderr.toString()).toBe(0);
    expect(JSON.parse(result.stdout.toString())).toMatchObject({ rows: 20, columns: ['Pixel index', 'Intensity'] });
  }, 35000);
  it('recovers each fitting family from known curves', () => {
    const program =
      FIGURE_ENGINE +
      String.raw`
x=np.linspace(.1,4,100)
curves={
 'linear':2*x+1, 'polynomial':.5*x*x+2*x+1, 'exponential':2*np.exp(.3*x)+1,
 'power':2*x**1.3, 'logarithmic':2*np.log(x)+1,
 'logistic':1+3/(1+np.exp(-2*(x-2))), 'gaussian':1+3*np.exp(-.5*((x-2)/.5)**2),
 'lorentzian':1+3/(1+((x-2)/.5)**2),
 'multiPeak':1+3*np.exp(-.5*((x-1)/.2)**2)+2*np.exp(-.5*((x-3)/.3)**2), 'custom':2*x+1}
failures=[]
for model,y in curves.items():
    spec=dict(__spec,model=model,initialParameters=[1,0] if model=='custom' else [])
    try:
        fit=model_fit(x,y,spec)
        if fit[-1]['rSquared']<.9999: failures.append(model)
    except Exception as error: failures.append(model+': '+str(error))
print(json.dumps(failures))
`;
    const result = spawnSync(
      python,
      ['-I', '-c', "import sys,json; p=json.load(sys.stdin); exec(p['script'],{'__spec':p['spec']})"],
      {
        input: JSON.stringify({ script: program, spec: request().spec }),
        windowsHide: true,
        timeout: 30000,
        maxBuffer: 1024 ** 2,
        env: { ...process.env, OPENBLAS_NUM_THREADS: '1' },
      }
    );
    expect(result.status, result.stderr.toString()).toBe(0);
    expect(JSON.parse(result.stdout.toString())).toEqual([]);
  }, 35000);
  it('renders every catalog plot using valid scientific inputs', () => {
    const source = String.raw`
import sys
packet=json.load(sys.stdin)
base=packet['spec']; failures=[]; rendered=[]
columns=['x','y','z','u','v','group','event','error']
rows=[{'x':str(i/10+0.1),'y':str(2+i/20+0.2*np.sin(i/5)),'z':str(np.cos(i/4)),'u':'1','v':'0.5','group':str(i%3),'event':str(i%2),'error':'0.1'} for i in range(256)]
data={'name':'validation','source':'synthetic-test-fixture','columns':columns,'rows':rows}
for kind in packet['kinds']:
    spec=json.loads(json.dumps(base)); spec['dpi']=72
    panel=spec['panels'][0]; panel.update(kind=kind,x='x',ys=['y'],z='z')
    spec.update(uColumn='u',vColumn='v',eventColumn='event',yError='error',segmentSize=32)
    current=json.loads(json.dumps(data))
    if kind=='errorBar': spec['uncertainty']='columns'
    if kind in ('crossCorrelation','ternary','pair','correlation','correlationHeatmap','waterfall','multiChannel'): panel['ys']=['y','z']
    if kind in ('heatmap','contour','filledContour','surface','wireframe','contour3d','parametricSurface','quiver','streamline','densityMap'):
        current['rows']=[dict(r,x=str(i%16),y=str(i//16),z=str(np.sin(i%16/3)+np.cos(i//16/3))) for i,r in enumerate(current['rows'])]
    if kind=='phaseDiagram': panel['group']='group'
    if kind=='ternary':
        for row in current['rows']: row['z']=str(abs(float(row['z']))+.1)
    if kind in ('roc','precisionRecall','calibration','confusionMatrix'):
        for i,row in enumerate(current['rows']): row['x']=str(i%2); row['y']=str((i%2)*.7+.1+(i%7)/100 if kind!='confusionMatrix' else i%3==0 or i%2)
        if kind=='confusionMatrix':
            for i,row in enumerate(current['rows']): row['y']=str(int(i%3==0 or i%2))
    if kind in ('image','imageProfile'):
        buffer=io.BytesIO(); plt.imsave(buffer,np.arange(256).reshape(16,16),cmap='viridis',format='png')
        spec['image']={'data':'data:image/png;base64,'+base64.b64encode(buffer.getvalue()).decode(),'name':'test.png','pixelSize':1,'unit':'px','scaleBar':3,'threshold':.5,'roi':[1,1,5,5],'profile':[0,0,15,15],'channels':[0,1,2]}
    try:
        result=render_figure({'dataset':current,'spec':spec,'format':'svg'})
        require(b'<svg' in base64.b64decode(result['data']))
        rendered.append(kind)
    except Exception as error: failures.append({'kind':kind,'error':str(error)})
print(json.dumps({'failures':failures,'rendered':rendered}))
`;
    const script = FIGURE_ENGINE + source;
    const kinds = Object.values(FIGURE_GROUPS).flat();
    const result = spawnSync(
      python,
      [
        '-I',
        '-c',
        "import json,sys; p=json.load(sys.stdin); exec(p['script'],{'json':json,'__name__':'__main__','__packet':p})",
      ],
      {
        input: JSON.stringify({
          script: script.replace('packet=json.load(sys.stdin)', 'packet=__packet'),
          kinds,
          spec: request().spec,
        }),
        windowsHide: true,
        timeout: 180000,
        maxBuffer: 8 * 1024 ** 2,
        env: { ...process.env, OPENBLAS_NUM_THREADS: '1' },
      }
    );
    expect(result.stderr.toString(), `Python exit ${result.status}`).not.toContain('Traceback');
    const output = JSON.parse(result.stdout.toString());
    expect(output.failures).toEqual([]);
    expect(output.rendered.length).toBe(kinds.length);
  }, 190000);

  it('returns actual linear model parameters and exports real PDF bytes', async () => {
    const value = request();
    value.spec.panels[0].kind = 'fit';
    value.spec.panels[0].ys = ['control'];
    value.spec.confidenceBand = true;
    value.spec.predictionBand = true;
    value.spec.residualPanel = true;
    value.format = 'pdf';
    const result = await renderScientificFigure(value);
    expect(Buffer.from(result.data, 'base64').subarray(0, 4).toString()).toBe('%PDF');
    expect(result.summary[0]).toMatchObject({ model: 'linear', n: 12 });
    expect((result.summary[0].parameters as number[])[0]).toBeCloseTo(0.2124, 2);
  }, 30000);

  it('rejects overlapping panels without producing a misleading preview', async () => {
    const value = request();
    value.spec.panels.push({ ...value.spec.panels[0] });
    await expect(renderScientificFigure(value)).rejects.toThrow('FIGURE_OVERLAPPING_PANELS');
  }, 30000);

  it('rejects Python attribute access in custom equations', async () => {
    const value = request();
    value.spec.panels[0].kind = 'fit';
    value.spec.model = 'custom';
    value.spec.initialParameters = [1];
    value.spec.equation = 'x.__class__';
    await expect(renderScientificFigure(value)).rejects.toThrow('FIGURE_INVALID_EQUATION');
  }, 30000);

  it('rejects irregular sampling rather than inventing a frequency axis', async () => {
    const value = request();
    value.spec.panels[0].kind = 'fft';
    value.dataset = {
      ...SAMPLE_DATASET,
      rows: SAMPLE_DATASET.rows.map((row, index) => ({ ...row, day: String(index * index) })),
    };
    await expect(renderScientificFigure(value)).rejects.toThrow('FIGURE_UNEVEN_SAMPLING');
  }, 30000);
});
