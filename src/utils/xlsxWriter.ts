import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

export type XlsxCellFormat = 'text' | 'number' | 'currency' | 'currency_positive' | 'percent';

export interface XlsxCellSpec {
  value: string | number | null | undefined;
  format?: XlsxCellFormat;
  bold?: boolean;
}

export interface XlsxSheetSpec {
  name: string;
  columns?: number[];
  /** Se true, a linha 1 recebe destaque em negrito */
  headerBold?: boolean;
  /** Se true e houver >= 2 linhas, ativa AutoFilter da coluna A até a última coluna */
  autoFilter?: boolean;
  rows: Array<Array<string | number | XlsxCellSpec | null | undefined>>;
}

function escapeXml(text: string): string {
  // Remove caracteres de controle ilegais no XML 1.0 (exceto tab, LF, CR)
  return text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeSheetName(name: string, index: number): string {
  const cleaned = name
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31);
  return cleaned || `Planilha ${index + 1}`;
}

export function columnIndexToLetter(colIndexZeroBased: number): string {
  let n = colIndexZeroBased + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function getStyleId(format: XlsxCellFormat | undefined, isHeaderBold: boolean): number {
  if (isHeaderBold) return 1;
  switch (format) {
    case 'currency':
      return 2;
    case 'currency_positive':
      return 3;
    case 'percent':
      return 4;
    default:
      return 0;
  }
}

function buildStylesXml(): string {
  // Estilos ECMA-376:
  // s=0: padrão | s=1: cabeçalho negrito | s=2: moeda BRL (negativo vermelho)
  // s=3: moeda BRL | s=4: percentual (0.00"%")
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="3">
    <numFmt numFmtId="164" formatCode="&quot;R$ &quot;#,##0.00;[Red]-&quot;R$ &quot;#,##0.00"/>
    <numFmt numFmtId="165" formatCode="&quot;R$ &quot;#,##0.00"/>
    <numFmt numFmtId="166" formatCode="0.00&quot;%&quot;"/>
  </numFmts>
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="2">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="5">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;
}

function buildWorksheetXml(sheet: XlsxSheetSpec): string {
  const maxCols = sheet.rows.reduce((max, row) => Math.max(max, row.length), 0);
  const colsXml =
    sheet.columns && sheet.columns.length > 0
      ? `<cols>${sheet.columns
          .map(
            (w, idx) =>
              `<col min="${idx + 1}" max="${idx + 1}" width="${Math.max(4, w)}" customWidth="1"/>`,
          )
          .join('')}</cols>`
      : '';

  const rowChunks: string[] = [];
  for (let rIdx = 0; rIdx < sheet.rows.length; rIdx++) {
    const row = sheet.rows[rIdx];
    const rowNum = rIdx + 1;
    if (row.length === 0) {
      rowChunks.push(`<row r="${rowNum}"/>`);
      continue;
    }

    const cellChunks: string[] = [];
    for (let cIdx = 0; cIdx < row.length; cIdx++) {
      const rawCell = row[cIdx];
      if (rawCell === null || rawCell === undefined) continue;

      const isSpec = typeof rawCell === 'object' && 'value' in rawCell;
      const val = isSpec ? rawCell.value : rawCell;
      if (val === null || val === undefined) continue;

      const format = isSpec ? rawCell.format : undefined;
      const isBold = isSpec ? Boolean(rawCell.bold) : Boolean(sheet.headerBold && rIdx === 0);
      const styleId = getStyleId(format, isBold);
      const ref = `${columnIndexToLetter(cIdx)}${rowNum}`;
      const styleAttr = styleId > 0 ? ` s="${styleId}"` : '';

      if (typeof val === 'number' && Number.isFinite(val)) {
        cellChunks.push(`<c r="${ref}"${styleAttr}><v>${val}</v></c>`);
      } else {
        // Sempre usa inlineStr (nunca <f>), neutralizando qualquer injeção de fórmula em células de texto
        const strVal = String(val);
        const preserve = /^\s|\s$|\n/.test(strVal) ? ' xml:space="preserve"' : '';
        cellChunks.push(
          `<c r="${ref}" t="inlineStr"${styleAttr}><is><t${preserve}>${escapeXml(strVal)}</t></is></c>`,
        );
      }
    }
    rowChunks.push(`<row r="${rowNum}">${cellChunks.join('')}</row>`);
  }

  const autoFilterXml =
    sheet.autoFilter && sheet.rows.length >= 2 && maxCols > 0
      ? `<autoFilter ref="A1:${columnIndexToLetter(maxCols - 1)}${sheet.rows.length}"/>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${colsXml}
  <sheetData>${rowChunks.join('')}</sheetData>
  ${autoFilterXml}
</worksheet>`;
}

/**
 * Gera um arquivo Excel (.xlsx) válido conforme ECMA-376 (SpreadsheetML) 100% em memória,
 * utilizando `fflate` (sem depender da biblioteca legada `xlsx@0.18.5` com CVEs conhecidos).
 */
export function buildXlsxBuffer(sheets: XlsxSheetSpec[]): Uint8Array {
  const safeSheets = sheets.length > 0 ? sheets : [{ name: 'Planilha1', rows: [] }];
  const usedNames = new Set<string>();
  const resolvedNames = safeSheets.map((s, idx) => {
    let candidate = sanitizeSheetName(s.name, idx);
    let suffix = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      const tail = ` (${suffix++})`;
      candidate = `${candidate.slice(0, 31 - tail.length)}${tail}`;
    }
    usedNames.add(candidate.toLowerCase());
    return candidate;
  });

  const contentTypesOverrides = resolvedNames
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('');

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${contentTypesOverrides}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookSheetsXml = resolvedNames
    .map(
      (name, idx) =>
        `<sheet name="${escapeXml(name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`,
    )
    .join('');

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${workbookSheetsXml}</sheets>
</workbook>`;

  const sheetRelsXml = resolvedNames
    .map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`,
    )
    .join('');

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetRelsXml}
  <Relationship Id="rId${resolvedNames.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const zipEntries: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(contentTypesXml),
    '_rels/.rels': strToU8(rootRelsXml),
    'xl/workbook.xml': strToU8(workbookXml),
    'xl/_rels/workbook.xml.rels': strToU8(workbookRelsXml),
    'xl/styles.xml': strToU8(buildStylesXml()),
  };

  safeSheets.forEach((sheet, idx) => {
    zipEntries[`xl/worksheets/sheet${idx + 1}.xml`] = strToU8(buildWorksheetXml(sheet));
  });

  return zipSync(zipEntries, { level: 6 });
}

