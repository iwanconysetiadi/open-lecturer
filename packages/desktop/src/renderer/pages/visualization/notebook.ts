import type { DataOperation, PlotKind, ScientificDataset } from './dataUtils';

export type ComputeRuntime = 'local' | 'jupyter' | 'colab' | 'kaggle';
export type NotebookAnalysis = {
  source: ScientificDataset;
  dataset: ScientificDataset;
  operations: DataOperation[];
  xColumn: string;
  yColumns: string[];
  plotKind: PlotKind;
  showFit: boolean;
  showUncertainty: boolean;
  saveToDrive?: boolean;
};

export const NOTEBOOK_SECTIONS = [
  'Analysis Information',
  'Environment',
  'Data Loading',
  'Data Cleaning',
  'Derived Variables',
  'Exploratory Analysis',
  'Statistical Analysis',
  'Model / Curve Fit',
  'Diagnostics',
  'Figures',
  'Export Results',
] as const;

type NotebookCell = {
  id: string;
  cell_type: 'markdown' | 'code';
  metadata: Record<string, never>;
  source: string[];
  execution_count?: number | null;
  outputs?: unknown[];
};

const pythonJson = (value: unknown): string => `json.loads(${JSON.stringify(JSON.stringify(value))})`;

type OperationDefinition =
  | { kind: 'deduplicate' }
  | { kind: 'moving_average'; output: string; column: string; window: number };

function operationDefinition(operation: DataOperation): OperationDefinition | null {
  if (operation.python === 'df = df.drop_duplicates().reset_index(drop=True)') return { kind: 'deduplicate' };
  const match = operation.python.match(
    /^df\[("(?:[^"\\]|\\.)*")\] = df\[("(?:[^"\\]|\\.)*")\]\.rolling\(window=(\d+), min_periods=1\)\.mean\(\)$/
  );
  if (!match) return null;
  return {
    kind: 'moving_average',
    output: JSON.parse(match[1]) as string,
    column: JSON.parse(match[2]) as string,
    window: Number(match[3]),
  };
}

