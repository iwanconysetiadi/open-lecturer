---
id: tutorial-data-figure
order: 32
category: tutorials
route: /visualization
title: From CSV to figure and report
summary: Import a dataset, check its columns, build a figure, and turn the analysis into a notebook or report.
---

## What you need

- A CSV with a header row and a consistent decimal separator.
- A project if the dataset and results should stay together.
- A question: comparison, trend, distribution, correlation, or fit.

## Steps

1. Open **Data** and import the CSV. Check the preview: the number of columns should match the file, not one giant column.
2. Inspect the column types. A numeric column stored as text will not plot correctly; fix the source or convert it before analysis.
3. Open the **Figure** tab and select the X variable and one or more Y variables. Start with one Y to keep the first figure readable.
4. Choose the chart type that matches the question: bar for categories, line for trends, scatter for relationships, histogram for distributions.
5. Add statistics or a fit only when they support the question. Record the test, the grouping, and the sample size used.
6. Use **Compute** when the analysis needs Python, a notebook, or more compute. The handoff downloads a file with your rows and analysis, then opens Jupyter, Colab, or Kaggle.
7. Run the notebook in the cloud runtime, download the output bundle, and use **Import results** to bring it back with provenance.
8. Use **Notebook** to capture the reproducible analysis, or **Report** to draft a written summary.
9. Check the figure at its final size. Labels, units, and legends often collide when the figure is exported smaller.

## What to expect

- The studio keeps its state per project, so reopening the project restores the dataset and variables.
- Imported results carry provenance, but they are not automatically reconciled with the local dataset.
- A report is a draft. Verify the numbers and the statistical claims before sharing.

## Checklist

- Delimiter and decimal separator are correct.
- Numeric columns are numeric.
- One clear question per figure.
- Axes have labels and units.
- The notebook or report names the dataset and the method.
- Imported results show where they came from.

## If something goes wrong

- **One column only**: change the delimiter and re-import.
- **Chart is empty**: confirm the Y variable is numeric and has no missing values that break the scale.
- **Cloud runtime fails**: export the file again and upload it manually; check the runtime's package requirements.
