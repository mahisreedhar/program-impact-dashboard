export type CsvCellValue = string | number | boolean | null | undefined;

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const NEEDS_QUOTES_RE = /[",\r\n]/;

/**
 * Escapes a single CSV cell per RFC 4180 and prefixes spreadsheet formula triggers with a single quote.
 */
export function escapeCsvCell(value: CsvCellValue): string {
  let text = value == null ? '' : String(value);

  if (FORMULA_PREFIX_RE.test(text)) {
    text = `'${text}`;
  }

  if (NEEDS_QUOTES_RE.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
}

/**
 * Builds an RFC 4180 CSV string with CRLF line endings and formula-injection protection.
 */
export function buildCsv(
  headers: readonly string[],
  rows: readonly (readonly CsvCellValue[])[],
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

/**
 * Triggers a browser CSV file download for the given CSV content.
 */
export function downloadCsv(filename: string, csvContent: string): void {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return;
  }
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
