import {
  ContentOutlineSection,
  ContentPriority,
  ContentStatus,
  ContentType,
  Keyword,
  KeywordCluster,
  SearchIntent,
} from '../../types/seo';

export const CONTENT_STATUSES: ContentStatus[] = [
  'Idea',
  'Brief',
  'Writing',
  'Review',
  'Published',
  'Updating',
  'Archived',
];

export const CONTENT_TYPES: ContentType[] = [
  'Blog Post',
  'Guide',
  'Landing Page',
  'Comparison',
  'Product Page',
  'Case Study',
];

export const CONTENT_PRIORITIES: ContentPriority[] = ['High', 'Medium', 'Low'];

export const SEARCH_INTENTS: SearchIntent[] = [
  'Informational',
  'Commercial',
  'Transactional',
  'Navigational',
  'Unknown',
];

export function contentStatusTone(
  status: ContentStatus
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  if (status === 'Published') return 'success';
  if (status === 'Brief' || status === 'Review') return 'info';
  if (status === 'Writing' || status === 'Updating') return 'warning';
  return 'neutral';
}

export function contentPriorityStyle(priority: ContentPriority): string {
  if (priority === 'High') {
    return 'text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/40 dark:border-red-900/60';
  }
  if (priority === 'Medium') {
    return 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-900/60';
  }
  return 'text-slate-600 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700';
}

export function slugifyKeywordOrTitle(value: string, contentType: ContentType = 'Guide'): string {
  const prefix =
    contentType === 'Landing Page'
      ? '/solutions'
      : contentType === 'Product Page'
      ? '/products'
      : contentType === 'Comparison'
      ? '/compare'
      : contentType === 'Case Study'
      ? '/case-studies'
      : contentType === 'Blog Post'
      ? '/blog'
      : '/guides';

  const clean = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return `${prefix}/${clean || 'new-page'}`;
}

