import React, { useEffect, useMemo, useState } from 'react';
import { FunnelStage, Keyword, KeywordMappingItem } from '../../types/seo';
import { Modal } from '../ui/Modal';
import { useI18n } from '../../i18n/I18nContext';

const PAGE_TYPES: KeywordMappingItem['pageType'][] = [
  'Landing Page',
  'Blog Guide',
  'Category',
  'Product',
  'Comparison',
];
const FUNNEL_STAGES: FunnelStage[] = ['TOFU', 'MOFU', 'BOFU'];

export type AssignModalMode =
  | {
      kind: 'keyword';
      keywordTerm: string;
      currentUrl?: string | null;
      currentRole?: 'Primary' | 'Secondary';
      presetTargetUrl?: string;
    }
  | {
      kind: 'url-bulk';
      mapping?: KeywordMappingItem | null;
      presetUrl?: string;
      presetTitle?: string;
    };

interface MappingAssignModalProps {
  open: boolean;
  onClose: () => void;
  mode: AssignModalMode | null;
  keywords: Keyword[];
  mappings: KeywordMappingItem[];
  knownSiteUrls: string[];
  onAssignKeyword: (input: {
    keywordTerm: string;
    targetUrl: string;
    role: 'Primary' | 'Secondary';
    replaceFromUrl?: string | null;
    keepExistingPrimary?: boolean;
    pageTitle?: string;
    pageType?: KeywordMappingItem['pageType'];
    funnelStage?: FunnelStage;
  }) => void;
  onAssignBulkToUrl: (input: {
    mappingId?: string;
    targetUrl: string;
    pageTitle: string;
    pageType: KeywordMappingItem['pageType'];
    funnelStage: FunnelStage;
    primaryKeyword: string | null;
    secondaryKeywords: string[];
    notes?: string;
  }) => void;
}

