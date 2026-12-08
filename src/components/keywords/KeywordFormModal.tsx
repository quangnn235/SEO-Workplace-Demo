import React, { useEffect, useState } from 'react';
import {
  Keyword,
  KeywordBrandType,
  KeywordCluster,
  KeywordPriority,
  KeywordRole,
  KeywordStatus,
  SearchIntent,
} from '../../types/seo';
import { Modal } from '../ui/Modal';
import { useI18n } from '../../i18n/I18nContext';

export const SEARCH_INTENTS: SearchIntent[] = [
  'Informational',
  'Navigational',
  'Commercial',
  'Transactional',
  'Unknown',
];

export const KEYWORD_PRIORITIES: KeywordPriority[] = ['High', 'Medium', 'Low'];
export const KEYWORD_BRAND_TYPES: KeywordBrandType[] = ['Non-Brand', 'Brand'];
export const KEYWORD_ROLES: KeywordRole[] = ['Primary', 'Secondary'];
export const KEYWORD_STATUSES: KeywordStatus[] = [
  'New',
  'Targeting',
  'Content Planned',
  'Ranking',
  'Paused',
];

export interface KeywordFormPayload {
  term: string;
  intent: SearchIntent;
  searchVolume: number | null;
  difficulty: number | null;
  cpc: number | null;
  brandType: KeywordBrandType;
  keywordRole: KeywordRole;
  clusterId: string | null;
  targetUrl: string | null;
  priority: KeywordPriority;
  status: KeywordStatus;
  currentPosition: number | null;
  notes: string;
}

interface KeywordFormModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  currency: string;
  clusters: KeywordCluster[];
  initialKeyword?: Keyword | null;
  defaultClusterId?: string | null;
  onSubmit: (payload: KeywordFormPayload) => void;
}

