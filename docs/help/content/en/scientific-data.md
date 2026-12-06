---
id: scientific-data
order: 18
category: studios
route: /visualization
title: Scientific Data Studio
summary: Import data, analyse it, build charts, and continue in a cloud notebook.
---

Scientific Data Studio handles datasets and figures.

- Import CSV files or browse datasets in the Kaggle browser.
- The data view shows columns and lets you select X and at least one Y variable.
- Chart Preview draws the figure; statistics, fits, signal processing, and figure commands are available in the command panel.
- Compute exports a Python analysis or notebook and hands it to Jupyter, Google Colab, or Kaggle. The handoff downloads a file with your rows and analysis, opens the runtime, and explains the upload and run steps.
- Import results brings the output bundle back with provenance.
- Notebook and report actions turn the work into a reproducible notebook or a written report.
- The studio keeps its state per project, and the assistant review prompt sends the current analysis to an assistant.

Datasets and results stay in the project so the analysis can be reproduced later.

## Importing data

Import a CSV, or browse datasets in the Kaggle browser. The data view shows the columns, their types, and a preview. Check the delimiter, decimal separator, and header row before analysing; a wrong delimiter produces a table with one column.

## Variables and charts

Select an X variable and at least one Y variable, then open Chart Preview. The chart panel offers statistics, fits, signal processing, and figure controls. Use the command panel when you need a specific operation rather than a preset.

## Compute handoff

**Compute** exports a Python analysis or notebook and hands it to Jupyter, Google Colab, or Kaggle. The handoff downloads a file with your rows and analysis, opens the runtime, and explains the upload and run steps. Use it when the local studio is not enough or when you need the notebook for reproducibility.

## Importing results

**Import results** brings the output bundle back into the project with provenance. Provenance records where the result came from, which is useful when several runs produce similar figures.

## Notebook and report

Notebook and report actions turn the current analysis into a reproducible notebook or a written report. Review the generated text and code before sharing; the notebook is a record of the analysis, not a substitute for checking it.

## Project persistence

The studio keeps its state per project. Reopening the project restores the dataset, variables, and settings. Datasets and results stay in the project so the analysis can be reproduced later.

## Chart choices

| Question            | Chart                 | Notes                                             |
| ------------------- | --------------------- | ------------------------------------------------- |
| Compare categories  | Bar                   | Sort by value unless the category order matters   |
| Show a trend        | Line                  | Keep the x-axis interval consistent               |
| Show a relationship | Scatter               | Add a fit only when the relationship is plausible |
| Show a distribution | Histogram or box plot | State the bin width or the grouping               |
| Show composition    | Stacked bar           | Avoid too many categories in one stack            |

## Example: a calibration dataset

Import the CSV, check that concentration and signal are numeric, and plot signal against concentration. Add a linear fit only if the scatter supports it. Record the fit equation, the sample size, and the range; export the figure and include the same details in the report.
