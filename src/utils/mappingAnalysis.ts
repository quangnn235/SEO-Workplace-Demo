import {
  ContentItem,
  CrawlPage,
  Keyword,
  KeywordCluster,
  KeywordMappingItem,
  PagePerformance,
  SearchIntent,
} from '../types/seo';

export type EffectiveMappingStatus =
  | 'Mapped'
  | 'Unmapped'
  | 'Needs Update'
  | 'Multiple Primary'
  | 'Multi-URL Overlap'
  | 'Cannibalization Risk';

export interface KeywordUrlAssignment {
  mappingId: string;
  targetUrl: string;
  pageTitle: string;
  role: 'Primary' | 'Secondary';
  mappingStatus: KeywordMappingItem['status'];
  secondaryCountOnUrl: number;
  primaryCountOnUrl: number;
}

export interface KeywordMappingRow {
  key: string;
  keywordId: string | null;
  term: string;
  searchVolume: number | null;
  intent: SearchIntent;
  groupName: string;
  clusterId: string | null;
  primaryUrl: string | null;
  primaryMappingId: string | null;
  assignments: KeywordUrlAssignment[];
  roleIndicator: 'Primary' | 'Secondary' | 'Mixed (Primary & Secondary)' | 'Unmapped';
  secondaryKeywordCount: number;
  effectiveStatus: EffectiveMappingStatus;
}

export interface PotentialCannibalizationCase {
  id: string;
  keywordTerm: string;
  urls: KeywordUrlAssignment[];
  overlapLevel: 'Multiple Primary URLs' | 'Primary + Secondary Overlap' | 'Flagged Review';
  primaryCount: number;
  secondaryCount: number;
  summary: string;
}

export interface UnmappedUrlItem {
  url: string;
  source: 'Mapping Entry' | 'Site Crawl' | 'Content Studio' | 'GSC Pages';
  title: string;
  mappingId?: string;
}

export interface MappingAnalysisReport {
  unmappedKeywords: Keyword[];
  urlsWithMultiplePrimaries: Array<{
    mapping: KeywordMappingItem;
    primaries: string[];
  }>;
  keywordsOnMultipleUrls: Array<{
    term: string;
    assignments: KeywordUrlAssignment[];
  }>;
  urlsWithNoKeywords: UnmappedUrlItem[];
  potentialCannibalization: PotentialCannibalizationCase[];
}

export function getPrimaryKeywords(m: KeywordMappingItem): string[] {
  if (Array.isArray(m.primaryKeywords) && m.primaryKeywords.length > 0) {
    return m.primaryKeywords;
  }
  return m.primaryKeyword ? [m.primaryKeyword] : [];
}

