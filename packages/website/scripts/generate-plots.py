"""Rebuild the website's illustrative figures from deterministic simulated data."""

from pathlib import Path
import shutil
import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
import numpy as np

DESTINATION = Path(__file__).resolve().parents[1] / 'public' / 'plots'
DESTINATION.mkdir(parents=True, exist_ok=True)
BLUE, GREEN, INK, MUTED, GRID = '#2855e8', '#367b6a', '#1b2e40', '#647487', '#e6eaee'
plt.rcParams.update({
    'font.family': 'DejaVu Sans', 'font.size': 10, 'axes.labelcolor': MUTED,
    'text.color': INK, 'xtick.color': MUTED, 'ytick.color': MUTED,
    'axes.spines.top': False, 'axes.spines.right': False,
    'axes.edgecolor': GRID, 'axes.titleweight': 'normal', 'svg.fonttype': 'none',
    'figure.facecolor': 'white', 'axes.facecolor': 'white', 'savefig.facecolor': 'white',
})
rng = np.random.default_rng(42)


def canvas():
    fig, ax = plt.subplots(figsize=(9.6, 5.3), layout='constrained')
    ax.grid(axis='y', color=GRID, linewidth=0.7)
    ax.set_axisbelow(True)
    return fig, ax


def save(fig, name):
    fig.savefig(DESTINATION / f'{name}.svg', metadata={'Date': None})
    fig.savefig(DESTINATION / f'{name}.png', dpi=160)
    plt.close(fig)


x = np.linspace(400, 750, 350)
base = 0.09 + 0.9 * np.exp(-((x - 520) / 24) ** 2) + 0.42 * np.exp(-((x - 635) / 35) ** 2)
fig, ax = canvas()
for scale, color, label in [(1.0, BLUE, 'Condition A'), (0.70, GREEN, 'Condition B')]:
    y = scale * base + rng.normal(0, 0.008, len(x))
    ax.plot(x, y, color=color, linewidth=1.9, label=label)
    ax.fill_between(x, y - 0.025, y + 0.025, color=color, alpha=0.07, linewidth=0)
ax.set(xlabel='Wavelength (nm)', ylabel='Absorbance (a.u.)', xlim=(400, 750))
ax.legend(frameon=False)
save(fig, 'spectra')

x = np.linspace(0, 10, 46)
y = 1.3 + 0.85 * x + rng.normal(0, 0.65, len(x))
design = np.column_stack([np.ones_like(x), x])
beta = np.linalg.lstsq(design, y, rcond=None)[0]
residual_variance = np.sum((y - design @ beta) ** 2) / (len(x) - 2)
grid = np.linspace(0, 10, 180)
fitted = beta[0] + beta[1] * grid
# Student t(44), two-sided 95%; band is for the estimated mean, not prediction.
critical = 2.0154
standard_error = np.sqrt(residual_variance * (1 / len(x) + (grid - x.mean()) ** 2 / np.sum((x - x.mean()) ** 2)))
fig, ax = canvas()
ax.scatter(x, y, s=29, color=BLUE, alpha=0.6, edgecolors='white', linewidth=0.5, label='Observations')
ax.fill_between(grid, fitted - critical * standard_error, fitted + critical * standard_error, color=BLUE, alpha=0.12, label='95% CI for mean')
ax.plot(grid, fitted, color=BLUE, linewidth=2, label='Linear fit')
ax.set(xlabel='Concentration (arbitrary units)', ylabel='Sensor response (arbitrary units)')
ax.legend(frameon=False, loc='upper left')
save(fig, 'regression')

z = rng.normal(size=(160, 5))
z[:, 1] = 0.8 * z[:, 0] + 0.5 * z[:, 1]
z[:, 2] = -0.6 * z[:, 0] + 0.7 * z[:, 2]
z[:, 4] = 0.5 * z[:, 3] + 0.7 * z[:, 4]
corr = np.corrcoef(z, rowvar=False)
fig, ax = canvas()
palette = LinearSegmentedColormap.from_list('academic', [GREEN, 'white', BLUE])
image = ax.imshow(corr, cmap=palette, vmin=-1, vmax=1)
ax.grid(False)
labels = ['Signal A', 'Signal B', 'Noise', 'Temperature', 'Response']
ax.set_xticks(range(5), labels, fontsize=9)
ax.set_yticks(range(5), labels, fontsize=9)
for row in range(5):
    for col in range(5):
        ax.text(col, row, f'{corr[row, col]:.2f}', ha='center', va='center', color='white' if abs(corr[row, col]) > 0.65 else INK)
fig.colorbar(image, ax=ax, shrink=0.85, label='Correlation coefficient')
save(fig, 'correlation')

groups = [rng.normal(mean, sd, 42) for mean, sd in [(4.2, 0.8), (5.5, 1.1), (6.4, 0.7)]]
fig, ax = canvas()
parts = ax.violinplot(groups, showextrema=False)
for body, color in zip(parts['bodies'], [BLUE, GREEN, '#9d702c']):
    body.set_facecolor(color)
    body.set_alpha(0.1)
    body.set_edgecolor(color)
ax.boxplot(groups, widths=0.13, showfliers=False, medianprops={'color': INK}, boxprops={'color': INK}, whiskerprops={'color': MUTED}, capprops={'color': MUTED})
for i, (values, color) in enumerate(zip(groups, [BLUE, GREEN, '#9d702c']), start=1):
    ax.scatter(rng.normal(i, 0.045, len(values)), values, s=15, color=color, alpha=0.55, linewidth=0)
ax.set_xticks([1, 2, 3], ['Control', 'Treatment A', 'Treatment B'])
ax.set_ylabel('Measured response (arbitrary units)')
save(fig, 'distributions')
shutil.copyfile(Path(__file__), DESTINATION / 'generate-plots.py')
print('Generated four SVG/PNG figures and their reproducible Python source.')
