import { Message } from '@arco-design/web-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ipcBridge } from '@/common';
import ComputePanel from './ComputePanel';
import KaggleBrowser from './KaggleBrowser';
import AssistantPanel from './components/AssistantPanel';
import CommandPalette, { type CommandItem } from './components/CommandPalette';
import LineageDialog from './components/LineageDialog';
import ProjectRail from './components/ProjectRail';
import StatusBar from './components/StatusBar';
import StudioHeader from './components/shell/StudioHeader';
import type { StudioTab } from './components/shell/WorkspaceTabs';
import WorkspaceTabs from './components/shell/WorkspaceTabs';
import FitWorkspace from './components/analysis/FitWorkspace';
import SignalWorkspace from './components/analysis/SignalWorkspace';
import StatisticsWorkspace from './components/analysis/StatisticsWorkspace';
import ScientificFigure from './components/figure/ScientificFigure';
import { defaultFigureSpec, getFigureContext } from './components/figure/figureCatalog';
import type { ScientificFigureSpec } from '@/common/adapter/ipcBridge';
import DataWorkspace from './components/workspaces/DataWorkspace';
import ExploreWorkspace from './components/workspaces/ExploreWorkspace';
import ReportWorkspace from './components/workspaces/ReportWorkspace';
import {
  addMovingAverage,
  fitLinear,
  getColumnStatistics,
  getMissingValueCount,
  getNumericColumns,
  parseDelimitedText,
  parseJsonRecords,
  removeDuplicateRows,
  SAMPLE_DATASET,
  type DataOperation,
  type LinearFit,
  type PlotKind,
  type ScientificDataset,
} from './dataUtils';
import type { ComputeRuntime } from './notebook';
import { getStudioState, setStudioState } from './studioStore';
import { getSelectedStudioProjectId, persistStudioState } from './studioPersistence';
import styles from './ScientificDataStudio.module.css';

const PAGE_SIZE = 25;
const UNCERTAINTY_SUFFIXES = ['_sd', '_se', '_err', ' SD', ' SE'];

function uncertaintyColumnFor(columns: string[], column: string): string | undefined {
  return columns.find((candidate) => UNCERTAINTY_SUFFIXES.some((suffix) => candidate === `${column}${suffix}`));
}