/** Build a portable, self-contained notebook without contacting a compute provider. */
export function createAnalysisNotebook(
  analysis: NotebookAnalysis,
  runtime: ComputeRuntime,
  generatedAt = new Date().toISOString()
) {
  const { source, dataset, operations, xColumn, yColumns, plotKind, showFit, showUncertainty } = analysis;
  if (!source.rows.length || !dataset.rows.length) throw new Error('EMPTY_DATASET');
  if (
    !dataset.columns.includes(xColumn) ||
    !yColumns.length ||
    yColumns.some((column) => !dataset.columns.includes(column))
  ) {
    throw new Error('INVALID_VARIABLE_SELECTION');
  }
  const manifest = {
    schema: 'open-lecturer.scientific-analysis/v1',
    generatedAt,
    notebook: `${dataset.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'analysis'}.ipynb`,
    requestedRuntime: runtime,
    saveToDrive: runtime === 'colab' && analysis.saveToDrive === true,
    dataset: { name: dataset.name, source: dataset.source, columns: dataset.columns, rows: dataset.rows.length },
    source: { name: source.name, source: source.source, provenance: source.provenance ?? null },
    operations: operations.map((operation) => ({
      label: operation.label,
      detail: operation.detail,
      timestamp: operation.timestamp,
      definition: operationDefinition(operation),
    })),
    figure: { xColumn, yColumns, plotKind, showFit, showUncertainty },
    dependencies: ['numpy', 'pandas', 'matplotlib'],
  };
  const code = [
    `import json, sys, platform, os\nfrom pathlib import Path\nfrom datetime import datetime, timezone\nfrom importlib.metadata import version\nanalysis = ${pythonJson(manifest)}`,
    `import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\ntry:\n    from IPython.display import display\nexcept ImportError:\n    display = print\n\nenvironment = {"python": sys.version, "platform": platform.platform(), "packages": {name: version(name) for name in analysis["dependencies"]}}\ndisplay(environment)\n# No random seed: the exported operations are deterministic.`,
    `# The source and active snapshot are embedded; no cloud upload or Drive mount is required.\nsource_df = pd.DataFrame(${pythonJson(source.rows)}, columns=${pythonJson(source.columns)})\ndf = source_df.copy()\nactive_snapshot = pd.DataFrame(${pythonJson(dataset.rows)}, columns=${pythonJson(dataset.columns)})\ndisplay(source_df.head())`,
    `# Replay recognized transformations from the original source, in their UI order.\n# Unknown historical operations use the explicitly preserved snapshot instead of guessed code.\noperation_history = analysis["operations"]\ncan_replay = all(operation["definition"] is not None for operation in operation_history)\nif can_replay:\n    for operation in operation_history:\n        definition = operation["definition"]\n        if definition["kind"] == "deduplicate":\n            df = df.drop_duplicates().reset_index(drop=True)\n        elif definition["kind"] == "moving_average":\n            values = pd.to_numeric(df[definition["column"]], errors="coerce").replace([np.inf, -np.inf], np.nan)\n            df[definition["output"]] = values.rolling(window=definition["window"], min_periods=1).mean()\n    if list(df.columns) != list(active_snapshot.columns) or len(df) != len(active_snapshot):\n        raise ValueError("Transformation replay does not match the Studio snapshot")\n    for column in df.columns:\n        exact = df[column].fillna("").astype(str).eq(active_snapshot[column].astype(str))\n        actual = pd.to_numeric(df[column], errors="coerce")\n        expected = pd.to_numeric(active_snapshot[column], errors="coerce")\n        close = np.isclose(actual, expected, rtol=1e-12, atol=1e-12, equal_nan=False)\n        if not (exact | close).all():\n            raise ValueError("Transformation replay differs from Studio: " + column)\n# Preserve the exact UI cell serialization after checking the replay.\ndf = active_snapshot.copy()\ndisplay(pd.DataFrame(operation_history))`,
    `# Derived variables are already materialized in the active snapshot.\nderived_columns = [column for column in df.columns if column not in source_df.columns]\ndisplay(df[derived_columns].head() if derived_columns else pd.DataFrame())`,
    `numeric = df.apply(pd.to_numeric, errors="coerce").replace([np.inf, -np.inf], np.nan)\nnumeric_columns = [column for column in numeric if numeric[column].notna().any()]\nstatistics = numeric[numeric_columns].describe().T\nstatistics["missing"] = df[numeric_columns].apply(lambda series: series.str.strip().eq("").sum())\nstatistics["non_numeric"] = len(df) - statistics["count"] - statistics["missing"]\nstatistics["standard_error"] = statistics["std"] / np.sqrt(statistics["count"])\ndisplay(statistics)`,
    `# Descriptive statistics only. No inferential test or assumption check was selected in the UI.\n# Uncertainty columns are supplied by the dataset; they are not estimated confidence intervals.`,
    `x_column = analysis["figure"]["xColumn"]\ny_columns = analysis["figure"]["yColumns"]\nfits = {}\nresiduals = {}\nfor column in y_columns:\n    pairs = numeric[[x_column, column]].dropna()\n    x = pairs.iloc[:, 0].to_numpy()\n    y = pairs.iloc[:, 1].to_numpy()\n    if len(x) < 2 or np.sum((x - x.mean()) ** 2) == 0:\n        continue\n    slope = float(np.sum((x - x.mean()) * (y - y.mean())) / np.sum((x - x.mean()) ** 2))\n    intercept = float(y.mean() - slope * x.mean())\n    residual = y - (slope * x + intercept)\n    total = float(np.sum((y - y.mean()) ** 2))\n    rss = float(np.sum(residual ** 2))\n    fits[column] = {"n": len(x), "slope": slope, "intercept": intercept, "r_squared": 1 - rss / total if total else 1, "residual_standard_error": float(np.sqrt(rss / (len(x) - 2))) if len(x) > 2 else None}\n    residuals[column] = pd.Series(residual, index=pairs.index)\ndisplay(pd.DataFrame(fits).T)`,
    `diagnostics = pd.DataFrame(residuals)\ndisplay(diagnostics)\n# Residuals are diagnostic observations, not evidence that model assumptions hold.`,
    `fig, ax = plt.subplots(figsize=(10, 4))\ncolors = ["#2563eb", "#0f9f83", "#ed8a35", "#a855f7", "#e34d59"]\nfor index, column in enumerate(y_columns):\n    pairs = numeric[[x_column, column]].dropna()\n    x, y = pairs.iloc[:, 0], pairs.iloc[:, 1]\n    color = colors[index % len(colors)]\n    if analysis["figure"]["plotKind"] == "bar":\n        width = (float(numeric[x_column].max() - numeric[x_column].min()) or 1) / max(len(pairs), 1) * .72 / max(len(y_columns), 1)\n        ax.bar(x + (index - (len(y_columns) - 1) / 2) * width, y, width=width, label=column, color=color)\n    else:\n        ax.plot(x, y, marker="o", linestyle="" if analysis["figure"]["plotKind"] == "scatter" else "-", label=column, color=color)\n        error_column = next((candidate for candidate in [column + "_sd", column + "_se", column + "_err", column + " SD", column + " SE"] if candidate in df.columns), None)\n        if analysis["figure"]["showUncertainty"] and error_column:\n            errors = numeric.loc[pairs.index, error_column]\n            valid = errors.notna() & (errors >= 0)\n            ax.errorbar(x[valid], y[valid], yerr=errors[valid], fmt="none", capsize=3, color=color)\n        if analysis["figure"]["showFit"] and column in fits and len(x):\n            fit_x = np.array([numeric[x_column].min(), numeric[x_column].max()])\n            ax.plot(fit_x, fits[column]["slope"] * fit_x + fits[column]["intercept"], linestyle="--", color=color)\nax.set(title=analysis["dataset"]["name"], xlabel=x_column, ylabel=", ".join(y_columns))\nax.legend()\nax.grid(True, alpha=.25)\nfig.tight_layout()\nplt.show()`,
    `import zipfile\noutput_dir = Path("open-lecturer-results")\noutput_dir.mkdir(exist_ok=True)\ndf.to_csv(output_dir / "analysis-results.csv", index=False)\nstatistics.to_csv(output_dir / "statistics.csv")\ndiagnostics.to_csv(output_dir / "diagnostics.csv", index_label="source_row")\n(output_dir / "fitted-model.json").write_text(json.dumps(fits, indent=2, allow_nan=False), encoding="utf-8")\nfig.savefig(output_dir / "figure.svg", bbox_inches="tight")\nfig.savefig(output_dir / "figure.png", dpi=300, bbox_inches="tight")\n(output_dir / "requirements.txt").write_text("\\n".join(name + "==" + value for name, value in environment["packages"].items()), encoding="utf-8")\nactual_runtime = "colab" if "google.colab" in sys.modules or os.environ.get("COLAB_RELEASE_TAG") else "kaggle" if os.environ.get("KAGGLE_KERNEL_RUN_TYPE") else "jupyter" if "ipykernel" in sys.modules else "python"\nexecution = {**analysis, "runtime": actual_runtime, "executedAt": datetime.now(timezone.utc).isoformat(), "environment": environment, "files": ["analysis-results.csv", "statistics.csv", "diagnostics.csv", "fitted-model.json", "figure.svg", "figure.png", "requirements.txt"]}\n(output_dir / "provenance.json").write_text(json.dumps(execution, indent=2), encoding="utf-8")\nif analysis["saveToDrive"]:\n    from google.colab import drive\n    import shutil\n    drive.mount("/content/drive")\n    drive_destination = Path("/content/drive/MyDrive/OpenLecturer") / datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")\n    drive_destination.parent.mkdir(parents=True, exist_ok=True)\n    shutil.copytree(output_dir, drive_destination)\n    display(drive_destination)\nwith zipfile.ZipFile("open-lecturer-results.zip", "w", zipfile.ZIP_DEFLATED) as archive:\n    for path in output_dir.iterdir():\n        if path.name in execution["files"] + ["provenance.json"]:\n            archive.write(path, path.name)\nif actual_runtime == "colab":\n    from google.colab import files\n    files.download("open-lecturer-results.zip")\nelse:\n    display(output_dir.resolve())`,
  ];
  return {
    cells: NOTEBOOK_SECTIONS.flatMap<NotebookCell>((section, index) => [
      { id: `heading-${index}`, cell_type: 'markdown', metadata: {}, source: [`## ${index + 1}. ${section}\n`] },
      {
        id: `code-${index}`,
        cell_type: 'code',
        metadata: {},
        execution_count: null,
        outputs: [],
        source: code[index].split('\n').map((line) => line + '\n'),
      },
    ]),
    metadata: {
      kernelspec: { name: 'python3', display_name: 'Python 3', language: 'python' },
      language_info: { name: 'python' },
      open_lecturer: manifest,
    },
    nbformat: 4,
    nbformat_minor: 5,
  };
}

/** Download an artifact locally. The browser never transmits its content. */
export function downloadArtifact(name: string, content: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Read execution provenance as reported metadata, without trusting paths or running notebook code. */
export function readExecutionProvenance(text: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(text);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('schema' in parsed) ||
    parsed.schema !== 'open-lecturer.scientific-analysis/v1'
  ) {
    throw new Error('INVALID_PROVENANCE');
  }
  return parsed as Record<string, unknown>;
}
