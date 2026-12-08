import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Modal } from '../ui/Modal';
import {
  CsvParseResult,
  generateSampleKeywordCsv,
  parseKeywordsFromCsv,
} from '../../utils/csvKeywords';
import { useI18n } from '../../i18n/I18nContext';

interface KeywordCsvImportModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  existingTerms: string[];
  onImport: (rows: CsvParseResult['rows'], createMissingGroups: boolean) => void;
}

export const KeywordCsvImportModal: React.FC<KeywordCsvImportModalProps> = ({
  open,
  onClose,
  projectName,
  existingTerms,
  onImport,
}) => {
  const { t, tEnum, formatNumber } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parseResult, setParseResult] = useState<CsvParseResult | null>(null);
  const [createMissingGroups, setCreateMissingGroups] = useState(true);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [error, setError] = useState('');

  const existingSet = useMemo(
    () => new Set(existingTerms.map((termItem) => termItem.trim().toLowerCase())),
    [existingTerms]
  );

  const importableRows = useMemo(() => {
    if (!parseResult) return [];
    if (!skipDuplicates) return parseResult.rows;
    const seen = new Set<string>();
    return parseResult.rows.filter((r) => {
      const key = r.term.toLowerCase();
      if (existingSet.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [parseResult, skipDuplicates, existingSet]);

  const duplicateCount = parseResult ? parseResult.rows.length - importableRows.length : 0;

  const resetState = () => {
    setFileName('');
    setParseResult(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type && !file.type.includes('csv') && !file.type.includes('text')) {
      setError(t('keywords.csvModal.errors.invalidFile'));
      return;
    }

    setError('');
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseKeywordsFromCsv(content, t);
      setParseResult(result);
      if (result.rows.length === 0) {
        setError(t('keywords.csvModal.errors.noValidRows'));
      }
    };
    reader.onerror = () => {
      setError(t('keywords.csvModal.errors.readFailed'));
    };
    reader.readAsText(file);
  };

  const handleDownloadSample = () => {
    const csv = generateSampleKeywordCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'seo-workspace-keywords-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    if (importableRows.length === 0) {
      setError(t('keywords.csvModal.errors.noNewRows'));
      return;
    }
    onImport(importableRows, createMissingGroups);
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t('keywords.csvModal.title')}
      subtitle={t('keywords.csvModal.subtitle', { project: projectName })}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            type="button"
            disabled={importableRows.length === 0}
            onClick={handleConfirmImport}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {importableRows.length > 0
              ? t('keywords.csvModal.importCountButton', { count: importableRows.length })
              : t('keywords.csvModal.importEmptyButton')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* File Picker Area */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 dark:border-slate-700 dark:bg-slate-800/40">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <p className="mt-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
              {fileName ? fileName : t('keywords.csvModal.chooseFilePrompt')}
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              {t('keywords.csvModal.supportedColumns')}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
                id="keyword-csv-file-input"
              />
              <label
                htmlFor="keyword-csv-file-input"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Upload className="h-3.5 w-3.5" />
                {fileName
                  ? t('keywords.csvModal.chooseDifferentCsv')
                  : t('keywords.csvModal.selectCsvFile')}
              </label>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                {t('keywords.csvModal.downloadSampleCsv')}
              </button>
            </div>
          </div>
        </div>

        {/* Import Options */}
        <div className="flex flex-wrap items-center gap-5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={createMissingGroups}
              onChange={(e) => setCreateMissingGroups(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t('keywords.csvModal.createMissingGroups')}</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t('keywords.csvModal.skipDuplicates', { project: projectName })}</span>
          </label>
        </div>

        {/* Parsed Preview */}
        {parseResult && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="tabular-nums">
                {t('keywords.csvModal.parsedSummary', {
                  parsed: parseResult.rows.length,
                  ready: importableRows.length,
                })}
                {duplicateCount > 0
                  ? t('keywords.csvModal.duplicatesSkippedSuffix', { count: duplicateCount })
                  : ''}
              </span>
              {parseResult.detectedColumns.length > 0 && (
                <span className="truncate max-w-md">
                  {t('keywords.csvModal.columnsDetected', {
                    columns: parseResult.detectedColumns.join(', '),
                  })}
                </span>
              )}
            </div>

            {parseResult.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                {parseResult.warnings.slice(0, 3).map((w, idx) => (
                  <div key={idx}>{w}</div>
                ))}
              </div>
            )}

            {importableRows.length > 0 && (
              <div className="max-h-56 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-medium">{t('keywords.columns.keyword')}</th>
                      <th className="px-3 py-2 font-medium">{t('keywords.grouping.colIntent')}</th>
                      <th className="px-3 py-2 text-right font-medium">{t('keywords.grouping.colVolume')}</th>
                      <th className="px-3 py-2 text-right font-medium">{t('projects.detail.keywordsTab.colKd')}</th>
                      <th className="px-3 py-2 font-medium">{t('keywords.csvModal.colGroup')}</th>
                      <th className="px-3 py-2 font-medium">{t('keywords.columns.priority')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {importableRows.slice(0, 8).map((row, idx) => (
                      <tr key={`${row.term}-${idx}`} className="bg-white dark:bg-slate-950/30">
                        <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                          {row.term}
                        </td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                          {tEnum('searchIntent', row.intent)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                          {row.searchVolume !== null ? formatNumber(row.searchVolume) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                          {row.difficulty !== null ? row.difficulty : '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                          {row.groupName ?? t('keywords.ungrouped')}
                        </td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                          {tEnum('keywordPriority', row.priority)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {importableRows.length > 8 && (
                  <div className="border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    {t('keywords.csvModal.showingFirstRows', {
                      shown: 8,
                      total: importableRows.length,
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