export const MappingAssignModal: React.FC<MappingAssignModalProps> = ({
  open,
  onClose,
  mode,
  keywords,
  mappings,
  knownSiteUrls,
  onAssignKeyword,
  onAssignBulkToUrl,
}) => {
  const { t, tEnum } = useI18n();
  const [kwTerm, setKwTerm] = useState('');
  const [targetUrl, setTargetUrl] = useState('/');
  const [role, setRole] = useState<'Primary' | 'Secondary'>('Primary');
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [keepExistingPrimary, setKeepExistingPrimary] = useState(false);

  // Bulk URL mode
  const [pageTitle, setPageTitle] = useState('');
  const [pageType, setPageType] = useState<KeywordMappingItem['pageType']>('Landing Page');
  const [funnelStage, setFunnelStage] = useState<FunnelStage>('MOFU');
  const [selectedPrimary, setSelectedPrimary] = useState('');
  const [selectedSecondaries, setSelectedSecondaries] = useState<string[]>([]);
  const [extraSecondaryText, setExtraSecondaryText] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const allUrls = useMemo(() => {
    const set = new Set<string>();
    mappings.forEach((m) => set.add(m.targetUrl));
    knownSiteUrls.forEach((u) => set.add(u));
    return Array.from(set).sort();
  }, [mappings, knownSiteUrls]);

  useEffect(() => {
    if (!open || !mode) return;
    setError('');
    if (mode.kind === 'keyword') {
      setKwTerm(mode.keywordTerm);
      setTargetUrl(mode.presetTargetUrl || mode.currentUrl || allUrls[0] || '/');
      setRole(mode.currentRole ?? 'Primary');
      setReplaceExisting(Boolean(mode.currentUrl));
      setKeepExistingPrimary(false);
      setPageTitle('');
      setPageType('Landing Page');
      setFunnelStage('MOFU');
    } else {
      const m = mode.mapping;
      setTargetUrl(m?.targetUrl ?? mode.presetUrl ?? '/');
      setPageTitle(m?.pageTitle ?? mode.presetTitle ?? '');
      setPageType(m?.pageType ?? 'Landing Page');
      setFunnelStage(m?.funnelStage ?? 'MOFU');
      setSelectedPrimary(m?.primaryKeyword ?? keywords[0]?.term ?? '');
      setSelectedSecondaries(m?.secondaryKeywords ?? []);
      setExtraSecondaryText('');
      setNotes(m?.notes ?? '');
    }
  }, [open, mode, allUrls, keywords]);

  if (!mode) return null;

  const toggleSecondaryTerm = (term: string) => {
    setSelectedSecondaries((prev) =>
      prev.some((s) => s.toLowerCase() === term.toLowerCase())
        ? prev.filter((s) => s.toLowerCase() !== term.toLowerCase())
        : [...prev, term]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = targetUrl.trim();
    if (!cleanUrl) {
      setError(t('mapping.assignModal.errors.noUrl'));
      return;
    }

    if (mode.kind === 'keyword') {
      if (kwTerm.trim().length < 2) {
        setError(t('mapping.assignModal.errors.noKeyword'));
        return;
      }
      onAssignKeyword({
        keywordTerm: kwTerm.trim(),
        targetUrl: cleanUrl,
        role,
        replaceFromUrl: replaceExisting ? mode.currentUrl : null,
        keepExistingPrimary,
        pageTitle: pageTitle.trim() || undefined,
        pageType,
        funnelStage,
      });
      onClose();
      return;
    }

    const extraList = extraSecondaryText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedSecondaries = Array.from(new Set([...selectedSecondaries, ...extraList]));

    if (!selectedPrimary.trim() && mergedSecondaries.length === 0) {
      setError(t('mapping.assignModal.errors.noKeywordInBulk'));
      return;
    }

    onAssignBulkToUrl({
      mappingId: mode.mapping?.id,
      targetUrl: cleanUrl,
      pageTitle: pageTitle.trim() || cleanUrl,
      pageType,
      funnelStage,
      primaryKeyword: selectedPrimary.trim() || null,
      secondaryKeywords: mergedSecondaries,
      notes,
    });
    onClose();
  };

  const existingUrlMapping = mappings.find(
    (m) => m.targetUrl.toLowerCase() === targetUrl.trim().toLowerCase()
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        mode.kind === 'keyword'
          ? mode.currentUrl
            ? t('mapping.assignModal.titleChangeUrl')
            : t('mapping.assignModal.titleAssignKw')
          : mode.mapping
          ? t('mapping.assignModal.titleEditUrlBulk', { url: mode.mapping.targetUrl })
          : t('mapping.assignModal.titleMapMultiUrl')
      }
      subtitle={
        mode.kind === 'keyword'
          ? t('mapping.assignModal.subtitleKw')
          : t('mapping.assignModal.subtitleBulk')
      }
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {t('mapping.assignModal.cancel')}
          </button>
          <button
            type="submit"
            form="mapping-assign-form"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t('mapping.assignModal.saveMapping')}
          </button>
        </>
      }
    >
      <form id="mapping-assign-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {mode.kind === 'keyword' ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.assignModal.kwLabel')}
                </label>
                <input
                  type="text"
                  list="mapping-keywords-datalist"
                  value={kwTerm}
                  onChange={(e) => {
                    setKwTerm(e.target.value);
                    setError('');
                  }}
                  placeholder={t('mapping.assignModal.kwPlaceholder')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <datalist id="mapping-keywords-datalist">
                  {keywords.map((k) => (
                    <option key={k.id} value={k.term} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.assignModal.roleLabel')}
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'Primary' | 'Secondary')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Primary">{t('mapping.assignModal.rolePrimaryOption')}</option>
                  <option value="Secondary">{t('mapping.assignModal.roleSecondaryOption')}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('mapping.assignModal.targetUrlLabel')}
              </label>
              <input
                type="text"
                list="mapping-urls-datalist"
                value={targetUrl}
                onChange={(e) => {
                  setTargetUrl(e.target.value);
                  setError('');
                }}
                placeholder={t('mapping.assignModal.targetUrlPlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <datalist id="mapping-urls-datalist">
                {allUrls.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
              {allUrls.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {allUrls.slice(0, 6).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setTargetUrl(u)}
                      className={`rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${
                        targetUrl === u
                          ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!existingUrlMapping && (
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {t('mapping.assignModal.newPageTitleLabel')}
                  </label>
                  <input
                    type="text"
                    value={pageTitle}
                    onChange={(e) => setPageTitle(e.target.value)}
                    placeholder={t('mapping.assignModal.newPageTitlePlaceholder')}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {t('mapping.assignModal.pageTypeLabel')}
                  </label>
                  <select
                    value={pageType}
                    onChange={(e) => setPageType(e.target.value as KeywordMappingItem['pageType'])}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {PAGE_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {tEnum('pageType', pt)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {t('mapping.assignModal.funnelStageLabel')}
                  </label>
                  <select
                    value={funnelStage}
                    onChange={(e) => setFunnelStage(e.target.value as FunnelStage)}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {FUNNEL_STAGES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              {mode.currentUrl && mode.currentUrl !== targetUrl && (
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>
                    {t('mapping.assignModal.moveFromPrevious', { url: mode.currentUrl })}
                  </span>
                </label>
              )}
              {role === 'Primary' && existingUrlMapping && existingUrlMapping.primaryKeyword && (
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={!keepExistingPrimary}
                    onChange={(e) => setKeepExistingPrimary(!e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>
                    {t('mapping.assignModal.enforceSolePrimary', {
                      keyword: existingUrlMapping.primaryKeyword,
                    })}
                  </span>
                </label>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.assignModal.targetUrlLabel')}
                </label>
                <input
                  type="text"
                  list="mapping-urls-bulk-datalist"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder={t('mapping.assignModal.targetUrlPlaceholder')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <datalist id="mapping-urls-bulk-datalist">
                  {allUrls.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.assignModal.pageTitleLabel')}
                </label>
                <input
                  type="text"
                  value={pageTitle}
                  onChange={(e) => setPageTitle(e.target.value)}
                  placeholder={t('mapping.assignModal.pageTitleBulkPlaceholder')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.assignModal.primaryKeywordLabel')}
                </label>
                <input
                  type="text"
                  list="bulk-primary-datalist"
                  value={selectedPrimary}
                  onChange={(e) => setSelectedPrimary(e.target.value)}
                  placeholder={t('mapping.assignModal.primaryKeywordPlaceholder')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <datalist id="bulk-primary-datalist">
                  {keywords.map((k) => (
                    <option key={k.id} value={k.term} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.assignModal.pageTypeLabel')}
                </label>
                <select
                  value={pageType}
                  onChange={(e) => setPageType(e.target.value as KeywordMappingItem['pageType'])}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {PAGE_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {tEnum('pageType', pt)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.assignModal.funnelStageLabel')}
                </label>
                <select
                  value={funnelStage}
                  onChange={(e) => setFunnelStage(e.target.value as FunnelStage)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {FUNNEL_STAGES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('mapping.assignModal.assignSecondariesLabel', {
                  count: selectedSecondaries.length,
                })}
              </label>
              <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {keywords
                    .filter((k) => k.term.toLowerCase() !== selectedPrimary.trim().toLowerCase())
                    .map((k) => {
                      const checked = selectedSecondaries.some(
                        (s) => s.toLowerCase() === k.term.toLowerCase()
                      );
                      return (
                        <label
                          key={k.id}
                          className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors ${
                            checked
                              ? 'bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'
                              : 'hover:bg-slate-50 text-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSecondaryTerm(k.term)}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                          />
                          <span className="truncate">{k.term}</span>
                        </label>
                      );
                    })}
                </div>
              </div>
              <input
                type="text"
                value={extraSecondaryText}
                onChange={(e) => setExtraSecondaryText(e.target.value)}
                placeholder={t('mapping.assignModal.extraSecondaryPlaceholder')}
                className="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('mapping.assignModal.notesLabel')}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('mapping.assignModal.notesPlaceholder')}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </>
        )}
      </form>
    </Modal>
  );
};
