export type AccordionVariant = 'pills' | 'tiles';

export function toggleAccordion(
  current: readonly string[],
  id: string,
  variant: AccordionVariant,
  multiple: boolean,
): string[] {
  if (current.includes(id)) return current.filter((item) => item !== id);
  return variant === 'tiles' && multiple ? [...current, id] : [id];
}

export function adjacentAccordion(
  ids: readonly string[],
  current: string,
  direction: -1 | 1,
): string | undefined {
  const index = ids.indexOf(current);
  return index < 0 ? undefined : ids[index + direction];
}

export function normalizeAccordion(
  ids: readonly string[],
  open: readonly string[],
  single: boolean,
): string[] {
  const known = new Set(ids);
  const valid = Array.from(new Set(open.filter((id) => known.has(id))));
  return single ? valid.slice(0, 1) : valid;
}
