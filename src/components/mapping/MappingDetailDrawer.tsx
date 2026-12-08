import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  FileText,
  Link2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Keyword, KeywordMappingItem, MappingStatus } from '../../types/seo';
import {
  getPrimaryKeywords,
  KeywordMappingRow,
} from '../../utils/mappingAnalysis';
import { useI18n } from '../../i18n/I18nContext';

const MAPPING_STATUSES: MappingStatus[] = [
  'Mapped',
  'Needs Update',
  'Cannibalization Risk',
  'Unmapped',
];

function badgeClassForStatus(status: MappingStatus | string): string {
  if (status === 'Mapped') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300';
  }
  if (status === 'Needs Update' || status === 'Multiple Primary' || status === 'Multi-URL Overlap') {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300';
  }
  if (status === 'Cannibalization Risk') {
    return 'border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300';
  }
  return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
}

interface MappingDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  mapping: KeywordMappingItem | null;
  focusedKeywordRow?: KeywordMappingRow | null;
  allProjectMappings: KeywordMappingItem[];
  allProjectKeywords: Keyword[];
  onSelectMapping: (mappingId: string) => void;
  onAssignKeyword: (input: {
    keywordTerm: string;
    targetUrl: string;
    role: 'Primary' | 'Secondary';
    keepExistingPrimary?: boolean;
  }) => void;
  onSetSolePrimary: (mappingId: string, keywordTerm: string) => void;
  onRemoveKeyword: (mappingId: string, keywordTerm: string) => void;
  onUpdateMapping: (id: string, updates: Partial<KeywordMappingItem>) => void;
  onDeleteMapping: (mapping: KeywordMappingItem) => void;
  onCreateBrief: (mapping: KeywordMappingItem) => void;
  onOpenGscPerformance: () => void;
  onChangeUrlForKeyword: (keywordTerm: string, currentUrl: string | null) => void;
}

