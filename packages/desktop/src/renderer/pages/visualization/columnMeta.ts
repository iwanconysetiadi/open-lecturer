/** Presentation-only metadata derived from a column label. The stored column key never changes. */
export type VariableMeta = {
  name: string;
  symbol: string | null;
  unit: string | null;
};

/**
 * Read scientific metadata from a label such as `Temperature, T [°C]`.
 * Only square brackets are treated as units so ordinary names keep their exact form.
 */
export function readVariableMeta(column: string): VariableMeta {
  const bracketed = column.match(/^(.*?)\s*\[\s*([^[\]]+?)\s*\]\s*$/);
  const unit = bracketed?.[2]?.trim() ?? null;
  if (!unit) return { name: column.trim() || column, symbol: null, unit: null };
  const head = (bracketed?.[1] ?? column).trim();
  const comma = head.match(/^(.*?),\s*([^,]+)$/);
  const name = (comma?.[1] ?? head).trim() || column;
  const symbol = comma?.[2]?.trim() ?? null;
  return { name, symbol, unit };
}

/** Compact axis label: symbol and unit when present, otherwise the plain variable name. */
export function formatVariableLabel(column: string): string {
  const { name, symbol, unit } = readVariableMeta(column);
  const head = symbol ?? name;
  return unit ? `${head} (${unit})` : head;
}
