---
id: scientific-data
order: 18
category: studios
route: /visualization
title: Scientific Data Studio
summary: Import data, explore variables, run statistics and fits, build figures, and publish a report.
keywords:
  - csv
  - data
  - chart
  - figure
  - plot
  - statistics
  - fit
  - signal
  - notebook
  - kaggle
  - dataset
---

Scientific Data Studio handles datasets and figures. The studio is organised into tabs, and every tab reads the same active dataset.

- Import CSV files, load a sample, or add a dataset from Kaggle.
- **Data** shows the table, columns, types, and a preview.
- **Explore** summarises each variable and its completeness.
- **Statistics** computes descriptive statistics and group comparisons; **Fit** adds a fit; **Signal** handles smoothing, filtering, and spectra.
- **Figure** configures the chart form, axes, fit overlay, and export.
- **Notebook** and **Report** turn the work into a reproducible notebook or a written report.
- Compute exports a Python analysis or notebook and hands it to Jupyter, Google Colab, or Kaggle; Import results brings the output back with provenance.
- The studio keeps its state per project and can send the current analysis to an assistant.

## Importing data

Import a CSV, load the sample dataset, or use **Add Data** to search Kaggle. The Data tab shows the columns, their types, and a preview. Check the delimiter, decimal separator, and header row before analysing; a wrong delimiter produces a table with one column.

## Explore and statistics

**Explore** gives a fast read of each variable and its completeness. **Statistics** computes descriptive statistics from numeric cells only; missing and non-numeric cells are excluded. Use it to check ranges and group comparisons before you build a figure.

## Fits and signals

**Fit** adds a fit to the selected series; use it only when the relationship is plausible, and keep the reported equation, sample size, and range with the figure. **Signal** covers smoothing, segmentation, filtering, and spectra. Both tabs record their transformations so the report can describe them.

## Figures

**Figure** is the chart workspace. Choose the chart form, then the X variable and one or more Y series. Missing cells are shown in the preview, and the source values stay unchanged. Export the figure as SVG when you need a publication-ready file.

## Notebook and report

**Notebook** turns the current analysis into a reproducible notebook. **Report** assembles the dataset, descriptive statistics, fit, figure, and reproducibility details into a Markdown report you can copy. Review the generated text and code before sharing; the notebook is a record of the analysis, not a substitute for checking it.

## Compute handoff

**Compute** exports a Python analysis or notebook and hands it to Jupyter, Google Colab, or Kaggle. The handoff downloads a file with your rows and analysis, opens the runtime, and explains the upload and run steps. **Import results** brings the output bundle back into the project with provenance, which is useful when several runs produce similar figures.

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

Import the CSV, check that concentration and signal are numeric, and plot signal against concentration. Add a linear fit only if the scatter supports it. Record the fit equation, the sample size, and the range in the report, then export the figure as SVG.
