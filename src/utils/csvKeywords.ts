import {
  Keyword,
  KeywordBrandType,
  KeywordPriority,
  KeywordRole,
  KeywordStatus,
  SearchIntent,
} from '../types/seo';

export interface ParsedCsvKeywordRow {
  term: string;
  intent: SearchIntent;
  searchVolume: number | null;
  difficulty: number | null;
  cpc: number | null;
  brandType: KeywordBrandType;
  keywordRole: KeywordRole;
  groupName: string | null;
  targetUrl: string | null;
  priority: KeywordPriority;
  status: KeywordStatus;
  notes: string;
  currentPosition: number | null;
  previousPosition: number | null;
  starred: boolean;
}

export interface CsvParseResult {
  rows: ParsedCsvKeywordRow[];
  warnings: string[];
  detectedColumns: string[];
}

export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function parseOptionalNonNegInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[,\s]/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '—' || cleaned.toLowerCase() === 'n/a') {
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

function parseOptionalKd(raw: string | undefined): number | null {
  const num = parseOptionalNonNegInt(raw);
  if (num === null) return null;
  return Math.min(100, Math.max(0, num));
}

function parseOptionalFloat(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[$€£,\s]/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '—' || cleaned.toLowerCase() === 'n/a') {
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Number(num.toFixed(2));
}

function parseIntent(raw: string | undefined): SearchIntent {
  const val = (raw ?? '').trim().toLowerCase();
  if (val.startsWith('info')) return 'Informational';
  if (val.startsWith('nav')) return 'Navigational';
  if (val.startsWith('comm')) return 'Commercial';
  if (val.startsWith('tran')) return 'Transactional';
  return 'Unknown';
}

function parsePriority(raw: string | undefined): KeywordPriority {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'high' || val === 'p1' || val === 'urgent') return 'High';
  if (val === 'low' || val === 'p3') return 'Low';
  return 'Medium';
}

function parseBrandType(raw: string | undefined): KeywordBrandType {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'brand' || val === 'branded') return 'Brand';
  return 'Non-Brand';
}

function parseRole(raw: string | undefined): KeywordRole {
  const val = (raw ?? '').trim().toLowerCase();
  if (val.startsWith('sec')) return 'Secondary';
  return 'Primary';
}

function parseStatus(raw: string | undefined): KeywordStatus {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'targeting' || val === 'active') return 'Targeting';
  if (val === 'content planned' || val === 'planned' || val === 'brief') return 'Content Planned';
  if (val === 'ranking' || val === 'live') return 'Ranking';
  if (val === 'paused' || val === 'archived') return 'Paused';
  return 'New';
}