/**
 * Helper para converter arrays de objetos homogêneos em `XlsxSheetSpec`.
 */
export function objectsToXlsxSheet(
  name: string,
  rows: Array<Record<string, string | number>>,
  options?: {
    columns?: number[];
    columnFormats?: Record<string, XlsxCellFormat>;
    autoFilter?: boolean;
  },
): XlsxSheetSpec {
  if (rows.length === 0) {
    return { name, columns: options?.columns, rows: [] };
  }
  const headers = Object.keys(rows[0]);
  const sheetRows: XlsxSheetSpec['rows'] = [
    headers.map((h) => ({ value: h, bold: true })),
    ...rows.map((row) =>
      headers.map((h) => {
        const val = row[h];
        const fmt = options?.columnFormats?.[h];
        return fmt ? { value: val, format: fmt } : val;
      }),
    ),
  ];

  return {
    name,
    columns: options?.columns,
    headerBold: true,
    autoFilter: options?.autoFilter ?? true,
    rows: sheetRows,
  };
}

/**
 * Dispara o download do buffer `.xlsx` no navegador.
 */
export function downloadXlsxBuffer(buffer: Uint8Array, filename: string): void {
  const safeBytes = new Uint8Array(buffer.byteLength);
  safeBytes.set(buffer);
  const blob = new Blob([safeBytes.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function unescapeXml(text: string): string {
  return text
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function letterToColIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

/**
 * Leitor leve para testes de integração de arquivos `.xlsx` gerados pelo `buildXlsxBuffer`.
 * Extrai os nomes reais das abas e os objetos por linha a partir do ZIP OOXML.
 */
export function readGeneratedXlsx(buffer: Uint8Array): {
  sheetNames: string[];
  sheets: Record<string, Array<Record<string, string | number>>>;
} {
  const files = unzipSync(buffer);
  const workbookXml = strFromU8(files['xl/workbook.xml']);

  const sheetNames: string[] = [];
  const sheetTagRegex = /<sheet\s+[^>]*name="([^"]+)"[^>]*\/>/g;
  let m: RegExpExecArray | null;
  while ((m = sheetTagRegex.exec(workbookXml)) !== null) {
    sheetNames.push(unescapeXml(m[1]));
  }

  const sheets: Record<string, Array<Record<string, string | number>>> = {};
  sheetNames.forEach((name, idx) => {
    const xmlBytes = files[`xl/worksheets/sheet${idx + 1}.xml`];
    if (!xmlBytes) {
      sheets[name] = [];
      return;
    }
    const xml = strFromU8(xmlBytes);
    const parsedRows: Array<Array<string | number>> = [];
    const rowRegex = /<row\s+[^>]*>([\s\S]*?)<\/row>/g;
    let rMatch: RegExpExecArray | null;
    while ((rMatch = rowRegex.exec(xml)) !== null) {
      const rowContent = rMatch[1];
      const cells: Array<string | number> = [];
      const cellRegex = /<c\s+r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g;
      let cMatch: RegExpExecArray | null;
      while ((cMatch = cellRegex.exec(rowContent)) !== null) {
        const colIdx = letterToColIndex(cMatch[1]);
        const attrs = cMatch[2];
        const inner = cMatch[3];
        if (attrs.includes('t="inlineStr"')) {
          const tMatch = inner.match(/<t[^>]*>([\s\S]*?)<\/t>/);
          cells[colIdx] = tMatch ? unescapeXml(tMatch[1]) : '';
        } else {
          const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
          cells[colIdx] = vMatch ? Number(vMatch[1]) : '';
        }
      }
      parsedRows.push(cells);
    }

    if (parsedRows.length < 2) {
      sheets[name] = [];
      return;
    }
    const headers = parsedRows[0].map((h) => String(h ?? ''));
    sheets[name] = parsedRows.slice(1).map((row) => {
      const obj: Record<string, string | number> = {};
      headers.forEach((h, i) => {
        if (h && row[i] !== undefined) obj[h] = row[i];
      });
      return obj;
    });
  });

  return { sheetNames, sheets };
}