export const KeywordFormModal: React.FC<KeywordFormModalProps> = ({
  open,
  onClose,
  projectName,
  currency,
  clusters,
  initialKeyword,
  defaultClusterId = null,
  onSubmit,
}) => {
  const { t, tEnum } = useI18n();
  const [term, setTerm] = useState('');
  const [intent, setIntent] = useState<SearchIntent>('Unknown');
  const [volume, setVolume] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [cpc, setCpc] = useState('');
  const [brandType, setBrandType] = useState<KeywordBrandType>('Non-Brand');
  const [keywordRole, setKeywordRole] = useState<KeywordRole>('Primary');
  const [clusterId, setClusterId] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [priority, setPriority] = useState<KeywordPriority>('Medium');
  const [status, setStatus] = useState<KeywordStatus>('New');
  const [rank, setRank] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialKeyword) {
      setTerm(initialKeyword.term);
      setIntent(initialKeyword.intent);
      setVolume(initialKeyword.searchVolume !== null ? String(initialKeyword.searchVolume) : '');
      setDifficulty(initialKeyword.difficulty !== null ? String(initialKeyword.difficulty) : '');
      setCpc(initialKeyword.cpc !== null ? String(initialKeyword.cpc) : '');
      setBrandType(initialKeyword.brandType);
      setKeywordRole(initialKeyword.keywordRole);
      setClusterId(initialKeyword.clusterId ?? '');
      setTargetUrl(initialKeyword.targetUrl ?? '');
      setPriority(initialKeyword.priority);
      setStatus(initialKeyword.status);
      setRank(initialKeyword.currentPosition !== null ? String(initialKeyword.currentPosition) : '');
      setNotes(initialKeyword.notes ?? '');
    } else {
      setTerm('');
      setIntent('Commercial');
      setVolume('');
      setDifficulty('');
      setCpc('');
      setBrandType('Non-Brand');
      setKeywordRole('Primary');
      setClusterId(defaultClusterId ?? '');
      setTargetUrl('');
      setPriority('Medium');
      setStatus('New');
      setRank('');
      setNotes('');
    }
    setError('');
  }, [open, initialKeyword, defaultClusterId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTerm = term.trim();
    if (cleanTerm.length < 2) {
      setError(t('keywords.form.errors.termTooShort'));
      return;
    }

    const parsedVolume = volume.trim() ? Number(volume) : null;
    if (parsedVolume !== null && (!Number.isFinite(parsedVolume) || parsedVolume < 0)) {
      setError(t('keywords.form.errors.invalidVolume'));
      return;
    }

    const parsedKd = difficulty.trim() ? Number(difficulty) : null;
    if (parsedKd !== null && (!Number.isFinite(parsedKd) || parsedKd < 0 || parsedKd > 100)) {
      setError(t('keywords.form.errors.invalidKd'));
      return;
    }

    const parsedCpc = cpc.trim() ? Number(cpc) : null;
    if (parsedCpc !== null && (!Number.isFinite(parsedCpc) || parsedCpc < 0)) {
      setError(t('keywords.form.errors.invalidCpc'));
      return;
    }

    const parsedRank = rank.trim() ? Number(rank) : null;
    if (parsedRank !== null && (!Number.isFinite(parsedRank) || parsedRank < 1 || parsedRank > 100)) {
      setError(t('keywords.form.errors.invalidRank'));
      return;
    }

    const cleanUrl = targetUrl.trim();

    onSubmit({
      term: cleanTerm,
      intent,
      searchVolume: parsedVolume !== null ? Math.round(parsedVolume) : null,
      difficulty: parsedKd !== null ? Math.round(parsedKd) : null,
      cpc: parsedCpc !== null ? Number(parsedCpc.toFixed(2)) : null,
      brandType,
      keywordRole,
      clusterId: clusterId || null,
      targetUrl: cleanUrl || null,
      priority,
      status,
      currentPosition: parsedRank !== null ? Math.round(parsedRank) : null,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialKeyword ? t('keywords.form.editTitle') : t('keywords.form.addTitle')}
      subtitle={
        initialKeyword
          ? t('keywords.form.editSubtitle', { project: projectName })
          : t('keywords.form.addSubtitle', { project: projectName })
      }
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            type="submit"
            form="keyword-editor-form"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {initialKeyword ? t('common.actions.saveChanges') : t('keywords.addKeyword')}
          </button>
        </>
      }
    >
      <form id="keyword-editor-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.keywordLabel')}
            </label>
            <input
              type="text"
              value={term}
              onChange={(e) => {
                setTerm(e.target.value);
                setError('');
              }}
              placeholder={t('keywords.form.keywordPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.intentLabel')}
            </label>
            <select
              value={intent}
              onChange={(e) => setIntent(e.target.value as SearchIntent)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {SEARCH_INTENTS.map((item) => (
                <option key={item} value={item}>
                  {tEnum('searchIntent', item)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.volumeLabel')}
            </label>
            <input
              type="number"
              min={0}
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              placeholder={t('keywords.form.notProvidedPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.kdLabel')}
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              placeholder={t('keywords.form.notProvidedPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.cpcLabel', { currency })}
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={cpc}
              onChange={(e) => setCpc(e.target.value)}
              placeholder={t('keywords.form.notProvidedPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.rankLabel')}
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              placeholder={t('keywords.form.optionalPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.groupLabel')}
            </label>
            <select
              value={clusterId}
              onChange={(e) => setClusterId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">{t('keywords.form.noGroupOption')}</option>
              {clusters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.brandTypeLabel')}
            </label>
            <select
              value={brandType}
              onChange={(e) => setBrandType(e.target.value as KeywordBrandType)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {KEYWORD_BRAND_TYPES.map((b) => (
                <option key={b} value={b}>
                  {tEnum('keywordBrandType', b)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.roleLabel')}
            </label>
            <select
              value={keywordRole}
              onChange={(e) => setKeywordRole(e.target.value as KeywordRole)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {KEYWORD_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t('keywords.form.roleOption', { role: tEnum('keywordRole', r) })}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.targetUrlLabel')}
            </label>
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder={t('keywords.form.targetUrlPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.priorityLabel')}
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as KeywordPriority)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {KEYWORD_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {tEnum('keywordPriority', p)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.form.statusLabel')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as KeywordStatus)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {KEYWORD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {tEnum('keywordStatus', s)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('keywords.form.notesLabel')}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('keywords.form.notesPlaceholder')}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </form>
    </Modal>
  );
};
