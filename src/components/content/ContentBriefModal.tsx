import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Link2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ContentItem,
  ContentOutlineSection,
  ContentPriority,
  ContentStatus,
  ContentType,
  Keyword,
  KeywordCluster,
  SearchIntent,
} from '../../types/seo';
import { Modal } from '../ui/Modal';
import { useI18n } from '../../i18n/I18nContext';
import {
  CONTENT_PRIORITIES,
  CONTENT_STATUSES,
  CONTENT_TYPES,
  SEARCH_INTENTS,
} from './contentConstants';

interface ContentBriefModalProps {
  item: ContentItem | null;
  onClose: () => void;
  projectDomain: string;
  projectClusters: KeywordCluster[];
  projectKeywords: Keyword[];
  suggestedInternalUrls: string[];
  onSave: (id: string, updates: Partial<ContentItem>) => void;
}

export const ContentBriefModal: React.FC<ContentBriefModalProps> = ({
  item,
  onClose,
  projectDomain,
  projectClusters,
  projectKeywords,
  suggestedInternalUrls,
  onSave,
}) => {
  const { t, tEnum } = useI18n();
  const [title, setTitle] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [secondaryKeywords, setSecondaryKeywords] = useState<string[]>([]);
  const [secondaryDraft, setSecondaryDraft] = useState('');
  const [clusterId, setClusterId] = useState<string>('');
  const [contentType, setContentType] = useState<ContentType>('Guide');
  const [status, setStatus] = useState<ContentStatus>('Brief');
  const [priority, setPriority] = useState<ContentPriority>('Medium');
  const [searchIntent, setSearchIntent] = useState<SearchIntent>('Informational');
  const [assignee, setAssignee] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [publishedDate, setPublishedDate] = useState('');
  const [currentWords, setCurrentWords] = useState(0);
  const [targetWords, setTargetWords] = useState(1800);

  const [targetAudience, setTargetAudience] = useState('');
  const [contentObjective, setContentObjective] = useState('');
  const [h1, setH1] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [internalLinks, setInternalLinks] = useState<string[]>([]);
  const [linkDraft, setLinkDraft] = useState('');
  const [outline, setOutline] = useState<ContentOutlineSection[]>([]);
  const [editorialNotes, setEditorialNotes] = useState('');
  const [ctaGoal, setCtaGoal] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!item) return;
    setError('');
    setSecondaryDraft('');
    setLinkDraft('');
    setTitle(item.title);
    setTargetKeyword(item.targetKeyword);
    setSecondaryKeywords(item.secondaryKeywords);
    setClusterId(item.clusterId ?? '');
    setContentType(item.contentType);
    setStatus(item.status);
    setPriority(item.priority);
    setSearchIntent(item.searchIntent);
    setAssignee(item.assignee);
    setDueDate(item.dueDate);
    setPublishedDate(item.publishedDate ?? '');
    setCurrentWords(item.currentWordCount);
    setTargetWords(item.targetWordCount);
    setTargetAudience(item.targetAudience);
    setContentObjective(item.contentObjective);
    setH1(item.h1);
    setMetaTitle(item.metaTitle);
    setMetaDescription(item.metaDescription);
    setSlug(item.slug);
    setInternalLinks(item.internalLinks);
    setOutline(item.outline);
    setEditorialNotes(item.editorialNotes);
    setCtaGoal(item.ctaGoal);
  }, [item]);

  const keywordSuggestions = useMemo(() => {
    const used = new Set([
      targetKeyword.trim().toLowerCase(),
      ...secondaryKeywords.map((s) => s.toLowerCase()),
    ]);
    return projectKeywords
      .filter((k) => !used.has(k.term.toLowerCase()))
      .sort((a, b) => {
        const aMatch = clusterId && a.clusterId === clusterId ? 1 : 0;
        const bMatch = clusterId && b.clusterId === clusterId ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 6);
  }, [projectKeywords, targetKeyword, secondaryKeywords, clusterId]);

  const linkSuggestions = useMemo(() => {
    const used = new Set(internalLinks.map((l) => l.toLowerCase()));
    const currentSlug = slug.trim().toLowerCase();
    return suggestedInternalUrls
      .filter((u) => u.toLowerCase() !== currentSlug && !used.has(u.toLowerCase()))
      .slice(0, 6);
  }, [suggestedInternalUrls, internalLinks, slug]);

  const addSecondaryKeyword = (raw?: string) => {
    const val = (raw ?? secondaryDraft).trim();
    if (!val) return;
    if (
      val.toLowerCase() === targetKeyword.trim().toLowerCase() ||
      secondaryKeywords.some((s) => s.toLowerCase() === val.toLowerCase())
    ) {
      setSecondaryDraft('');
      return;
    }
    setSecondaryKeywords((prev) => [...prev, val]);
    if (!raw) setSecondaryDraft('');
  };

  const addInternalLink = (raw?: string) => {
    const val = (raw ?? linkDraft).trim();
    if (!val) return;
    const normalized = val.startsWith('/') || /^https?:\/\//i.test(val) ? val : `/${val}`;
    if (internalLinks.some((l) => l.toLowerCase() === normalized.toLowerCase())) {
      setLinkDraft('');
      return;
    }
    setInternalLinks((prev) => [...prev, normalized]);
    if (!raw) setLinkDraft('');
  };

  const addOutlineSection = (level: 'H2' | 'H3' = 'H2') => {
    setOutline((prev) => [
      ...prev,
      {
        id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        level,
        heading:
          level === 'H2'
            ? t('content.briefModal.fields.newH2Heading')
            : t('content.briefModal.fields.newH3Heading'),
        notes: '',
      },
    ]);
  };

  const moveOutlineSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= outline.length) return;
    setOutline((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    if (title.trim().length < 3) {
      setError(t('content.briefModal.errors.titleTooShort'));
      return;
    }
    if (targetKeyword.trim().length < 2) {
      setError(t('content.briefModal.errors.keywordRequired'));
      return;
    }
    const cleanSlug = slug.trim() || item.slug;
    const normalizedSlug = cleanSlug.startsWith('/') ? cleanSlug : `/${cleanSlug}`;

    onSave(item.id, {
      title: title.trim(),
      targetKeyword: targetKeyword.trim(),
      secondaryKeywords,
      clusterId: clusterId || null,
      contentType,
      status,
      priority,
      searchIntent,
      assignee: assignee.trim() || item.assignee,
      dueDate,
      publishedDate: publishedDate.trim() || null,
      currentWordCount: Math.max(0, Number(currentWords) || 0),
      targetWordCount: Math.max(100, Number(targetWords) || 1800),
      targetAudience: targetAudience.trim(),
      contentObjective: contentObjective.trim(),
      h1: h1.trim() || title.trim(),
      metaTitle: metaTitle.trim(),
      metaDescription: metaDescription.trim(),
      slug: normalizedSlug,
      internalLinks,
      outline,
      editorialNotes: editorialNotes.trim(),
      ctaGoal: ctaGoal.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={item ? t('content.briefModal.title') : ''}
      subtitle={
        item
          ? t('content.briefModal.subtitle', {
              domain: projectDomain,
              slug: slug || item.slug,
              date: item.updatedAt,
            })
          : ''
      }
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('content.briefModal.cancel')}
          </button>
          <button
            type="submit"
            form="brief-editor-form"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t('content.briefModal.saveBrief')}
          </button>
        </>
      }
    >
      <form id="brief-editor-form" onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Workflow & Assignment Strip */}
        <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('content.briefModal.sections.workflow')}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.status')}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {CONTENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {tEnum('contentStatus', s)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.contentType')}
              </label>
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value as ContentType)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {tEnum('contentType', ct)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.priority')}
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ContentPriority)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {CONTENT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {tEnum('contentPriority', p)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.keywordGroup')}
              </label>
              <select
                value={clusterId}
                onChange={(e) => setClusterId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="">{t('content.briefModal.fields.ungrouped')}</option>
                {projectClusters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.assignee')}
              </label>
              <input
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.deadline')}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.publishedDate')}
              </label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.currentWords')}
              </label>
              <input
                type="number"
                min={0}
                value={currentWords}
                onChange={(e) => setCurrentWords(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.targetWords')}
              </label>
              <input
                type="number"
                min={100}
                value={targetWords}
                onChange={(e) => setTargetWords(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </section>

        {/* Core Brief Strategy */}
        <section className="space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('content.briefModal.sections.strategy')}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.briefModal.fields.contentTitle')}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.primaryKeyword')}
              </label>
              <input
                type="text"
                value={targetKeyword}
                onChange={(e) => {
                  setTargetKeyword(e.target.value);
                  setError('');
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.searchIntent')}
              </label>
              <select
                value={searchIntent}
                onChange={(e) => setSearchIntent(e.target.value as SearchIntent)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {SEARCH_INTENTS.map((i) => (
                  <option key={i} value={i}>
                    {tEnum('searchIntent', i)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.briefModal.fields.secondaryKeywords')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={secondaryDraft}
                onChange={(e) => setSecondaryDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSecondaryKeyword();
                  }
                }}
                placeholder={t('content.briefModal.fields.secondaryPlaceholder')}
                className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => addSecondaryKeyword()}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {t('content.briefModal.fields.addButton')}
              </button>
            </div>
            {secondaryKeywords.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {secondaryKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {kw}
                    <button
                      type="button"
                      onClick={() =>
                        setSecondaryKeywords((prev) => prev.filter((item) => item !== kw))
                      }
                      aria-label={t('content.briefModal.fields.removeItemAria', { value: kw })}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {keywordSuggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">
                  {t('content.briefModal.fields.suggestedKeywords')}
                </span>
                {keywordSuggestions.map((kw) => (
                  <button
                    key={kw.id}
                    type="button"
                    onClick={() => addSecondaryKeyword(kw.term)}
                    className="rounded border border-dashed border-slate-300 px-1.5 py-0.5 text-[11px] text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    + {kw.term}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.targetAudience')}
              </label>
              <textarea
                rows={2}
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder={t('content.briefModal.fields.targetAudiencePlaceholder')}
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.contentObjective')}
              </label>
              <textarea
                rows={2}
                value={contentObjective}
                onChange={(e) => setContentObjective(e.target.value)}
                placeholder={t('content.briefModal.fields.contentObjectivePlaceholder')}
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        </section>

        {/* On-Page SEO Metadata & URL */}
        <section className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('content.briefModal.sections.serp')}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.suggestedUrl')}
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={t('content.briefModal.fields.suggestedUrlPlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.h1Headline')}
              </label>
              <input
                type="text"
                value={h1}
                onChange={(e) => setH1(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label className="font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.suggestedTitle')}
              </label>
              <span
                className={`tabular-nums ${
                  metaTitle.length > 60
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-400'
                }`}
              >
                {t('content.briefModal.fields.metaTitleCount', { count: metaTitle.length })}
              </span>
            </div>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label className="font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.metaDescription')}
              </label>
              <span
                className={`tabular-nums ${
                  metaDescription.length > 160
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-400'
                }`}
              >
                {t('content.briefModal.fields.metaDescriptionCount', {
                  count: metaDescription.length,
                })}
              </span>
            </div>
            <textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </section>

        {/* Editable Heading Outline */}
        <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('content.briefModal.sections.outline', { count: outline.length })}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('content.briefModal.fields.outlineSubtitle')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => addOutlineSection('H2')}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('content.briefModal.fields.addH2')}
              </button>
              <button
                type="button"
                onClick={() => addOutlineSection('H3')}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('content.briefModal.fields.addH3')}
              </button>
            </div>
          </div>

          {outline.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {t('content.briefModal.fields.outlineEmpty')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {outline.map((sec, idx) => (
                <div
                  key={sec.id}
                  className={`flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50 sm:flex-row sm:items-start ${
                    sec.level === 'H3' ? 'sm:ml-6 border-l-2 border-l-blue-400 dark:border-l-blue-600' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 text-center text-xs font-medium tabular-nums text-slate-400">
                      {idx + 1}.
                    </span>
                    <select
                      value={sec.level}
                      onChange={(e) => {
                        const val = e.target.value as 'H2' | 'H3';
                        setOutline((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, level: val } : s))
                        );
                      }}
                      aria-label={t('content.briefModal.fields.headingLevelAria', {
                        index: idx + 1,
                      })}
                      className="h-9 w-16 shrink-0 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="H2">H2</option>
                      <option value="H3">H3</option>
                    </select>
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOutline((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, heading: val } : s))
                        );
                      }}
                      placeholder={t('content.briefModal.fields.sectionHeadingPlaceholder')}
                      className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      value={sec.notes}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOutline((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, notes: val } : s))
                        );
                      }}
                      placeholder={t('content.briefModal.fields.sectionNotesPlaceholder')}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    />
                  </div>

                  <div className="flex items-center gap-1 self-end sm:self-start">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveOutlineSection(idx, -1)}
                      aria-label={t('content.briefModal.fields.moveUpAria', { index: idx + 1 })}
                      title={t('content.briefModal.fields.moveUpTooltip')}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === outline.length - 1}
                      onClick={() => moveOutlineSection(idx, 1)}
                      aria-label={t('content.briefModal.fields.moveDownAria', { index: idx + 1 })}
                      title={t('content.briefModal.fields.moveDownTooltip')}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutline((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={t('content.briefModal.fields.deleteSectionAria', {
                        index: idx + 1,
                      })}
                      title={t('content.briefModal.fields.deleteSectionTooltip')}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Internal Linking Suggestions & Editorial Notes */}
        <section className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('content.briefModal.sections.linkingAndNotes')}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.briefModal.fields.internalLinkingLabel')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={linkDraft}
                onChange={(e) => setLinkDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addInternalLink();
                  }
                }}
                placeholder={t('content.briefModal.fields.internalLinkPlaceholder')}
                className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => addInternalLink()}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {t('content.briefModal.fields.addLink')}
              </button>
            </div>
            {internalLinks.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {internalLinks.map((link) => (
                  <span
                    key={link}
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50/70 px-2 py-0.5 font-mono text-xs text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300"
                  >
                    <Link2 className="h-3 w-3 shrink-0" />
                    {link}
                    <button
                      type="button"
                      onClick={() =>
                        setInternalLinks((prev) => prev.filter((item) => item !== link))
                      }
                      aria-label={t('content.briefModal.fields.removeItemAria', { value: link })}
                      className="text-blue-400 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {linkSuggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">
                  {t('content.briefModal.fields.projectUrls')}
                </span>
                {linkSuggestions.map((url) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => addInternalLink(url)}
                    className="rounded border border-dashed border-slate-300 px-1.5 py-0.5 font-mono text-[11px] text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    + {url}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.editorialNotes')}
              </label>
              <textarea
                rows={3}
                value={editorialNotes}
                onChange={(e) => setEditorialNotes(e.target.value)}
                placeholder={t('content.briefModal.fields.editorialNotesPlaceholder')}
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('content.briefModal.fields.ctaGoal')}
              </label>
              <input
                type="text"
                value={ctaGoal}
                onChange={(e) => setCtaGoal(e.target.value)}
                placeholder={t('content.briefModal.fields.ctaGoalPlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        </section>
      </form>
    </Modal>
  );
};
