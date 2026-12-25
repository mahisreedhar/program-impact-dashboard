import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCsv, downloadCsv, escapeCsvCell } from './csvExport';

describe('escapeCsvCell', () => {
  it('handles null, undefined, plain text, numbers, and booleans', () => {
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
    expect(escapeCsvCell('Participant 101')).toBe('Participant 101');
    expect(escapeCsvCell(12.5)).toBe('12.5');
    expect(escapeCsvCell(true)).toBe('true');
  });

  it('quotes cells containing commas, double quotes, or newlines per RFC 4180', () => {
    expect(escapeCsvCell('Lakeside, North')).toBe('"Lakeside, North"');
    expect(escapeCsvCell('Say "hello"')).toBe('"Say ""hello"""');
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(escapeCsvCell('line1\r\nline2')).toBe('"line1\r\nline2"');
  });

  it('neutralizes spreadsheet formula injection triggers (=, +, -, @, tab, CR)', () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell('=SUM(A1,B1)')).toBe('"\'=SUM(A1,B1)"');
    expect(escapeCsvCell('+1')).toBe("'+1");
    expect(escapeCsvCell('-2')).toBe("'-2");
    expect(escapeCsvCell(-2.15)).toBe("'-2.15");
    expect(escapeCsvCell('@SUM(1+1)')).toBe("'@SUM(1+1)");
    expect(escapeCsvCell('\t123')).toBe("'\t123");
    expect(escapeCsvCell('\r123')).toBe('"\'\r123"');
  });
});

describe('buildCsv', () => {
  it('joins headers and rows with CRLF and handles empty row arrays', () => {
    expect(buildCsv(['Alias', 'HAZ'], [])).toBe('Alias,HAZ');

    const csv = buildCsv(
      ['Alias', 'Notes', 'HAZ'],
      [
        ['Participant 101', 'Safe, text', -2.14],
        ['=HYPERLINK("http://evil")', 'ok', 0.45],
      ],
    );

    expect(csv).toBe(
      'Alias,Notes,HAZ\r\nParticipant 101,"Safe, text",\'-2.14\r\n"\'=HYPERLINK(""http://evil"")",ok,0.45',
    );
  });
});

describe('downloadCsv', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a Blob URL, triggers anchor download, and revokes the URL', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadCsv('report.csv', 'Alias,HAZ\r\nParticipant 101,0.00');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blobArg = createObjectURL.mock.calls[0]?.[0];
    expect(blobArg).toBeInstanceOf(Blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');

    vi.unstubAllGlobals();
  });
});
