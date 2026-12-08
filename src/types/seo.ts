export type NavPage =
  | 'dashboard'
  | 'projects'
  | 'keyword-research'
  | 'keyword-mapping'
  | 'content-studio'
  | 'technical-audit'
  | 'onpage-checker'
  | 'competitor-analysis'
  | 'seo-performance'
  | 'seo-planner'
  | 'settings';

export type ProjectStatus = 'Active' | 'Needs Review' | 'Paused';
export type WebsiteType =
  | 'SEO Agency'
  | 'E-commerce'
  | 'Tech Blog'
  | 'SaaS'
  | 'Editorial'
  | 'Lead Gen'
  | 'Marketplace';

export interface Project {
  id: string;
  name: string;
  websiteUrl: string;
  domain: string;
  description: string;
  status: ProjectStatus;
  targetCountry: string;
  targetLanguage: string;
  industry: string;
  websiteType: WebsiteType;
  competitorWebsites: string[];
  gscConnected: boolean;
  lastCrawled: string;
  createdAt: string;
  organicClicks30d: number;
  organicImpressions30d: number;
  avgCtr: number;
  avgPosition: number;
  clicksDeltaPct: number;
  impressionsDeltaPct: number;
}

export type SearchIntent =
  | 'Informational'
  | 'Navigational'
  | 'Commercial'
  | 'Transactional'
  | 'Unknown';

export type KeywordPriority = 'High' | 'Medium' | 'Low';
export type KeywordBrandType = 'Brand' | 'Non-Brand';
export type KeywordRole = 'Primary' | 'Secondary';
export type KeywordStatus = 'New' | 'Targeting' | 'Content Planned' | 'Ranking' | 'Paused';

export interface KeywordCluster {
  id: string;
  projectId: string;
  name: string;
  pillarTopic: string;
}

export interface Keyword {
  id: string;
  projectId: string;
  term: string;
  searchVolume: number | null;
  difficulty: number | null; // 0 - 100
  cpc: number | null;
  intent: SearchIntent;
  brandType: KeywordBrandType;
  keywordRole: KeywordRole;
  clusterId: string | null;
  currentPosition: number | null;
  previousPosition: number | null;
  targetUrl: string | null;
  priority: KeywordPriority;
  status: KeywordStatus;
  notes: string;
  isDemoData?: boolean;
  starred: boolean;
  updatedAt: string;
}

export type MappingStatus = 'Mapped' | 'Needs Update' | 'Cannibalization Risk' | 'Unmapped';
export type FunnelStage = 'TOFU' | 'MOFU' | 'BOFU';

export interface KeywordMappingItem {
  id: string;
  projectId: string;
  targetUrl: string;
  pageTitle: string;
  primaryKeyword: string;
  primaryKeywords?: string[];
  secondaryKeywords: string[];
  pageType: 'Landing Page' | 'Blog Guide' | 'Category' | 'Product' | 'Comparison';
  funnelStage: FunnelStage;
  status: MappingStatus;
  monthlyTrafficEst: number;
  notes?: string;
}

export type ContentStatus =
  | 'Idea'
  | 'Brief'
  | 'Writing'
  | 'Review'
  | 'Published'
  | 'Updating'
  | 'Archived';

export type ContentType =
  | 'Blog Post'
  | 'Guide'
  | 'Landing Page'
  | 'Comparison'
  | 'Product Page'
  | 'Case Study';

export type ContentPriority = 'High' | 'Medium' | 'Low';

export interface ContentOutlineSection {
  id: string;
  level: 'H2' | 'H3';
  heading: string;
  notes: string;
}

export interface ContentItem {
  id: string;
  projectId: string;
  title: string;
  slug: string;
  targetKeyword: string;
  secondaryKeywords: string[];
  clusterId: string | null;
  contentType: ContentType;
  status: ContentStatus;
  priority: ContentPriority;
  assignee: string;
  dueDate: string;
  publishedDate: string | null;
  targetWordCount: number;
  currentWordCount: number;
  searchIntent: SearchIntent;
  targetAudience: string;
  contentObjective: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  internalLinks: string[];
  outline: ContentOutlineSection[];
  editorialNotes: string;
  ctaGoal: string;
  updatedAt: string;
}

export type IssueSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Notice';
export type IssueCategory =
  | 'Indexability'
  | 'Metadata'
  | 'Content'
  | 'Internal Linking'
  | 'HTTP Status'
  | 'Canonical'
  | 'Images'
  | 'Structured Data';
export type IssueStatus = 'Open' | 'In Progress' | 'Fixed';

export interface AffectedUrlItem {
  url: string;
  httpStatus: number;
  urlStatus: string;
}