export function buildKeywordMappingRows(
  keywords: Keyword[],
  mappings: KeywordMappingItem[],
  clusters: KeywordCluster[]
): {
  rows: KeywordMappingRow[];
  analysis: MappingAnalysisReport;
} {
  const clusterMap = new Map(clusters.map((c) => [c.id, c.name]));
  const keywordByLower = new Map(keywords.map((k) => [k.term.trim().toLowerCase(), k]));

  // Map termLower -> list of URL assignments
  const assignmentsByTerm = new Map<string, KeywordUrlAssignment[]>();
  const displayTermByLower = new Map<string, string>();

  mappings.forEach((m) => {
    const prims = getPrimaryKeywords(m);
    const secs = m.secondaryKeywords ?? [];

    prims.forEach((term) => {
      const lower = term.trim().toLowerCase();
      if (!lower) return;
      if (!displayTermByLower.has(lower)) displayTermByLower.set(lower, term.trim());
      const list = assignmentsByTerm.get(lower) ?? [];
      list.push({
        mappingId: m.id,
        targetUrl: m.targetUrl,
        pageTitle: m.pageTitle,
        role: 'Primary',
        mappingStatus: m.status,
        secondaryCountOnUrl: secs.length,
        primaryCountOnUrl: prims.length,
      });
      assignmentsByTerm.set(lower, list);
    });

    secs.forEach((term) => {
      const lower = term.trim().toLowerCase();
      if (!lower) return;
      if (!displayTermByLower.has(lower)) displayTermByLower.set(lower, term.trim());
      const list = assignmentsByTerm.get(lower) ?? [];
      list.push({
        mappingId: m.id,
        targetUrl: m.targetUrl,
        pageTitle: m.pageTitle,
        role: 'Secondary',
        mappingStatus: m.status,
        secondaryCountOnUrl: secs.length,
        primaryCountOnUrl: prims.length,
      });
      assignmentsByTerm.set(lower, list);
    });
  });

  // Collect all unique terms from projectKeywords + mappings
  const allLowerTerms = new Set<string>();
  keywords.forEach((k) => allLowerTerms.add(k.term.trim().toLowerCase()));
  assignmentsByTerm.forEach((_, lower) => allLowerTerms.add(lower));

  const rows: KeywordMappingRow[] = [];

  allLowerTerms.forEach((lower) => {
    const kw = keywordByLower.get(lower) ?? null;
    const term = kw?.term ?? displayTermByLower.get(lower) ?? lower;
    const assignments = assignmentsByTerm.get(lower) ?? [];

    const hasPrimary = assignments.some((a) => a.role === 'Primary');
    const hasSecondary = assignments.some((a) => a.role === 'Secondary');
    const roleIndicator: KeywordMappingRow['roleIndicator'] =
      assignments.length === 0
        ? 'Unmapped'
        : hasPrimary && hasSecondary
        ? 'Mixed (Primary & Secondary)'
        : hasPrimary
        ? 'Primary'
        : 'Secondary';

    const preferredAssignment =
      assignments.find((a) => a.role === 'Primary') ?? assignments[0] ?? null;

    const hasMultipleUrls = assignments.length > 1;
    const hasMultiPrimaryUrl = assignments.some((a) => a.primaryCountOnUrl > 1);
    const hasCannibalStatus = assignments.some((a) => a.mappingStatus === 'Cannibalization Risk');
    const hasNeedsUpdate = assignments.some((a) => a.mappingStatus === 'Needs Update');

    let effectiveStatus: EffectiveMappingStatus = 'Unmapped';
    if (assignments.length === 0) {
      effectiveStatus = 'Unmapped';
    } else if (hasMultipleUrls) {
      effectiveStatus = 'Multi-URL Overlap';
    } else if (hasMultiPrimaryUrl) {
      effectiveStatus = 'Multiple Primary';
    } else if (hasCannibalStatus) {
      effectiveStatus = 'Cannibalization Risk';
    } else if (hasNeedsUpdate) {
      effectiveStatus = 'Needs Update';
    } else {
      effectiveStatus = 'Mapped';
    }

    rows.push({
      key: kw?.id ?? `mapterm-${lower}`,
      keywordId: kw?.id ?? null,
      term,
      searchVolume: kw?.searchVolume ?? null,
      intent: kw?.intent ?? 'Unknown',
      groupName: kw?.clusterId ? clusterMap.get(kw.clusterId) ?? 'Ungrouped' : 'Ungrouped',
      clusterId: kw?.clusterId ?? null,
      primaryUrl: preferredAssignment?.targetUrl ?? null,
      primaryMappingId: preferredAssignment?.mappingId ?? null,
      assignments,
      roleIndicator,
      secondaryKeywordCount: preferredAssignment ? preferredAssignment.secondaryCountOnUrl : 0,
      effectiveStatus,
    });
  });

  // Sort mapped items first, then alphabetically
  rows.sort((a, b) => {
    if (a.assignments.length !== b.assignments.length) {
      return b.assignments.length - a.assignments.length;
    }
    return a.term.localeCompare(b.term);
  });

  // Analysis computations
  const unmappedKeywords = keywords.filter(
    (k) => (assignmentsByTerm.get(k.term.trim().toLowerCase()) ?? []).length === 0
  );

  const urlsWithMultiplePrimaries = mappings
    .map((m) => ({ mapping: m, primaries: getPrimaryKeywords(m) }))
    .filter((item) => item.primaries.length > 1);

  const keywordsOnMultipleUrls: MappingAnalysisReport['keywordsOnMultipleUrls'] = [];
  const potentialCannibalization: PotentialCannibalizationCase[] = [];

  assignmentsByTerm.forEach((assignments, lower) => {
    if (assignments.length > 1) {
      const term = keywordByLower.get(lower)?.term ?? displayTermByLower.get(lower) ?? lower;
      keywordsOnMultipleUrls.push({ term, assignments });

      const primaryUrls = assignments.filter((a) => a.role === 'Primary');
      const secondaryCount = assignments.length - primaryUrls.length;
      potentialCannibalization.push({
        id: `cann-${lower}`,
        keywordTerm: term,
        urls: assignments,
        overlapLevel:
          primaryUrls.length >= 2 ? 'Multiple Primary URLs' : 'Primary + Secondary Overlap',
        primaryCount: primaryUrls.length,
        secondaryCount,
        summary:
          primaryUrls.length >= 2
            ? `${primaryUrls.length} URLs target "${term}" as a Primary keyword.`
            : `"${term}" is mapped across ${assignments.length} URLs (${primaryUrls.length} primary, ${secondaryCount} secondary).`,
      });
    }
  });

  return {
    rows,
    analysis: {
      unmappedKeywords,
      urlsWithMultiplePrimaries,
      keywordsOnMultipleUrls,
      urlsWithNoKeywords: [], // Populated with site URL inventory in analyzeSiteUrls
      potentialCannibalization,
    },
  };
}

