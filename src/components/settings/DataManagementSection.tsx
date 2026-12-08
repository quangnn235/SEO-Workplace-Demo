import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useI18n } from '../../i18n/I18nContext';
import { TranslationParams } from '../../i18n/types';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface ImportPreview {
  projects: number;
  keywords: number;
  contentItems: number;
  issues: number;
  tasks: number;
}

function inspectJsonCandidate(
  rawText: string,
  t: (key: string, params?: TranslationParams) => string
): {
  valid: boolean;
  error?: string;
  preview?: ImportPreview;
} {
  if (!rawText.trim()) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: t('settings.data.errors.rootObject') };
    }
    if (!Array.isArray(parsed.projects)) {
      return {
        valid: false,
        error: t('settings.data.errors.missingProjects'),
      };
    }
    return {
      valid: true,
      preview: {
        projects: parsed.projects.length,
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords.length : 0,
        contentItems: Array.isArray(parsed.contentItems) ? parsed.contentItems.length : 0,
        issues: Array.isArray(parsed.issues) ? parsed.issues.length : 0,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks.length : 0,
      },
    };
  } catch {
    return { valid: false, error: t('settings.data.errors.invalidSyntax') };
  }
}

export const DataManagementSection: React.FC = () => {
  const {
    projects,
    allKeywords,
    allContentItems,
    allIssues,
    allTasks,
    exportWorkspaceJson,
    importWorkspaceData,
    resetDemoData,
    clearLocalData,
    showToast,
  } = useWorkspace();
  const { t, formatNumber } = useI18n();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importText, setImportText] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [importError, setImportError] = useState('');

  const [confirmImportOpen, setConfirmImportOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const inspection = useMemo(() => inspectJsonCandidate(importText, t), [importText, t]);

  const handleDownloadBackup = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `seo-workspace-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t('settings.data.toastDownloaded'));
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportWorkspaceJson());
      showToast(t('settings.data.toastCopied'));
    } catch {
      showToast(t('settings.data.toastClipboardUnavailable'), 'warning');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setImportText(content);
    };
    reader.onerror = () => {
      setImportError(t('settings.data.errors.readFailed'));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRequestImport = () => {
    if (!importText.trim()) {
      setImportError(t('settings.data.errors.emptyInput'));
      return;
    }
    if (!inspection.valid) {
      setImportError(inspection.error || t('settings.data.errors.invalidWorkspace'));
      return;
    }
    setImportError('');
    setConfirmImportOpen(true);
  };

  const handleConfirmImport = () => {
    const result = importWorkspaceData(importText);
    if (!result.ok) {
      setImportError(result.error || t('settings.data.errors.importFailed'));
      return;
    }
    setImportText('');
    setSelectedFileName(null);
    setImportError('');
  };

  return (
    <div className="space-y-6">
      {/* Export Application Data */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('settings.data.exportTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('settings.data.exportDesc')}
            </p>
          </div>
          <FileJson className="h-4 w-4 shrink-0 text-slate-400" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-800/40">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('settings.data.stats.projects')}
            </div>
            <div className="mt-0.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatNumber(projects.length)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('settings.data.stats.keywords')}
            </div>
            <div className="mt-0.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatNumber(allKeywords.length)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('settings.data.stats.contentItems')}
            </div>
            <div className="mt-0.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatNumber(allContentItems.length)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('settings.data.stats.issues')}
            </div>
            <div className="mt-0.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatNumber(allIssues.length)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('settings.data.stats.tasks')}
            </div>
            <div className="mt-0.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatNumber(allTasks.length)}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            {t('settings.data.exportBtn')}
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Copy className="h-3.5 w-3.5" />
            {t('settings.data.copyBtn')}
          </button>
        </div>
      </div>

      {/* Import Application Data */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t('settings.data.importTitle')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t('settings.data.importDesc')}
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Upload className="h-3.5 w-3.5" />
            {t('settings.data.chooseFileBtn')}
          </button>
          {selectedFileName && (
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t('settings.data.loadedFile')} <span className="font-mono">{selectedFileName}</span>
            </span>
          )}
          {importText && (
            <button
              type="button"
              onClick={() => {
                setImportText('');
                setSelectedFileName(null);
                setImportError('');
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {t('settings.data.clearInputBtn')}
            </button>
          )}
        </div>

        <div className="mt-3">
          <label
            htmlFor="import-json-textarea"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {t('settings.data.pasteLabel')}
          </label>
          <textarea
            id="import-json-textarea"
            rows={5}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportError('');
            }}
            placeholder='{"appName": "SEO Workspace", "projects": [...], "keywords": [...]}'
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        {(importError || inspection.error) && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{importError || inspection.error}</span>
          </div>
        )}

        {inspection.valid && inspection.preview && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="tabular-nums">
                {t('settings.data.validBackupSummary', {
                  projects: formatNumber(inspection.preview.projects),
                  keywords: formatNumber(inspection.preview.keywords),
                  content: formatNumber(inspection.preview.contentItems),
                  issues: formatNumber(inspection.preview.issues),
                  tasks: formatNumber(inspection.preview.tasks),
                })}
              </span>
            </div>
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleRequestImport}
            disabled={!importText.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Upload className="h-3.5 w-3.5" />
            {t('settings.data.importBtn')}
          </button>
        </div>
      </div>

      {/* Destructive Actions: Reset Demo Data & Clear Local Data */}
      <div className="rounded-xl border border-red-200/80 bg-white p-6 dark:border-red-900/50 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t('settings.data.resetControlsTitle')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t('settings.data.resetControlsDesc')}
        </p>

        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {t('settings.data.resetTitle')}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('settings.data.resetDesc')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('settings.data.resetBtn')}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {t('settings.data.clearTitle')}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('settings.data.clearDesc')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/70 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('settings.data.clearBtn')}
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Import */}
      <ConfirmDialog
        open={confirmImportOpen}
        onClose={() => setConfirmImportOpen(false)}
        onConfirm={handleConfirmImport}
        title={t('settings.data.importDialog.title')}
        description={
          inspection.preview
            ? t('settings.data.importDialog.descriptionWithPreview', {
                projects: formatNumber(inspection.preview.projects),
                keywords: formatNumber(inspection.preview.keywords),
                content: formatNumber(inspection.preview.contentItems),
                issues: formatNumber(inspection.preview.issues),
                tasks: formatNumber(inspection.preview.tasks),
              })
            : t('settings.data.importDialog.descriptionFallback')
        }
        confirmLabel={t('settings.data.importDialog.confirmLabel')}
        destructive={false}
      />

      {/* Confirm Reset Demo Data */}
      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={resetDemoData}
        title={t('settings.data.resetDialog.title')}
        description={t('settings.data.resetDialog.description')}
        confirmLabel={t('settings.data.resetDialog.confirmLabel')}
        destructive={true}
      />

      {/* Confirm Clear Local Data */}
      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={clearLocalData}
        title={t('settings.data.clearDialog.title')}
        description={t('settings.data.clearDialog.description')}
        confirmLabel={t('settings.data.clearDialog.confirmLabel')}
        destructive={true}
      />
    </div>
  );
};