export function toTitleCase(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export function inferContentTypeFromKeyword(kw: Keyword): ContentType {
  const term = kw.term.toLowerCase();
  if (term.includes('vs') || term.includes('comparison') || term.includes('alternative')) {
    return 'Comparison';
  }
  if (term.includes('case study') || term.includes('case studies')) {
    return 'Case Study';
  }
  if (kw.intent === 'Transactional') return 'Landing Page';
  if (kw.intent === 'Commercial') return 'Comparison';
  if (term.includes('guide') || term.includes('checklist') || term.includes('playbook')) {
    return 'Guide';
  }
  return 'Blog Post';
}

import { TranslateFn } from '../../i18n/types';

export function buildMockOutlineForKeyword(
  term: string,
  intent: SearchIntent,
  t?: TranslateFn
): ContentOutlineSection[] {
  const clean = term.trim() || 'Topic';
  const topic = toTitleCase(clean);
  const now = Date.now();
  if (intent === 'Commercial' || intent === 'Transactional') {
    return [
      {
        id: `sec-${now}-1`,
        level: 'H2',
        heading: t
          ? t('content.constants.commercialHeading', { topic })
          : `How ${topic} Solves Core Team Bottlenecks`,
        notes: t
          ? t('content.constants.commercialNotes')
          : 'Lead with measurable business outcomes and key selection criteria.',
      },
      {
        id: `sec-${now}-2`,
        level: 'H2',
        heading: t
          ? t('content.constants.commercialHeading2')
          : 'Key Capabilities & Evaluation Checklist',
        notes: t
          ? t('content.constants.commercialNotes2')
          : 'Include structured feature comparison table and security/compliance notes.',
      },
      {
        id: `sec-${now}-3`,
        level: 'H3',
        heading: t
          ? t('content.constants.commercialHeading3')
          : 'Implementation Timeline & Team Onboarding',
        notes: t
          ? t('content.constants.commercialNotes3')
          : 'Clarify time-to-value and integration requirements.',
      },
      {
        id: `sec-${now}-4`,
        level: 'H2',
        heading: t
          ? t('content.constants.commercialHeading4')
          : 'Frequently Asked Questions',
        notes: t
          ? t('content.constants.commercialNotes4')
          : 'Address pricing, migration, and support SLAs.',
      },
    ];
  }

  return [
    {
      id: `sec-${now}-1`,
      level: 'H2',
      heading: t
        ? t('content.constants.infoHeading', { topic })
        : `What Is ${topic} and Why It Matters`,
      notes: t
        ? t('content.constants.infoNotes')
        : 'Define the topic clearly in the opening 100 words for featured snippet alignment.',
    },
    {
      id: `sec-${now}-2`,
      level: 'H2',
      heading: t
        ? t('content.constants.infoHeading2')
        : 'Step-by-Step Implementation Framework',
      notes: t
        ? t('content.constants.infoNotes2')
        : 'Walk through practical steps with concrete examples.',
    },
    {
      id: `sec-${now}-3`,
      level: 'H3',
      heading: t ? t('content.constants.infoHeading3') : 'Common Pitfalls to Avoid',
      notes: t
        ? t('content.constants.infoNotes3')
        : 'Highlight real edge cases practitioners run into.',
    },
    {
      id: `sec-${now}-4`,
      level: 'H2',
      heading: t ? t('content.constants.infoHeading4') : 'Checklist & Next Steps',
      notes: t
        ? t('content.constants.infoNotes4')
        : 'Summarize key takeaways and link to related product/service pages.',
    },
  ];
}

export function buildDefaultsFromKeyword(
  kw: Keyword,
  projectName: string,
  allProjectKeywords: Keyword[],
  clusters: KeywordCluster[],
  t?: TranslateFn,
  localizedContentType?: string
) {
  const contentType = inferContentTypeFromKeyword(kw);
  const titleBase = toTitleCase(kw.term);
  const suggestedTitle =
    kw.intent === 'Transactional'
      ? t
        ? t('content.constants.titleTransactional', { topic: titleBase })
        : `${titleBase} — Solutions & Capabilities`
      : kw.intent === 'Commercial'
      ? t
        ? t('content.constants.titleCommercial', { topic: titleBase })
        : `${titleBase}: Comparison & Buyer's Guide`
      : t
      ? t('content.constants.titleDefault', { topic: titleBase })
      : `${titleBase}: Complete Practical Guide`;

  const relatedSecondaries = allProjectKeywords
    .filter(
      (other) =>
        other.id !== kw.id &&
        ((kw.clusterId && other.clusterId === kw.clusterId) ||
          (kw.targetUrl && other.targetUrl === kw.targetUrl))
    )
    .slice(0, 4)
    .map((o) => o.term);

  const clusterName = clusters.find((c) => c.id === kw.clusterId)?.name;
  const typeLabel = (localizedContentType || contentType).toLowerCase();

  return {
    title: suggestedTitle,
    slug: kw.targetUrl || slugifyKeywordOrTitle(kw.term, contentType),
    targetKeyword: kw.term,
    secondaryKeywords: relatedSecondaries,
    clusterId: kw.clusterId,
    contentType,
    priority: kw.priority,
    searchIntent: kw.intent,
    targetAudience: clusterName
      ? t
        ? t('content.constants.audienceCluster', { cluster: clusterName.toLowerCase() })
        : `Practitioners and decision-makers researching ${clusterName.toLowerCase()}.`
      : t
      ? t('content.constants.audienceTerm', { term: kw.term })
      : `Readers searching for "${kw.term}".`,
    contentObjective:
      kw.intent === 'Transactional' || kw.intent === 'Commercial'
        ? t
          ? t('content.constants.objectiveConversion', { term: kw.term })
          : `Capture high-intent search demand for "${kw.term}" and convert qualified visitors.`
        : t
        ? t('content.constants.objectiveRanking', { term: kw.term })
        : `Rank in top 3 for "${kw.term}" and route organic readers to commercial pages.`,
    h1: suggestedTitle,
    metaTitle: `${suggestedTitle} | ${projectName}`.slice(0, 65),
    metaDescription: (t
      ? relatedSecondaries[0]
        ? t('content.constants.metaDescriptionPair', {
            type: typeLabel,
            term: kw.term,
            secondary: relatedSecondaries[0],
            project: projectName,
          })
        : t('content.constants.metaDescriptionSingle', {
            type: typeLabel,
            term: kw.term,
            project: projectName,
          })
      : `Actionable ${typeLabel} covering ${kw.term}${
          relatedSecondaries[0] ? ` and ${relatedSecondaries[0]}` : ''
        } for ${projectName}.`
    ).slice(0, 160),
    outline: buildMockOutlineForKeyword(kw.term, kw.intent, t),
  };
}