export function findUrlsWithNoMappedKeywords(
  mappings: KeywordMappingItem[],
  crawlPages: CrawlPage[],
  contentItems: ContentItem[],
  pagePerformance: PagePerformance[]
): UnmappedUrlItem[] {
  const mappedUrlSet = new Set<string>();
  const result: UnmappedUrlItem[] = [];
  const seenUrls = new Set<string>();

  // 1. Mapping entries that have 0 primary and 0 secondary keywords
  mappings.forEach((m) => {
    const norm = m.targetUrl.trim().toLowerCase();
    const totalKw = getPrimaryKeywords(m).length + (m.secondaryKeywords?.length ?? 0);
    if (totalKw > 0) {
      mappedUrlSet.add(norm);
    } else if (!seenUrls.has(norm)) {
      seenUrls.add(norm);
      result.push({
        url: m.targetUrl,
        source: 'Mapping Entry',
        title: m.pageTitle || m.targetUrl,
        mappingId: m.id,
      });
    }
  });

  // 2. Indexable crawl pages not mapped
  crawlPages.forEach((cp) => {
    const norm = cp.url.trim().toLowerCase();
    if (!cp.indexable) return;
    if (!mappedUrlSet.has(norm) && !seenUrls.has(norm)) {
      seenUrls.add(norm);
      result.push({
        url: cp.url,
        source: 'Site Crawl',
        title: cp.title || cp.url,
      });
    }
  });

  // 3. Content Studio slugs not mapped
  contentItems.forEach((ci) => {
    const norm = ci.slug.trim().toLowerCase();
    if (!norm) return;
    if (!mappedUrlSet.has(norm) && !seenUrls.has(norm)) {
      seenUrls.add(norm);
      result.push({
        url: ci.slug,
        source: 'Content Studio',
        title: ci.title,
      });
    }
  });

  // 4. GSC Page Performance URLs not mapped
  pagePerformance.forEach((pp) => {
    const norm = pp.url.trim().toLowerCase();
    if (!mappedUrlSet.has(norm) && !seenUrls.has(norm)) {
      seenUrls.add(norm);
      result.push({
        url: pp.url,
        source: 'GSC Pages',
        title: pp.url,
      });
    }
  });

  return result;
}

function escapeCsv(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportKeywordMappingsToCsv(rows: KeywordMappingRow[]): string {
  const headers = [
    'Keyword',
    'Target URLs',
    'Mapping Status',
    'Primary Indicator',
    'Secondary Keyword Count',
    'Search Intent',
    'Keyword Group',
    'Search Volume',
  ];

  const lines = rows.map((r) => [
    escapeCsv(r.term),
    escapeCsv(
      r.assignments.length > 0
        ? r.assignments.map((a) => `${a.targetUrl} (${a.role})`).join(' | ')
        : 'Unmapped'
    ),
    escapeCsv(r.effectiveStatus),
    escapeCsv(r.roleIndicator),
    escapeCsv(r.assignments.length > 0 ? r.secondaryKeywordCount : 0),
    escapeCsv(r.intent),
    escapeCsv(r.groupName),
    escapeCsv(r.searchVolume),
  ]);

  return [headers.join(','), ...lines.map((l) => l.join(','))].join('\n');
}
