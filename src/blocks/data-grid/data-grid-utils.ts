/**
 * Ported from BoardUI 'components/application/data-grid/data-grid-utils.ts' (MIT).
 * Private data helpers bundled with the Data Grid.
 */
export type GridCell = { rowId: string; columnKey: string };
export type GridEdit<T> = { rowId: string; key: keyof T; before: T[keyof T]; after: T[keyof T] };

/** `0` → `A`, `26` → `AA`, as a spreadsheet's column heading. */
export function columnLetter(index: number): string {
  let result = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    result = String.fromCharCode(65 + ((n - 1) % 26)) + result;
  }
  return result;
}

export function parseGridValue(
  value: string,
  column: { type?: 'text' | 'number' | 'select'; options?: readonly string[]; min?: number; max?: number },
): string | number {
  if (column.type === 'number') {
    const number = Number(value.trim());
    if (!value.trim() || !Number.isFinite(number)) throw new Error('请输入有效的数字。');
    if (column.min !== undefined && number < column.min) throw new Error(`最小值为 ${column.min}。`);
    if (column.max !== undefined && number > column.max) throw new Error(`最大值为 ${column.max}。`);
    return number;
  }
  if (column.type === 'select' && !column.options?.includes(value)) throw new Error('请从可选项中选择一个。');
  return value;
}

export function applyGridEdits<T>(data: readonly T[], getRowId: (row: T) => string, edits: readonly GridEdit<T>[], undo = false): T[] {
  const byRow = new Map<string, GridEdit<T>[]>();
  for (const edit of edits) {
    const row = byRow.get(edit.rowId) ?? [];
    row.push(edit);
    byRow.set(edit.rowId, row);
  }
  return data.map((row) => {
    const changes = byRow.get(getRowId(row));
    if (!changes) return row;
    const next = { ...row };
    for (const change of changes) (next as Record<string, unknown>)[change.key as string] = undo ? change.before : change.after;
    return next;
  });
}

/** Round-trips quotes, tabs, and newlines copied from a spreadsheet. */
export function parseGridClipboard(text: string): string[][] {
  const rows: string[][] = [[]];
  let field = '';
  let quoted = false;
  const source = text.replace(/\r\n?/g, '\n');
  for (let i = 0; i < source.length; i++) {
    const char = source[i]!;
    if (char === '"' && (quoted || field === '')) {
      if (quoted && source[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (char === '\t' || char === '\n')) {
      rows[rows.length - 1]!.push(field);
      field = '';
      if (char === '\n') rows.push([]);
    } else field += char;
  }
  rows[rows.length - 1]!.push(field);
  const last = rows[rows.length - 1]!;
  if (source.endsWith('\n') && last.length === 1 && last[0] === '') rows.pop();
  return rows;
}

export function serializeGridRows(rows: readonly (readonly unknown[])[], separator = ','): string {
  return rows
    .map((row) =>
      row
        .map((value) => {
          let text = String(value ?? '');
          // Keep text values literal when opened by spreadsheet applications.
          if (typeof value === 'string' && /^[\s]*[=+@-]/.test(text)) text = `'${text}`;
          return text.includes(separator) || /["\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        })
        .join(separator),
    )
    .join('\r\n');
}
