import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  ContentItem,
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
  buildDefaultsFromKeyword,
  buildMockOutlineForKeyword,
  CONTENT_PRIORITIES,
  CONTENT_STATUSES,
  CONTENT_TYPES,
  inferContentTypeFromKeyword,
  SEARCH_INTENTS,
  slugifyKeywordOrTitle,
} from './contentConstants';

interface ContentFormModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'create' | 'edit' | 'from-keyword';
  initialItem?: ContentItem | null;
  presetStatus?: ContentStatus;
  projectName: string;
  defaultAssignee: string;
  projectKeywords: Keyword[];
  projectClusters: KeywordCluster[];
  existingContentItems: ContentItem[];
  onSaveCreate: (
    item: Omit<ContentItem, 'id' | 'projectId' | 'updatedAt'>,
    openBriefAfter: boolean
  ) => void;
  onSaveEdit: (id: string, updates: Partial<ContentItem>) => void;
}

export const ContentFormModal: React.FC<ContentFormModalProps> = ({
  open,
  onClose,
  mode,
  initialItem,
  presetStatus = 'Idea',
  projectName,
  defaultAssignee,
  projectKeywords,
  projectClusters,
  existingContentItems,
  onSaveCreate,
  onSaveEdit,
}) => {
  const { t, tEnum, formatNumber } = useI18n();
  const [selectedKeywordId, setSelectedKeywordId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [secondaryKeywords, setSecondaryKeywords] = useState<string[]>([]);
  const [secondaryInput, setSecondaryInput] = useState('');
  const [clusterId, setClusterId] = useState<string>('');
  const [contentType, setContentType] = useState<ContentType>('Guide');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState<ContentStatus>(presetStatus);
  const [priority, setPriority] = useState<ContentPriority>('Medium');
  const [searchIntent, setSearchIntent] = useState<SearchIntent>('Informational');
  const [assignee, setAssignee] = useState(defaultAssignee);
  const [dueDate, setDueDate] = useState('2026-12-22');
  const [publishedDate, setPublishedDate] = useState('');
  const [targetWordCount, setTargetWordCount] = useState('1800');
  const [openBriefAfter, setOpenBriefAfter] = useState(true);
  const [error, setError] = useState('');

  // Track which keywords already have a planned content item
  const plannedKeywordSet = useMemo(
    () => new Set(existingContentItems.map((c) => c.targetKeyword.trim().toLowerCase())),
    [existingContentItems]
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    setSecondaryInput('');
    if (mode === 'edit' && initialItem) {
      setSelectedKeywordId('');
      setTitle(initialItem.title);
      setTargetKeyword(initialItem.targetKeyword);
      setSecondaryKeywords(initialItem.secondaryKeywords);
      setClusterId(initialItem.clusterId ?? '');
      setContentType(initialItem.contentType);
      setSlug(initialItem.slug);
      setStatus(initialItem.status);
      setPriority(initialItem.priority);
      setSearchIntent(initialItem.searchIntent);
      setAssignee(initialItem.assignee);
      setDueDate(initialItem.dueDate);
      setPublishedDate(initialItem.publishedDate ?? '');
      setTargetWordCount(String(initialItem.targetWordCount));
      setOpenBriefAfter(false);
    } else {
      setSelectedKeywordId('');
      setTitle('');
      setTargetKeyword('');
      setSecondaryKeywords([]);
      setClusterId('');
      setContentType('Guide');
      setSlug('');
      setStatus(mode === 'from-keyword' ? 'Brief' : presetStatus);
      setPriority('Medium');
      setSearchIntent('Informational');
      setAssignee(defaultAssignee);
      setDueDate('2026-12-22');
      setPublishedDate('');
      setTargetWordCount('1800');
      setOpenBriefAfter(true);
    }
  }, [open, mode, initialItem, presetStatus, defaultAssignee]);

  const applyKeywordSelection = (kwId: string) => {
    setSelectedKeywordId(kwId);
    const kw = projectKeywords.find((k) => k.id === kwId);
    if (!kw) return;
    const inferredType = inferContentTypeFromKeyword(kw);
    const defaults = buildDefaultsFromKeyword(
      kw,
      projectName,
      projectKeywords,
      projectClusters,
      t,
      tEnum('contentType', inferredType)
    );
    setTitle(defaults.title);
    setTargetKeyword(defaults.targetKeyword);
    setSecondaryKeywords(defaults.secondaryKeywords);
    setClusterId(defaults.clusterId ?? '');
    setContentType(defaults.contentType);
    setSlug(defaults.slug);
    setPriority(defaults.priority);
    setSearchIntent(defaults.searchIntent);
    if (status === 'Idea') setStatus('Brief');
    setError('');
  };

  const addSecondaryChip = (raw?: string) => {
    const val = (raw ?? secondaryInput).trim();
    if (!val) return;
    if (
      val.toLowerCase() === targetKeyword.trim().toLowerCase() ||
      secondaryKeywords.some((s) => s.toLowerCase() === val.toLowerCase())
    ) {
      setSecondaryInput('');
      return;
    }
    setSecondaryKeywords((prev) => [...prev, val]);
    if (!raw) setSecondaryInput('');
  };

  const sameGroupSuggestions = useMemo(() => {
    return projectKeywords
      .filter((k) => {
        if (k.term.toLowerCase() === targetKeyword.trim().toLowerCase()) return false;
        if (secondaryKeywords.some((s) => s.toLowerCase() === k.term.toLowerCase())) return false;
        if (clusterId && k.clusterId === clusterId) return true;
        return false;
      })
      .slice(0, 5);
  }, [projectKeywords, clusterId, targetKeyword, secondaryKeywords]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError(t('content.formModal.errors.titleTooShort'));
      return;
    }
    if (targetKeyword.trim().length < 2) {
      setError(t('content.formModal.errors.keywordRequired'));
      return;
    }

    const rawSlug = slug.trim() || slugifyKeywordOrTitle(title.trim(), contentType);
    const normalizedSlug = rawSlug.startsWith('/') ? rawSlug : `/${rawSlug}`;
    const today = new Date().toISOString().slice(0, 10);
    const resolvedPublishedDate =
      publishedDate.trim() || (status === 'Published' ? today : null);

    if (mode === 'edit' && initialItem) {
      onSaveEdit(initialItem.id, {
        title: title.trim(),
        targetKeyword: targetKeyword.trim(),
        secondaryKeywords,
        clusterId: clusterId || null,
        contentType,
        slug: normalizedSlug,
        status,
        priority,
        searchIntent,
        assignee: assignee.trim() || defaultAssignee,
        dueDate,
        publishedDate: resolvedPublishedDate,
        targetWordCount: Number(targetWordCount) || 1800,
      });
      onClose();
      return;
    }

    const matchedKw = projectKeywords.find((k) => k.id === selectedKeywordId);
    const generated = matchedKw
      ? buildDefaultsFromKeyword(
          matchedKw,
          projectName,
          projectKeywords,
          projectClusters,
          t,
          tEnum('contentType', inferContentTypeFromKeyword(matchedKw))
        )
      : null;

    onSaveCreate(
      {
        title: title.trim(),
        slug: normalizedSlug,
        targetKeyword: targetKeyword.trim(),
        secondaryKeywords,
        clusterId: clusterId || null,
        contentType,
        status,
        priority,
        assignee: assignee.trim() || defaultAssignee,
        dueDate,
        publishedDate: resolvedPublishedDate,
        targetWordCount: Number(targetWordCount) || 1800,
        currentWordCount: 0,
        searchIntent,
        targetAudience: generated?.targetAudience ?? '',
        contentObjective:
          generated?.contentObjective ??
          t('content.formModal.fallbackObjective', {
            keyword: targetKeyword.trim(),
            intent: tEnum('searchIntent', searchIntent).toLowerCase(),
          }),
        h1: title.trim(),
        metaTitle: generated?.metaTitle ?? `${title.trim()} | ${projectName}`.slice(0, 65),
        metaDescription:
          generated?.metaDescription ??
          t('content.formModal.fallbackMetaDescription', {
            type: tEnum('contentType', contentType).toLowerCase(),
            keyword: targetKeyword.trim(),
            project: projectName,
          }).slice(0, 160),
        internalLinks: ['/'],
        outline:
          generated?.outline ?? buildMockOutlineForKeyword(targetKeyword.trim(), searchIntent, t),
        editorialNotes: '',
        ctaGoal:
          searchIntent === 'Transactional'
            ? t('content.formModal.ctaConsult')
            : t('content.formModal.ctaExplore'),
      },
      openBriefAfter
    );
    onClose();
  };

  const modalTitle =
    mode === 'edit'
      ? t('content.formModal.editTitle')
      : mode === 'from-keyword'
      ? t('content.formModal.fromKeywordTitle')
      : t('content.formModal.createTitle');

  const modalSubtitle =
    mode === 'edit'
      ? t('content.formModal.editSubtitle', { project: projectName })
      : mode === 'from-keyword'
      ? t('content.formModal.fromKeywordSubtitle', { project: projectName })
      : t('content.formModal.createSubtitle', { project: projectName });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('content.formModal.cancel')}
          </button>
          <button
            type="submit"
            form="content-item-form"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {mode === 'edit'
              ? t('content.formModal.saveChanges')
              : openBriefAfter
              ? t('content.formModal.createAndOpenBrief')
              : t('content.formModal.createItem')}
          </button>
        </>
      }
    >
      <form id="content-item-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {mode !== 'edit' && (
          <div className="rounded-lg border border-blue-200/80 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/20">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 dark:text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                {mode === 'from-keyword'
                  ? t('content.formModal.seedFromKeywordLabel')
                  : t('content.formModal.seedOptionalLabel')}
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('content.formModal.trackedCount', { count: projectKeywords.length })}
              </span>
            </div>
            <select
              value={selectedKeywordId}
              onChange={(e) => applyKeywordSelection(e.target.value)}
              aria-label={t('content.formModal.selectKeywordAria')}
              className="h-9 w-full rounded-lg border border-blue-200 bg-white px-3 text-xs text-slate-900 dark:border-blue-800 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">{t('content.formModal.selectKeywordPlaceholder')}</option>
              {projectKeywords.map((kw) => {
                const alreadyPlanned = plannedKeywordSet.has(kw.term.toLowerCase());
                const groupName = projectClusters.find((c) => c.id === kw.clusterId)?.name;
                return (
                  <option key={kw.id} value={kw.id}>
                    {kw.term} ({tEnum('searchIntent', kw.intent)}
                    {groupName ? ` · ${groupName}` : ''}
                    {kw.searchVolume !== null
                      ? t('content.formModal.keywordVolumeTag', {
                          volume: formatNumber(kw.searchVolume),
                        })
                      : ''}
                    {alreadyPlanned ? t('content.formModal.keywordHasBriefTag') : ''})
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('content.formModal.contentTitleLabel')}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
            placeholder={t('content.formModal.contentTitlePlaceholder')}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.primaryKeywordLabel')}
            </label>
            <input
              type="text"
              value={targetKeyword}
              onChange={(e) => {
                setTargetKeyword(e.target.value);
                setError('');
              }}
              placeholder={t('content.formModal.primaryKeywordPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.targetUrlLabel')}
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder={t('content.formModal.targetUrlPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Secondary Keywords */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('content.formModal.secondaryKeywordsLabel')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={secondaryInput}
              onChange={(e) => setSecondaryInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSecondaryChip();
                }
              }}
              placeholder={t('content.formModal.secondaryPlaceholder')}
              className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => addSecondaryChip()}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {t('content.formModal.addButton')}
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
                    aria-label={t('content.formModal.removeKeywordAria', { keyword: kw })}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          {sameGroupSuggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400">{t('content.formModal.fromGroup')}</span>
              {sameGroupSuggestions.map((kw) => (
                <button
                  key={kw.id}
                  type="button"
                  onClick={() => addSecondaryChip(kw.term)}
                  className="rounded border border-dashed border-slate-300 px-1.5 py-0.5 text-[11px] text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-400 dark:hover:text-blue-400"
                >
                  + {kw.term}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.keywordGroupLabel')}
            </label>
            <select
              value={clusterId}
              onChange={(e) => setClusterId(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">{t('content.formModal.ungrouped')}</option>
              {projectClusters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.contentTypeLabel')}
            </label>
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value as ContentType)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {CONTENT_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {tEnum('contentType', ct)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.searchIntentLabel')}
            </label>
            <select
              value={searchIntent}
              onChange={(e) => setSearchIntent(e.target.value as SearchIntent)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {SEARCH_INTENTS.map((i) => (
                <option key={i} value={i}>
                  {tEnum('searchIntent', i)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.statusLabel')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContentStatus)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {CONTENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {tEnum('contentStatus', s)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.priorityLabel')}
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as ContentPriority)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {CONTENT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {tEnum('contentPriority', p)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.assigneeLabel')}
            </label>
            <input
              type="text"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder={t('content.formModal.assigneePlaceholder')}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.deadlineLabel')}
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.publishedDateLabel')}
            </label>
            <input
              type="date"
              value={publishedDate}
              onChange={(e) => setPublishedDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('content.formModal.targetWordCountLabel')}
            </label>
            <input
              type="number"
              min={200}
              value={targetWordCount}
              onChange={(e) => setTargetWordCount(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        {mode !== 'edit' && (
          <label className="flex items-center gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={openBriefAfter}
              onChange={(e) => setOpenBriefAfter(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            {t('content.formModal.openBriefAfterLabel')}
          </label>
        )}
      </form>
    </Modal>
  );
};