export const MappingDetailDrawer: React.FC<MappingDetailDrawerProps> = ({
  open,
  onClose,
  mapping,
  focusedKeywordRow,
  allProjectMappings,
  allProjectKeywords,
  onSelectMapping,
  onAssignKeyword,
  onSetSolePrimary,
  onRemoveKeyword,
  onUpdateMapping,
  onDeleteMapping,
  onCreateBrief,
  onOpenGscPerformance,
  onChangeUrlForKeyword,
}) => {
  const { t, tEnum } = useI18n();
  const [newKwTerm, setNewKwTerm] = useState('');
  const [newKwRole, setNewKwRole] = useState<'Primary' | 'Secondary'>('Secondary');
  const [editUrl, setEditUrl] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  useEffect(() => {
    if (mapping) {
      setEditUrl(mapping.targetUrl);
      setEditTitle(mapping.pageTitle);
      setEditNotes(mapping.notes ?? '');
      setNewKwTerm('');
      setNewKwRole('Secondary');
    }
  }, [mapping]);

  if (!open) return null;

  const primaries = mapping ? getPrimaryKeywords(mapping) : [];
  const secondaries = mapping?.secondaryKeywords ?? [];
  const hasMultiplePrimaries = primaries.length > 1;

  // Check if any keyword on this mapping also appears on another URL
  const overlappingKeywords = mapping
    ? [...primaries, ...secondaries].filter((term) => {
        const lower = term.toLowerCase();
        const urlMatches = allProjectMappings.filter((other) => {
          const op = getPrimaryKeywords(other).map((p) => p.toLowerCase());
          const os = other.secondaryKeywords.map((s) => s.toLowerCase());
          return op.includes(lower) || os.includes(lower);
        });
        return urlMatches.length > 1;
      })
    : [];

  const handleAddKeywordToUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapping || newKwTerm.trim().length < 2) return;
    onAssignKeyword({
      keywordTerm: newKwTerm.trim(),
      targetUrl: mapping.targetUrl,
      role: newKwRole,
      keepExistingPrimary: false,
    });
    setNewKwTerm('');
  };

  const handleSaveMetadata = () => {
    if (!mapping) return;
    const raw = editUrl.trim();
    const cleanUrl = /^https?:\/\//i.test(raw) ? raw : raw.startsWith('/') ? raw : `/${raw}`;
    onUpdateMapping(mapping.id, {
      targetUrl: cleanUrl,
      pageTitle: editTitle.trim() || cleanUrl,
      notes: editNotes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('mapping.detailDrawer.ariaLabel')}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('mapping.detailDrawer.headerLabel')}
              </span>
              {mapping && (
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClassForStatus(
                    hasMultiplePrimaries ? 'Multiple Primary' : mapping.status
                  )}`}
                >
                  {hasMultiplePrimaries
                    ? t('mapping.detailDrawer.multiplePrimaryBadge')
                    : tEnum('mappingStatus', mapping.status)}
                </span>
              )}
            </div>
            <h2 className="mt-1 truncate font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {mapping
                ? mapping.targetUrl
                : focusedKeywordRow
                ? focusedKeywordRow.term
                : t('mapping.detailDrawer.unmappedKeywordTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('mapping.detailDrawer.closeAria')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* If opened from a keyword mapped to multiple URLs, allow switching between them */}
          {focusedKeywordRow && focusedKeywordRow.assignments.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('mapping.detailDrawer.selectedKeyword')}{' '}
                  <span className="font-semibold">{focusedKeywordRow.term}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeUrlForKeyword(focusedKeywordRow.term, mapping?.targetUrl ?? null)
                  }
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  {t('mapping.detailDrawer.changeTargetUrl')}
                </button>
              </div>
              {focusedKeywordRow.assignments.length > 1 && (
                <div className="mt-2.5 space-y-1.5">
                  <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    {t('mapping.detailDrawer.assignedToMultiUrls', {
                      count: focusedKeywordRow.assignments.length,
                    })}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {focusedKeywordRow.assignments.map((a) => (
                      <button
                        key={a.mappingId}
                        type="button"
                        onClick={() => onSelectMapping(a.mappingId)}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                          mapping?.id === a.mappingId
                            ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {a.targetUrl} ({t(`mapping.analysis.roles.${a.role}`)})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!mapping ? (
            <div className="rounded-xl border border-slate-200 p-6 text-center dark:border-slate-800">
              <Link2 className="mx-auto h-6 w-6 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                {t('mapping.detailDrawer.unmappedCardTitle')}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t('mapping.detailDrawer.unmappedCardDesc')}
              </p>
              {focusedKeywordRow && (
                <button
                  type="button"
                  onClick={() => onChangeUrlForKeyword(focusedKeywordRow.term, null)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('mapping.detailDrawer.assignTargetUrl')}
                </button>
              )}
            </div>
          ) : (
            <>
              {/* GSC Verification Warning when overlap or multiple primary exists */}
              {(overlappingKeywords.length > 0 ||
                hasMultiplePrimaries ||
                mapping.status === 'Cannibalization Risk') && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="space-y-1.5">
                      <div className="font-semibold">
                        {t('mapping.detailDrawer.gscWarningTitle')}
                      </div>
                      <p className="text-amber-800/90 dark:text-amber-200/90">
                        {t('mapping.detailDrawer.gscWarningBody')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenGscPerformance();
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700 dark:text-amber-200"
                      >
                        {t('mapping.detailDrawer.inspectInPerformance')}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Primary Keywords Section */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t('mapping.detailDrawer.primarySectionTitle', { count: primaries.length })}
                  </h3>
                  {hasMultiplePrimaries && (
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      {t('mapping.detailDrawer.recommendedOnePrimary')}
                    </span>
                  )}
                </div>

                {primaries.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {t('mapping.detailDrawer.noPrimary')}
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {primaries.map((term) => (
                      <li
                        key={term}
                        className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-2.5 dark:border-blue-900/60 dark:bg-blue-950/30"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Crown className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                          <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {term}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {hasMultiplePrimaries && (
                            <button
                              type="button"
                              onClick={() => onSetSolePrimary(mapping.id, term)}
                              className="rounded-md border border-blue-200 bg-white px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
                            >
                              {t('mapping.detailDrawer.keepSolePrimary')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveKeyword(mapping.id, term)}
                            aria-label={t('mapping.detailDrawer.removePrimaryAria', { term })}
                            className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Secondary Keywords Section */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t('mapping.detailDrawer.secondarySectionTitle', { count: secondaries.length })}
                </h3>
                {secondaries.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {t('mapping.detailDrawer.noSecondary')}
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {secondaries.map((term) => (
                      <li
                        key={term}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                      >
                        <span className="truncate text-slate-800 dark:text-slate-200">{term}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSetSolePrimary(mapping.id, term)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {t('mapping.detailDrawer.setAsPrimary')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveKeyword(mapping.id, term)}
                            aria-label={t('mapping.detailDrawer.removeSecondaryAria', { term })}
                            className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Quick Assign Additional Keyword to This URL */}
                <form onSubmit={handleAddKeywordToUrl} className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    list="drawer-keywords-datalist"
                    value={newKwTerm}
                    onChange={(e) => setNewKwTerm(e.target.value)}
                    placeholder={t('mapping.detailDrawer.addKeywordPlaceholder')}
                    className="h-9 min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <datalist id="drawer-keywords-datalist">
                    {allProjectKeywords.map((k) => (
                      <option key={k.id} value={k.term} />
                    ))}
                  </datalist>
                  <select
                    value={newKwRole}
                    onChange={(e) => setNewKwRole(e.target.value as 'Primary' | 'Secondary')}
                    aria-label={t('mapping.detailDrawer.keywordRoleAria')}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <option value="Secondary">{t('mapping.detailDrawer.roleSecondary')}</option>
                    <option value="Primary">{t('mapping.detailDrawer.rolePrimary')}</option>
                  </select>
                  <button
                    type="submit"
                    disabled={newKwTerm.trim().length < 2}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t('mapping.detailDrawer.assignButton')}
                  </button>
                </form>
              </div>

              {/* URL Metadata & Status Settings */}
              <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t('mapping.detailDrawer.urlSettingsTitle')}
                </h3>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('mapping.detailDrawer.targetUrlPath')}
                  </label>
                  <input
                    type="text"
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {t('mapping.detailDrawer.pageTitle')}
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {t('mapping.detailDrawer.mappingStatus')}
                    </label>
                    <select
                      value={mapping.status}
                      onChange={(e) =>
                        onUpdateMapping(mapping.id, {
                          status: e.target.value as MappingStatus,
                        })
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {MAPPING_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {tEnum('mappingStatus', s)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('mapping.detailDrawer.notes')}
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder={t('mapping.detailDrawer.notesPlaceholder')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSaveMetadata}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {t('mapping.detailDrawer.updateUrlDetails')}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onCreateBrief(mapping)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {t('mapping.detailDrawer.sendBrief')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMapping(mapping)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:bg-slate-800 dark:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t('mapping.detailDrawer.removeMapping')}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
