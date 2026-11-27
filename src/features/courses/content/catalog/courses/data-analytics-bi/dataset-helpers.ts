import { DATASETS } from './datasets';

/** The whole CSV of a practice dataset (see `datasets.ts`): paste it into a `code` block with `language: 'csv'` and `label: <file name>`. */
export function fullCsv(id: string): string {
  const dataset = DATASETS[id];
  if (!dataset) throw new Error(`unknown dataset ${id}`);
  return dataset.csv;
}

/** The header plus some data rows, as written in the dataset. `rows` are 1-based data row numbers (row 1 is the first line under the header). Throws on a row that does not exist. */
export function csvExcerpt(id: string, rows: number[]): string {
  const lines = fullCsv(id).split('\n');
  const picked = rows.map((row) => {
    const line = lines[row];
    if (row < 1 || line === undefined) throw new Error(`dataset ${id} has no data row ${row}`);
    return line;
  });
  return [lines[0]!, ...picked].join('\n');
}

/** The header plus the first `count` data rows. */
export function csvHead(id: string, count: number): string {
  return csvExcerpt(id, Array.from({ length: count }, (_, i) => i + 1));
}

/** The file name a lesson shows as the code block's label. */
export function csvFile(id: string): string {
  return DATASETS[id]!.file;
}