export interface TechnicalIssue {
  id: string;
  projectId: string;
  title: string;
  description: string;
  whyItMatters: string;
  recommendation: string;
  severity: IssueSeverity;
  category: IssueCategory;
  affectedUrlsCount: number;
  sampleUrl: string;
  affectedUrls: AffectedUrlItem[];
  status: IssueStatus;
  detectedAt: string;
}

export interface CrawlConfig {
  startingUrl: string;
  maxUrls: number;
  crawlDepth: number;
  respectRobotsTxt: boolean;
  includeSubdomains: boolean;
  requestDelayMs: number;
}

export interface AuditRunIssueSnapshot {
  issueId: string;
  title: string;
  severity: IssueSeverity;
  category: IssueCategory;
  affectedUrlsCount: number;
  status: IssueStatus;
}

export type AuditRunStatus = 'Completed' | 'Completed with Warnings' | 'Partial';

export interface AuditRun {
  id: string;
  projectId: string;
  crawlDate: string;
  crawledUrlsCount: number;
  totalIssuesCount: number;
  healthScore: number;
  durationSec: number;
  status: AuditRunStatus;
  config: CrawlConfig;
  issuesSnapshot: AuditRunIssueSnapshot[];
}

export interface CrawlPage {
  id: string;
  projectId: string;
  url: string;
  statusCode: number;
  indexable: boolean;
  title: string;
  titleLength: number;
  metaDescLength: number;
  h1Count: number;
  wordCount: number;
  loadTimeMs: number;
  canonicalStatus: 'Valid' | 'Missing' | 'Mismatch';
  depth: number;
}

export interface OnPageProfile {
  id: string;
  projectId: string;
  url: string;
  targetKeyword: string;
  titleTag: string;
  metaDescription: string;
  h1: string;
  h2List: string[];
  wordCount: number;
  internalLinksCount: number;
  externalLinksCount: number;
  imagesTotal: number;
  imagesWithAlt: number;
  hasSchema: boolean;
  hasCanonical: boolean;
  keywordInFirstParagraph: boolean;
  lastChecked: string;
}

export interface Competitor {
  id: string;
  projectId: string;
  domain: string;
  name: string;
  domainRating: number;
  estMonthlyTraffic: number;
  rankingKeywords: number;
  commonKeywords: number;
  visibilityShare: number;
}

export interface CompetitorGapKeyword {
  id: string;
  projectId: string;
  term: string;
  searchVolume: number;
  difficulty: number;
  intent: SearchIntent;
  competitorDomain: string;
  competitorRank: number;
  ourRank: number | null;
  addedToResearch: boolean;
}

export interface PerformancePoint {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface QueryPerformance {
  id: string;
  projectId: string;
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  positionChange: number;
  device: 'Desktop' | 'Mobile' | 'Tablet';
}

export interface PagePerformance {
  id: string;
  projectId: string;
  url: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  clicksChangePct: number;
  impressionsChangePct: number;
}

export interface CountryPerformance {
  id: string;
  projectId: string;
  country: string;
  countryCode: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  sharePct: number;
}

export interface DevicePerformance {
  device: 'Desktop' | 'Mobile' | 'Tablet';
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  sharePct: number;
}

export type TaskStatus = 'Backlog' | 'To Do' | 'In Progress' | 'Done' | 'Cancelled';
export type TaskPriority = 'Critical' | 'High' | 'Medium' | 'Low';
export type TaskCategory = 'Technical' | 'Content' | 'Keywords' | 'Off-page';

export interface SeoTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  createdAt: string;
  relatedUrl: string;
  relatedKeyword: string;
  relatedContentId: string | null;
  relatedIssueId: string | null;
  linkedRef: string;
  assignee: string;
}

export interface ActivityItem {
  id: string;
  projectId: string;
  action: string;
  target: string;
  timestamp: string;
  actor: string;
  module: NavPage;
}

export interface NotificationItem {
  id: string;
  projectId: string;
  title: string;
  detail: string;
  timeAgo: string;
  read: boolean;
  targetPage: NavPage;
}

export interface WorkspaceSettings {
  profileName: string;
  profileRole: string;
  profileEmail: string;
  currency: 'USD' | 'EUR' | 'GBP';
  tableDensity: 'comfortable' | 'compact';
  weeklyDigest: boolean;
  issueAlerts: boolean;
  defaultCrawlDepth: number;
  defaultCountry: string;
  defaultLanguage: string;
  defaultWebsiteType: WebsiteType;
  defaultMaxCrawlUrls: number;
  defaultRespectRobotsTxt: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}
