import React, { useState } from 'react';
import { Alert, Button, Checkbox, Message, Modal } from '@arco-design/web-react';
import { Download, Upload } from '@icon-park/react';
import { useTranslation } from 'react-i18next';
import { ipcBridge } from '@/common';
import type { ScientificFigureSpec, StudioResultSelection } from '@/common/adapter/ipcBridge';
import { createAnalysisNotebook, downloadArtifact, type ComputeRuntime, type NotebookAnalysis } from './notebook';

type ComputePanelProps = { analysis: NotebookAnalysis; runtime: ComputeRuntime; figureSpec?: ScientificFigureSpec };

const RUNTIME_URLS = { colab: 'https://colab.research.google.com/', kaggle: 'https://www.kaggle.com/code' } as const;

const ComputePanel: React.FC<ComputePanelProps> = ({ analysis, runtime, figureSpec }) => {
  const { t } = useTranslation();
  const [handoff, setHandoff] = useState(false);
  const [selection, setSelection] = useState<StudioResultSelection | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [saveToDrive, setSaveToDrive] = useState(false);
  const cloud = runtime === 'colab' || runtime === 'kaggle';
  const fileName = `${analysis.dataset.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'analysis'}.ipynb`;
  const reportError = (error: unknown) =>
    Message.error(
      t(
        error instanceof Error && ['INVALID_VARIABLE_SELECTION', 'EMPTY_DATASET'].includes(error.message)
          ? 'common.visualization.compute.selectVariables'
          : 'common.visualization.compute.failed'
      )
    );

  const buildNotebook = async () => {
    if (!figureSpec) return createAnalysisNotebook({ ...analysis, saveToDrive }, runtime);
    const response = await ipcBridge.scientificStudio.renderFigure.invoke({
      dataset: analysis.dataset,
      spec: figureSpec,
      format: 'ipynb',
    });
    const bytes = Uint8Array.from(atob(response.data), (letter) => letter.charCodeAt(0));
    const figureNotebook = JSON.parse(new TextDecoder().decode(bytes)) as ReturnType<typeof createAnalysisNotebook>;
    const notebook = createAnalysisNotebook({ ...analysis, saveToDrive }, runtime);
    const engine = figureNotebook.cells
      .find((cell) => cell.source.join('').includes('def render_figure('))
      ?.source.join('');
    const request = figureNotebook.cells
      .find((cell) => cell.source.join('').startsWith('request = json.loads('))
      ?.source.join('');
    if (!engine || !request) throw new Error('INVALID_FIGURE_NOTEBOOK');
    for (const cell of notebook.cells) {
      let source = cell.source.join('');
      if (cell.id === 'code-0')
        source +=
          '\nanalysis["dependencies"].append("scipy")\nanalysis["scientificFigure"] = json.loads(' +
          JSON.stringify(JSON.stringify(figureSpec)) +
          ')\n';
      if (cell.id === 'code-6')
        source = '# Selected inferential tests are computed by the shared scientific renderer below.\n';
      if (cell.id === 'code-7')
        source =
          engine +
          '\n' +
          request +
          '\nresult = render_figure(request)\nfits = {str(i): item for i, item in enumerate(result["summary"])}\ndisplay(result["summary"])\ndisplay(result["warnings"])\n';
      if (cell.id === 'code-8') source = 'diagnostics = pd.DataFrame(result["summary"])\ndisplay(diagnostics)\n';
      if (cell.id === 'code-9')
        source = 'from IPython.display import SVG\ndisplay(SVG(base64.b64decode(result["data"])))\n';
      if (cell.id === 'code-10')
        source = source
          .replace(
            'fig.savefig(output_dir / "figure.svg", bbox_inches="tight")',
            '(output_dir / "figure.svg").write_bytes(base64.b64decode(result["data"]))'
          )
          .replace(
            'fig.savefig(output_dir / "figure.png", dpi=300, bbox_inches="tight")',
            'request["format"] = "png"\n(output_dir / "figure.png").write_bytes(base64.b64decode(render_figure(request)["data"]))\nrequest["format"] = "pdf"\n(output_dir / "figure.pdf").write_bytes(base64.b64decode(render_figure(request)["data"]))'
          )
          .replace(
            '"figure.svg", "figure.png", "requirements.txt"',
            '"figure.svg", "figure.png", "figure.pdf", "requirements.txt"'
          );
      cell.source = source.split('\n').map((line) => `${line}\n`);
    }
    return notebook;
  };

  const exportNotebook = async (script = false) => {
    try {
      const notebook = await buildNotebook();
      if (script) {
        downloadArtifact(
          fileName.replace(/\.ipynb$/, '.py'),
          notebook.cells
            .map((cell) =>
              cell.cell_type === 'code' ? cell.source.join('') : cell.source.map((line) => '# ' + line).join('')
            )
            .join('\n\n'),
          'text/x-python'
        );
      } else downloadArtifact(fileName, JSON.stringify(notebook, null, 2), 'application/x-ipynb+json');
      return true;
    } catch {
      Message.error(t('common.visualization.compute.selectVariables'));
      return false;
    }
  };

  const selectResults = async () => {
    setBusy(true);
    try {
      setSelection(await ipcBridge.scientificStudio.selectResults.invoke());
    } catch (error) {
      reportError(error);
    } finally {
      setBusy(false);
    }
  };

  const importResults = async () => {
    if (!selection) return;
    setBusy(true);
    try {
      const imported = await ipcBridge.scientificStudio.importResults.invoke({ token: selection.token, runtime });
      if (imported) {
        setReceipt(imported.directory);
        setSelection(null);
        Message.success(t('common.visualization.compute.imported', { count: imported.files.length }));
      }
    } catch (error) {
      reportError(error);
    } finally {
      setBusy(false);
    }
  };

  const saveAnalysis = async () => {
    setBusy(true);
    try {
      const notebook = await buildNotebook();
      const directory = await ipcBridge.scientificStudio.saveAnalysis.invoke({
        name: fileName,
        notebook: JSON.stringify(notebook, null, 2),
      });
      if (directory) setReceipt(directory);
    } catch (error) {
      reportError(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className='flex min-w-0 flex-col gap-14px rounded-12px border border-border-2 bg-fill-1 p-18px'>
      <div className='flex flex-wrap items-start justify-between gap-12px'>
        <div>
          <h2 className='m-0 text-15px font-600 text-t-primary'>{t('common.visualization.compute.title')}</h2>
          <p className='mb-0 mt-5px max-w-760px text-12px leading-18px text-t-secondary'>
            {t('common.visualization.compute.description')}
          </p>
        </div>
        <span className='rounded-6px bg-fill-2 px-8px py-4px text-12px text-t-primary'>
          {t(`common.visualization.compute.runtimes.${runtime}`)}
        </span>
      </div>
      <div className='flex flex-wrap gap-x-24px gap-y-6px border-y border-border-2 py-10px text-12px text-t-secondary'>
        <span>{analysis.dataset.name}</span>
        <span>
          {t('common.visualization.analysis.notebookDataset', {
            rows: analysis.dataset.rows.length,
            columns: analysis.dataset.columns.length,
          })}
        </span>
        <span>{t('common.visualization.analysis.notebookSteps', { count: analysis.operations.length })}</span>
        <span>numpy · pandas · matplotlib</span>
      </div>
      <p className='m-0 text-12px leading-20px text-t-secondary'>{t(`common.visualization.compute.help.${runtime}`)}</p>
      {runtime === 'colab' ? (
        <Checkbox checked={saveToDrive} onChange={setSaveToDrive}>
          <span className='text-12px text-t-secondary'>{t('common.visualization.compute.saveToDrive')}</span>
        </Checkbox>
      ) : null}
      <div className='flex flex-wrap gap-8px'>
        {cloud ? (
          <Button type='primary' onClick={() => setHandoff(true)}>
            {t(
              runtime === 'colab' ? 'common.visualization.compute.openColab' : 'common.visualization.compute.openKaggle'
            )}
          </Button>
        ) : null}
        <Button icon={<Download />} onClick={() => exportNotebook()}>
          {t('common.visualization.analysis.exportNotebook')}
        </Button>
        <Button loading={busy} onClick={() => void saveAnalysis()}>
          {t('common.visualization.compute.saveAnalysis')}
        </Button>
        {runtime === 'local' ? (
          <Button icon={<Download />} onClick={() => exportNotebook(true)}>
            {t('common.visualization.compute.exportPython')}
          </Button>
        ) : null}
        <Button icon={<Upload />} loading={busy} onClick={() => void selectResults()}>
          {t('common.visualization.compute.importResults')}
        </Button>
      </div>
      <p className='m-0 text-11px leading-18px text-t-tertiary'>{t('common.visualization.compute.returnHelp')}</p>
      {receipt ? (
        <Alert
          type='success'
          content={
            <span>
              {t('common.visualization.compute.savedTo')} <span className='break-all'>{receipt}</span>
            </span>
          }
        />
      ) : null}
      <Modal
        title={t('common.visualization.compute.handoffTitle')}
        visible={handoff}
        onCancel={() => setHandoff(false)}
        okText={t('common.visualization.compute.downloadAndOpen')}
        onOk={async () => {
          if (!cloud || !(await exportNotebook())) return;
          try {
            await ipcBridge.shell.openExternal.invoke(RUNTIME_URLS[runtime]);
            setHandoff(false);
          } catch (error) {
            reportError(error);
          }
        }}
      >
        <p className='text-13px leading-22px text-t-primary'>
          {t('common.visualization.compute.handoffDescription', {
            file: fileName,
            rows: analysis.dataset.rows.length,
            runtime: t(`common.visualization.compute.runtimes.${runtime}`),
          })}
        </p>
        <ol className='pl-20px text-13px leading-24px text-t-secondary'>
          <li>{t('common.visualization.compute.handoffUpload', { file: fileName })}</li>
          <li>{t('common.visualization.compute.handoffRun')}</li>
          <li>{t('common.visualization.compute.handoffReturn')}</li>
        </ol>
        <Alert type='info' content={t('common.visualization.compute.cloudDisclosure')} />
      </Modal>
      <Modal
        title={t('common.visualization.compute.importResults')}
        visible={Boolean(selection)}
        onCancel={() => setSelection(null)}
        confirmLoading={busy}
        okText={t('common.visualization.compute.addToProject')}
        onOk={() => void importResults()}
      >
        <p className='text-12px text-t-secondary'>{t('common.visualization.compute.resultSelectionHelp')}</p>
        <ul className='max-h-240px overflow-auto pl-20px text-12px leading-24px text-t-primary'>
          {selection?.files.map((file) => (
            <li key={file.name}>
              {file.name} <span className='text-t-tertiary'>({Math.ceil(file.size / 1024)} KB)</span>
            </li>
          ))}
        </ul>
        <Alert
          type={selection?.provenance ? 'success' : 'warning'}
          content={t(
            selection?.provenance
              ? 'common.visualization.compute.provenanceFound'
              : 'common.visualization.compute.provenanceMissing'
          )}
        />
      </Modal>
    </section>
  );
};

export default ComputePanel;