function fileStem(name: string, fallback: string): string {
  return name.replace(/[^\w-]+/g, '-').toLowerCase() || fallback;
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

const ScientificDataStudio: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const initialStudio = getStudioState();
  const [dataset, setDataset] = useState<ScientificDataset>(initialStudio.dataset);
  const [xColumn, setXColumn] = useState(initialStudio.xColumn);
  const [yColumns, setYColumns] = useState(initialStudio.yColumns);
  const [plotKind, setPlotKind] = useState<PlotKind>(initialStudio.plotKind);
  const [showUncertainty, setShowUncertainty] = useState(initialStudio.showUncertainty);
  const [showFit, setShowFit] = useState(initialStudio.showFit);
  const [dataPage, setDataPage] = useState(1);
  const [activeTab, setActiveTab] = useState<StudioTab>('figure');
  const [runtime, setRuntime] = useState<ComputeRuntime>('local');
  const [kaggleVisible, setKaggleVisible] = useState(false);
  const [operations, setOperations] = useState<DataOperation[]>(initialStudio.operations);
  const [selectedColumn, setSelectedColumn] = useState('day');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [lineageOpen, setLineageOpen] = useState(false);
  const undoStack = useRef<ScientificDataset[]>([]);
  const sourceDataset = useRef<ScientificDataset>(initialStudio.sourceDataset);
  const [isImporting, setIsImporting] = useState(false);
  const [figureSpec, setFigureSpec] = useState<ScientificFigureSpec>(initialStudio.figureSpec);

  // Mirror the studio state into the shared store so `/figure` and
  // `/visualization` stay in sync across route changes.
  useEffect(() => {
    setStudioState({ dataset, figureSpec, xColumn, yColumns, plotKind, showUncertainty, showFit, operations });
    persistStudioState(getSelectedStudioProjectId(), getStudioState());
  }, [dataset, figureSpec, xColumn, yColumns, plotKind, showUncertainty, showFit, operations]);

  const numericColumns = useMemo(() => getNumericColumns(dataset), [dataset]);
  const rowCount = dataset.rows.length;
  const missingCount = getMissingValueCount(dataset);
  const statistics = useMemo(
    () => numericColumns.map((column) => getColumnStatistics(dataset, column)),
    [dataset, numericColumns]
  );
  const fits = useMemo<Record<string, LinearFit | null>>(
    () => Object.fromEntries(yColumns.map((column) => [column, fitLinear(dataset, xColumn, column)])),
    [dataset, xColumn, yColumns]
  );

  useEffect(() => {
    if (dataset.columns.length && !dataset.columns.includes(selectedColumn)) {
      setSelectedColumn(dataset.columns[0]);
    }
  }, [dataset, selectedColumn]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const commitOperation = (next: ScientificDataset, label: string, detail: string, python: string) => {
    if (next === dataset) return;
    undoStack.current.push(dataset);
    setDataset(next);
    setDataPage(1);
    setOperations((current) => [...current, { label, detail, python, timestamp: new Date().toISOString() }]);
  };

  const undoOperation = () => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    setDataset(previous);
    setDataPage(1);
    setYColumns((current) => current.filter((column) => previous.columns.includes(column)));
    setOperations((current) => current.slice(0, -1));
  };

  const askAssistant = (focus?: string) => {
    const selectedColumns = [
      ...new Set([
        xColumn,
        ...yColumns,
        ...figureSpec.panels.flatMap((panel) => [panel.x, ...panel.ys, panel.z ?? '']),
      ]),
    ].filter((column) => dataset.columns.includes(column));
    const uncertaintyMappings = yColumns
      .map((column) => {
        const errorColumn = uncertaintyColumnFor(dataset.columns, column);
        return errorColumn ? `${column}: ${errorColumn}` : null;
      })
      .filter(Boolean);
    const numericSummary = selectedColumns.map((column) => {
      const values = dataset.rows
        .map((row) => row[column].trim())
        .filter((value) => value !== '')
        .map(Number)
        .filter(Number.isFinite);
      if (!values.length) return `${column}: no numeric values`;
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);
      return `${column}: n=${values.length}, mean=${mean.toPrecision(5)}, min=${min.toPrecision(5)}, max=${max.toPrecision(5)}`;
    });
    const fitSummary = showFit
      ? yColumns.map((column) => {
          const fit = fits[column];
          return fit
            ? `${column}: y=${fit.slope.toPrecision(5)}x + ${fit.intercept.toPrecision(5)}, R²=${fit.rSquared.toPrecision(5)}, n=${fit.n}`
            : `${column}: unavailable`;
        })
      : [];
    const sample = dataset.rows
      .slice(0, 30)
      .map((row) => selectedColumns.map((column) => row[column] ?? '').join('\t'));
    const omittedRows = dataset.rows.length - sample.length;
    const prompt = [
      `Help me analyze this scientific dataset in Open Lecturer Scientific Data Studio.`,
      focus ? `Researcher's request: ${focus}` : '',
      `Dataset: ${dataset.name} (source: ${dataset.source})`,
      `Shape: ${dataset.rows.length} rows x ${dataset.columns.length} columns; missing cells: ${missingCount}.`,
      `All columns: ${dataset.columns.join(', ')}`,
      `Current scientific figure specification: ${JSON.stringify(getFigureContext(figureSpec))}.`,
      figureSpec.image
        ? 'Image pixels are not attached to this prompt. Ask to inspect the original image before making claims about its contents.'
        : '',
      `Available uncertainty columns: ${uncertaintyMappings.join(', ') || 'none detected'}.`,
      fitSummary.length ? `Current exploratory linear fits (not an inferential test): ${fitSummary.join('; ')}` : '',
      `Numeric summary for selected variables: ${numericSummary.join('; ') || 'none'}`,
      `Transformation history: ${operations.map((operation, index) => `${index + 1}. ${operation.label}: ${operation.detail}`).join('; ') || 'none'}`,
      `Selected data preview (tab-separated):\n${selectedColumns.join('\t')}\n${sample.join('\n')}`,
      omittedRows > 0
        ? `Note: ${omittedRows} additional rows are not included in this prompt. Ask me to provide or inspect them before making whole-dataset claims.`
        : '',
      t('common.visualization.assistantReviewPrompt'),
    ]
      .filter(Boolean)
      .join('\n\n');
    setAssistantOpen(false);
    void navigate('/guid', { state: { selectedAssistantId: 'scientific-plotting', prefillPrompt: prompt } });
  };

  const loadDataset = (imported: ScientificDataset) => {
    const numeric = getNumericColumns(imported);
    const nextX = numeric[0] || imported.columns[0] || '';
    setDataset(imported);
    setFigureSpec(
      defaultFigureSpec(
        nextX,
        numeric.filter((column) => column !== nextX && !/_(sd|se|err)$/i.test(column)).slice(0, 3)
      )
    );
    sourceDataset.current = imported;
    setStudioState({ sourceDataset: imported });
    setDataPage(1);
    setXColumn(nextX);
    setYColumns(numeric.filter((column) => column !== nextX && !/_(sd|se|err)$/i.test(column)).slice(0, 3));
    setShowUncertainty(true);
    setShowFit(false);
    setSelectedColumn(imported.columns[0] ?? '');
    setActiveTab('data');
    undoStack.current = [];
    setOperations([]);
  };

  const importCsv = async () => {
    try {
      const selected = await ipcBridge.dialog.showOpen.invoke({
        properties: ['openFile'],
        filters: [{ name: t('common.visualization.csvFiles'), extensions: ['csv', 'tsv', 'txt', 'json'] }],
      });
      const path = selected?.[0];
      if (!path) return;

      setIsImporting(true);
      const content = await ipcBridge.fs.readFile.invoke({ path });
      if (content == null) throw new Error(t('common.visualization.readFailed'));
      const imported = /\.json$/i.test(path)
        ? parseJsonRecords(content, t('common.visualization.csvNeedsRows'))
        : parseDelimitedText(content, /\.tsv$/i.test(path) ? '\t' : ',', t('common.visualization.csvNeedsRows'));
      const fileName = path.split(/[\\/]/).pop() || t('common.visualization.untitledDataset');
      imported.name = fileName.replace(/\.[^.]+$/, '');
      imported.source = fileName;

      imported.provenance = { platform: 'local', originalFileName: fileName, retrievedAt: new Date().toISOString() };
      const directory = path.replace(/[^\\/]+$/, '');
      for (const sidecar of ['dataset-provenance.json', 'provenance.json']) {
        try {
          const text = await ipcBridge.fs.readFile.invoke({ path: directory + sidecar });
          const metadata: unknown = text ? JSON.parse(text) : null;
          if (!metadata || typeof metadata !== 'object') continue;
          const details = metadata as Record<string, unknown>;
          const originalName =
            typeof details.originalFileName === 'string' ? details.originalFileName.split(/[\\/]/).pop() : null;
          if (
            (details.platform === 'kaggle' && originalName === fileName) ||
            (details.schema === 'open-lecturer.scientific-analysis/v1' &&
              Array.isArray(details.files) &&
              details.files.includes(fileName))
          ) {
            imported.provenance = details;
            break;
          }
        } catch {
          /* Local imports remain usable without a provenance sidecar. */
        }
      }
      loadDataset(imported);
    } catch (error) {
      Message.error(error instanceof Error ? error.message : t('common.visualization.importFailed'));
    } finally {
      setIsImporting(false);
    }
  };

  const resetSample = () => {
    setDataset(SAMPLE_DATASET);
    setFigureSpec(defaultFigureSpec('day', ['control', 'treatment']));
    sourceDataset.current = SAMPLE_DATASET;
    setStudioState({ sourceDataset: SAMPLE_DATASET });
    setDataPage(1);
    setXColumn('day');
    setYColumns(['control', 'treatment']);
    setPlotKind('line');
    setShowUncertainty(true);
    setShowFit(false);
    setSelectedColumn('day');
    setActiveTab('figure');
    undoStack.current = [];
    setOperations([]);
  };

  const exportSvg = async () => {
    try {
      const result = await ipcBridge.scientificStudio.renderFigure.invoke({ dataset, spec: figureSpec, format: 'svg' });
      const raw = atob(result.data);
      downloadBlob(
        new Blob([Uint8Array.from(raw, (letter) => letter.charCodeAt(0))], { type: result.mime }),
        `${fileStem(dataset.name, 'figure')}.svg`
      );
    } catch {
      Message.error(t('common.visualization.scientific.renderError'));
    }
  };

  const exportCsv = () => {
    const csv = [dataset.columns, ...dataset.rows.map((row) => dataset.columns.map((column) => row[column] ?? ''))]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');
    downloadBlob(
      new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }),
      `${fileStem(dataset.name, 'dataset')}.csv`
    );
  };

  const changeRuntime = (next: ComputeRuntime) => {
    setRuntime(next);
    if (next !== 'local') setActiveTab('notebook');
  };

  const openScientificFigure = (kind: string, statisticalTest?: ScientificFigureSpec['statisticalTest']) => {
    setFigureSpec((current) => ({
      ...current,
      statisticalTest: statisticalTest ?? 'none',
      panels: [{ ...current.panels[0], kind, x: xColumn, ys: yColumns, row: 0, column: 0, rowSpan: 1, columnSpan: 1 }],
      rows: 1,
      columns: 1,
    }));
    setActiveTab('figure');
  };

  const commands: CommandItem[] = [
    { id: 'import', label: t('common.visualization.command.import'), run: () => void importCsv() },
    { id: 'data', label: t('common.visualization.command.data'), run: () => setActiveTab('data') },
    { id: 'explore', label: t('common.visualization.command.explore'), run: () => setActiveTab('explore') },
    { id: 'statistics', label: t('common.visualization.command.statistics'), run: () => setActiveTab('statistics') },
    { id: 'fit', label: t('common.visualization.command.fit'), run: () => setActiveTab('fit') },
    { id: 'signal', label: t('common.visualization.command.signal'), run: () => setActiveTab('signal') },
    { id: 'figure', label: t('common.visualization.command.figure'), run: () => setActiveTab('figure') },
    { id: 'notebook', label: t('common.visualization.command.notebook'), run: () => setActiveTab('notebook') },
    { id: 'report', label: t('common.visualization.command.report'), run: () => setActiveTab('report') },
    {
      id: 'toggle-fit',
      label: t('common.visualization.command.toggleFit'),
      run: () => {
        setShowFit((current) => !current);
        openScientificFigure('fit');
      },
    },
    {
      id: 'export',
      label: t('common.visualization.command.exportSvg'),
      run: () => {
        if (activeTab === 'figure') {
          void exportSvg();
          return;
        }
        setActiveTab('figure');
        void exportSvg();
      },
    },
    { id: 'ask', label: t('common.visualization.command.askGita'), run: () => setAssistantOpen(true) },
  ];

  const showRail = activeTab === 'data' || activeTab === 'explore';

  const renderWorkspace = () => {
    switch (activeTab) {
      case 'data':
        return (
          <DataWorkspace
            dataset={dataset}
            numericColumns={numericColumns}
            statistics={statistics}
            selectedColumn={selectedColumn}
            xColumn={xColumn}
            yColumns={yColumns}
            operations={operations}
            dataPage={dataPage}
            pageSize={PAGE_SIZE}
            onPageChange={setDataPage}
            onSelectColumn={setSelectedColumn}
            onUndo={undoOperation}
            onExportCsv={exportCsv}
            onTab={setActiveTab}
            onViewLineage={() => setLineageOpen(true)}
          />
        );
      case 'explore':
        return (
          <ExploreWorkspace
            dataset={dataset}
            numericColumns={numericColumns}
            statistics={statistics}
            xColumn={xColumn}
            onOpenFigure={() => setActiveTab('figure')}
          />
        );
      case 'statistics':
        return <StatisticsWorkspace statistics={statistics} onFigure={openScientificFigure} />;
      case 'fit':
        return (
          <FitWorkspace
            xColumn={xColumn}
            yColumns={yColumns}
            fits={fits}
            onFigure={() => openScientificFigure('fit')}
          />
        );
      case 'signal':
        return (
          <SignalWorkspace
            onFigure={(kind) => openScientificFigure(kind)}
            dataset={dataset}
            yColumns={yColumns}
            operations={operations}
            onSmooth={(column) => {
              const windowSize = 3;
              const derivedColumn = `${column}_ma${windowSize}`;
              if (dataset.columns.includes(derivedColumn)) return;
              commitOperation(
                addMovingAverage(dataset, column, windowSize),
                t('common.visualization.analysis.movingAverage'),
                t('common.visualization.analysis.movingAverageDetail', { column, size: windowSize }),
                `df[${JSON.stringify(derivedColumn)}] = df[${JSON.stringify(column)}].rolling(window=${windowSize}, min_periods=1).mean()`
              );
              setYColumns((current) => [...current, derivedColumn]);
            }}
            onRemoveDuplicates={() => {
              const next = removeDuplicateRows(dataset);
              commitOperation(
                next,
                t('common.visualization.analysis.removeDuplicates'),
                t('common.visualization.analysis.rowsRemoved', {
                  count: dataset.rows.length - next.rows.length,
                }),
                'df = df.drop_duplicates().reset_index(drop=True)'
              );
            }}
          />
        );
      case 'notebook':
        return (
          <div className='min-h-0 flex-1 overflow-auto p-12px'>
            <ComputePanel
              runtime={runtime}
              figureSpec={figureSpec}
              analysis={{
                source: sourceDataset.current,
                dataset,
                operations,
                xColumn,
                yColumns,
                plotKind,
                showFit,
                showUncertainty,
              }}
            />
          </div>
        );
      case 'report':
        return (
          <ReportWorkspace
            dataset={dataset}
            statistics={statistics}
            xColumn={xColumn}
            yColumns={yColumns}
            plotKind={plotKind}
            showFit={showFit}
            showUncertainty={showUncertainty}
            fits={fits}
            operations={operations}
            runtime={runtime}
            onOpenFigure={() => setActiveTab('figure')}
            onOpenNotebook={() => setActiveTab('notebook')}
          />
        );
      case 'figure':
      default:
        return (
          <ScientificFigure
            dataset={dataset}
            spec={figureSpec}
            onChange={setFigureSpec}
            onAssistant={() => setAssistantOpen(true)}
          />
        );
    }
  };

  return (
    <main className={`${styles.studio} flex h-full min-h-0 w-full flex-col overflow-hidden bg-1`}>
      <StudioHeader
        datasetName={dataset.name}
        source={dataset.source}
        rowCount={rowCount}
        columnCount={dataset.columns.length}
        missingCount={missingCount}
        runtime={runtime}
        isImporting={isImporting}
        assistantOpen={assistantOpen}
        onRuntimeChange={changeRuntime}
        onUpload={() => void importCsv()}
        onKaggle={() => setKaggleVisible(true)}
        onSample={resetSample}
        onAskGita={() => setAssistantOpen((current) => !current)}
        onOpenCommand={() => setCommandOpen(true)}
      />
      <WorkspaceTabs activeTab={activeTab} onChange={setActiveTab} />

      <div className='flex min-h-0 flex-1'>
        {showRail ? (
          <ProjectRail
            dataset={dataset}
            numericColumns={numericColumns}
            selectedColumn={selectedColumn}
            activeTab={activeTab}
            fitActive={showFit}
            plotKind={plotKind}
            transformationCount={operations.length}
            onSelectVariable={(column) => {
              setSelectedColumn(column);
              setActiveTab('data');
            }}
            onTab={setActiveTab}
          />
        ) : null}
        <div className='flex min-h-0 min-w-0 flex-1'>{renderWorkspace()}</div>
        {assistantOpen ? (
          <AssistantPanel
            dataset={dataset}
            xColumn={xColumn}
            yColumns={yColumns}
            showUncertainty={showUncertainty}
            showFit={showFit}
            onClose={() => setAssistantOpen(false)}
            onSubmit={askAssistant}
          />
        ) : null}
      </div>

      <StatusBar
        datasetName={dataset.name}
        rowCount={rowCount}
        columnCount={dataset.columns.length}
        transformationCount={operations.length}
        runtime={runtime}
      />

      <CommandPalette visible={commandOpen} commands={commands} onClose={() => setCommandOpen(false)} />
      <LineageDialog
        visible={lineageOpen}
        source={sourceDataset.current}
        dataset={dataset}
        operations={operations}
        xColumn={xColumn}
        yColumns={yColumns}
        plotKind={plotKind}
        onClose={() => setLineageOpen(false)}
      />
      <KaggleBrowser visible={kaggleVisible} onClose={() => setKaggleVisible(false)} onImport={loadDataset} />
    </main>
  );
};

export default ScientificDataStudio;
