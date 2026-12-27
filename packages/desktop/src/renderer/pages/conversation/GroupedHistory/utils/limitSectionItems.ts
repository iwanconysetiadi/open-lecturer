/** Keeps the first `limit` items across the sections, in order, and counts what was left out. */
export const limitSectionItems = <Section extends { items: unknown[] }>(
  sections: Section[],
  limit: number
): { sections: Section[]; hidden: number } => {
  let remaining = limit;
  let hidden = 0;
  const visible: Section[] = [];
  for (const section of sections) {
    const items = section.items.slice(0, Math.max(remaining, 0));
    remaining -= items.length;
    hidden += section.items.length - items.length;
    if (items.length > 0) visible.push({ ...section, items });
  }
  return { sections: visible, hidden };
};
