/** Publication-friendly categorical palette shared by the canvas, legend, and inspectors. */
export const SERIES_COLORS = ['#2563eb', '#0f766e', '#b45309', '#6d28d9', '#b91c1c'];

export function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length];
}
