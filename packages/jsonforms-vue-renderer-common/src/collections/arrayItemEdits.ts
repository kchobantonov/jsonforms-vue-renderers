export interface ArrayItemEdit {
  rows: unknown[];
  index: number;
}

export function rowsAfterItemEdits(
  rows: unknown[],
  current: unknown[],
  index: number,
  edits: WeakMap<unknown[], ArrayItemEdit>,
) {
  let version = rows;
  const seen = new Set<unknown[]>();
  while (version !== current && !seen.has(version)) {
    const edit = edits.get(version);
    if (!edit) break;
    if (edit.index !== index && !Object.is(version[index], edit.rows[index])) break;
    seen.add(version);
    version = edit.rows;
  }
  return version;
}