export function parseKeywordsFromCsv(
  rawText: string,
  translate?: (key: string, params?: Record<string, string | number>) => string
): CsvParseResult {
  const tr =
    translate ??
    ((key: string, params?: Record<string, string | number>) => {
      if (key === 'context.csvKeywords.emptyFile') return 'The CSV file appears to be empty.';
      if (key === 'context.csvKeywords.missingHeader') {
        return 'No "Keyword" column header detected; using the first column as keyword text.';
      }
      if (key === 'context.csvKeywords.skippedRow') {
        return `Skipped row ${params?.row ?? ''}: missing or invalid keyword text.`;
      }
      return key;
    });

  const matrix = parseCsvMatrix(rawText);
  if (matrix.length === 0) {
    return {
      rows: [],
      warnings: [tr('context.csvKeywords.emptyFile')],
      detectedColumns: [],
    };
  }

  const headerRow = matrix[0];
  const normalizedHeaders = headerRow.map(normalizeHeader);

  const findIndex = (candidates: string[]): number => {
    for (const c of candidates) {
      const idx = normalizedHeaders.findIndex((h) => h === c || h.includes(c));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const termIdx = findIndex(['keyword text', 'keyword', 'term', 'query', 'phrase']);
  const intentIdx = findIndex(['search intent', 'intent']);
  const volumeIdx = findIndex(['search volume', 'volume', 'monthly searches', 'vol']);
  const kdIdx = findIndex(['keyword difficulty', 'kd', 'difficulty']);
  const cpcIdx = findIndex(['cpc', 'cost per click']);
  const brandIdx = findIndex(['brand type', 'brand or non brand', 'brand', 'branded']);
  const roleIdx = findIndex(['keyword role', 'primary or secondary', 'role', 'keyword type']);
  const groupIdx = findIndex(['keyword group', 'group', 'cluster', 'topic']);
  const urlIdx = findIndex(['target url', 'landing page', 'url', 'slug']);
  const priorityIdx = findIndex(['priority']);
  const statusIdx = findIndex(['status']);
  const notesIdx = findIndex(['notes', 'note', 'comments']);

  const warnings: string[] = [];
  const effectiveTermIdx = termIdx !== -1 ? termIdx : 0;

  if (termIdx === -1) {
    warnings.push(tr('context.csvKeywords.missingHeader'));
  }

  const dataStart = termIdx !== -1 || headerRow.length > 1 ? 1 : 0;
  const rows: ParsedCsvKeywordRow[] = [];

  for (let i = dataStart; i < matrix.length; i += 1) {
    const r = matrix[i];
    const term = (r[effectiveTermIdx] ?? '').trim();
    if (!term || term.length < 2) {
      warnings.push(tr('context.csvKeywords.skippedRow', { row: i + 1 }));
      continue;
    }

    const rawUrl = urlIdx !== -1 ? (r[urlIdx] ?? '').trim() : '';
    const targetUrl = rawUrl && rawUrl !== '—' ? rawUrl : null;

    const rawGroup = groupIdx !== -1 ? (r[groupIdx] ?? '').trim() : '';
    const groupName = rawGroup && rawGroup.toLowerCase() !== 'ungrouped' ? rawGroup : null;

    rows.push({
      term,
      intent: intentIdx !== -1 ? parseIntent(r[intentIdx]) : 'Unknown',
      searchVolume: volumeIdx !== -1 ? parseOptionalNonNegInt(r[volumeIdx]) : null,
      difficulty: kdIdx !== -1 ? parseOptionalKd(r[kdIdx]) : null,
      cpc: cpcIdx !== -1 ? parseOptionalFloat(r[cpcIdx]) : null,
      brandType: brandIdx !== -1 ? parseBrandType(r[brandIdx]) : 'Non-Brand',
      keywordRole: roleIdx !== -1 ? parseRole(r[roleIdx]) : 'Primary',
      groupName,
      targetUrl,
      priority: priorityIdx !== -1 ? parsePriority(r[priorityIdx]) : 'Medium',
      status: statusIdx !== -1 ? parseStatus(r[statusIdx]) : 'New',
      notes: notesIdx !== -1 ? (r[notesIdx] ?? '').trim() : '',
      currentPosition: null,
      previousPosition: null,
      starred: false,
    });
  }

  return {
    rows,
    warnings,
    detectedColumns: headerRow,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportKeywordsToCsv(
  keywords: Keyword[],
  clusterNameMap: Record<string, string>,
  currency: string
): string {
  const headers = [
    'Keyword',
    'Search Intent',
    'Search Volume',
    'Keyword Difficulty',
    `CPC (${currency})`,
    'Brand Type',
    'Primary or Secondary',
    'Keyword Group',
    'Target URL',
    'Priority',
    'Status',
    'Notes',
    'Data Source',
    'Updated Date',
  ];

  const lines = keywords.map((k) =>
    [
      escapeCsvCell(k.term),
      escapeCsvCell(k.intent),
      escapeCsvCell(k.searchVolume),
      escapeCsvCell(k.difficulty),
      escapeCsvCell(k.cpc !== null ? k.cpc.toFixed(2) : null),
      escapeCsvCell(k.brandType),
      escapeCsvCell(k.keywordRole),
      escapeCsvCell(k.clusterId ? clusterNameMap[k.clusterId] ?? 'Ungrouped' : 'Ungrouped'),
      escapeCsvCell(k.targetUrl ?? ''),
      escapeCsvCell(k.priority),
      escapeCsvCell(k.status),
      escapeCsvCell(k.notes),
      escapeCsvCell(k.isDemoData ? 'Demo Data' : 'Workspace'),
      escapeCsvCell(k.updatedAt),
    ].join(',')
  );

  return [headers.join(','), ...lines].join('\n');
}

export function generateSampleKeywordCsv(): string {
  const rows = [
    [
      'Keyword',
      'Search Intent',
      'Search Volume',
      'Keyword Difficulty',
      'CPC',
      'Brand Type',
      'Primary or Secondary',
      'Keyword Group',
      'Target URL',
      'Priority',
      'Status',
      'Notes',
    ],
    [
      'enterprise technical seo audit',
      'Commercial',
      '2900',
      '48',
      '14.80',
      'Non-Brand',
      'Primary',
      'Technical Audit & Migrations',
      '/services/technical-seo-audit',
      'High',
      'Targeting',
      'Imported priority service term',
    ],
    [
      'international hreflang migration guide',
      'Informational',
      '',
      '',
      '',
      'Non-Brand',
      'Secondary',
      'Technical Audit & Migrations',
      '/guides/hreflang-migration',
      'Medium',
      'Content Planned',
      'Volume and KD left blank intentionally',
    ],
    [
      'peakrank seo case studies',
      'Navigational',
      '390',
      '15',
      '2.10',
      'Brand',
      'Primary',
      'Enterprise SEO Services',
      '/case-studies',
      'Low',
      'Ranking',
      'Brand term',
    ],
  ];

  return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
}
