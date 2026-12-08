import React, { useEffect, useRef, useState } from 'react';
import { Info, Play, RefreshCw } from 'lucide-react';
import { CrawlConfig } from '../../types/seo';
import { useI18n } from '../../i18n/I18nContext';
import { Modal } from '../ui/Modal';

interface CrawlConfigModalProps {
  open: boolean;
  onClose: () => void;
  defaultStartingUrl: string;
  defaultDepth: number;
  defaultMaxUrls?: number;
  defaultRespectRobotsTxt?: boolean;
  projectDomain: string;
  onStartSimulatedCrawl: (config: CrawlConfig) => void;
}

export const CrawlConfigModal: React.FC<CrawlConfigModalProps> = ({
  open,
  onClose,
  defaultStartingUrl,
  defaultDepth,
  defaultMaxUrls = 500,
  defaultRespectRobotsTxt = true,
  projectDomain,
  onStartSimulatedCrawl,
}) => {
  const { t } = useI18n();
  const [startingUrl, setStartingUrl] = useState(defaultStartingUrl);
  const [maxUrls, setMaxUrls] = useState(String(defaultMaxUrls));
  const [crawlDepth, setCrawlDepth] = useState(String(defaultDepth || 5));
  const [respectRobotsTxt, setRespectRobotsTxt] = useState(defaultRespectRobotsTxt);
  const [includeSubdomains, setIncludeSubdomains] = useState(false);
  const [requestDelayMs, setRequestDelayMs] = useState('250');
  const [error, setError] = useState('');

  const [simulating, setSimulating] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [stageText, setStageText] = useState('');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      clearTimers();
      return;
    }
    clearTimers();
    setStartingUrl(defaultStartingUrl);
    setMaxUrls(String(defaultMaxUrls || 500));
    setCrawlDepth(String(defaultDepth || 5));
    setRespectRobotsTxt(defaultRespectRobotsTxt);
    setError('');
    setSimulating(false);
    setProgressPct(0);
    setStageText('');
  }, [open, defaultStartingUrl, defaultDepth, defaultMaxUrls, defaultRespectRobotsTxt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = startingUrl.trim();
    if (!/^https?:\/\/[a-z0-9.-]+/i.test(cleanUrl)) {
      setError(t('audit.crawlModal.errors.invalidUrl'));
      return;
    }

    const config: CrawlConfig = {
      startingUrl: cleanUrl,
      maxUrls: Math.max(50, Math.min(25000, Number(maxUrls) || 1000)),
      crawlDepth: Math.max(1, Math.min(10, Number(crawlDepth) || 5)),
      respectRobotsTxt,
      includeSubdomains,
      requestDelayMs: Math.max(0, Math.min(5000, Number(requestDelayMs) || 250)),
    };

    clearTimers();
    setError('');
    setSimulating(true);
    setProgressPct(12);
    setStageText(
      respectRobotsTxt
        ? t('audit.crawlModal.stages.checkingRobots', { domain: projectDomain })
        : t('audit.crawlModal.stages.initializingQueue')
    );

    const steps = [
      {
        delay: 320,
        pct: 38,
        text: t('audit.crawlModal.stages.discoveringUrls', { depth: config.crawlDepth }),
      },
      { delay: 680, pct: 66, text: t('audit.crawlModal.stages.evaluatingHttp') },
      { delay: 1020, pct: 90, text: t('audit.crawlModal.stages.checkingMetadata') },
    ];

    steps.forEach((step) => {
      const id = window.setTimeout(() => {
        setProgressPct(step.pct);
        setStageText(step.text);
      }, step.delay);
      timersRef.current.push(id);
    });

    const finishId = window.setTimeout(() => {
      timersRef.current = [];
      setProgressPct(100);
      setStageText(t('audit.crawlModal.stages.complete'));
      onStartSimulatedCrawl(config);
      setSimulating(false);
      onClose();
    }, 1350);
    timersRef.current.push(finishId);
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!simulating) onClose();
      }}
      title={t('audit.crawlModal.title')}
      subtitle={t('audit.crawlModal.subtitle', { domain: projectDomain })}
      size="md"
      footer={
        <>
          <button
            type="button"
            disabled={simulating}
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {t('audit.crawlModal.cancelBtn')}
          </button>
          <button
            type="submit"
            form="crawl-config-form"
            disabled={simulating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {simulating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                {t('audit.crawlModal.simulatingBtn')}
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                {t('audit.crawlModal.startButton')}
              </>
            )}
          </button>
        </>
      }
    >
      <form id="crawl-config-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <div>
            <span className="font-semibold">{t('audit.crawlModal.simulatedModeLabel')}</span>{' '}
            {t('audit.crawlModal.simulatedModeDesc')}
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('audit.crawlModal.startingUrl')}
          </label>
          <input
            type="url"
            value={startingUrl}
            disabled={simulating}
            onChange={(e) => {
              setStartingUrl(e.target.value);
              setError('');
            }}
            placeholder={t('audit.crawlModal.startingUrlPlaceholder')}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('audit.crawlModal.maxUrls')}
            </label>
            <input
              type="number"
              min={50}
              max={25000}
              step={50}
              disabled={simulating}
              value={maxUrls}
              onChange={(e) => setMaxUrls(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('audit.crawlModal.crawlDepth')}
            </label>
            <select
              disabled={simulating}
              value={crawlDepth}
              onChange={(e) => setCrawlDepth(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((d) => (
                <option key={d} value={d}>
                  {d === 1
                    ? t('audit.crawlModal.depthOptionSingular', { count: d })
                    : t('audit.crawlModal.depthOptionPlural', { count: d })}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('audit.crawlModal.requestDelay')}
            </label>
            <select
              disabled={simulating}
              value={requestDelayMs}
              onChange={(e) => setRequestDelayMs(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="0">{t('audit.crawlModal.delayFastest')}</option>
              <option value="100">{t('audit.crawlModal.delay100')}</option>
              <option value="250">{t('audit.crawlModal.delayDefault')}</option>
              <option value="500">{t('audit.crawlModal.delay500')}</option>
              <option value="1000">{t('audit.crawlModal.delayPolite')}</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {t('audit.crawlModal.respectRobots')}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('audit.crawlModal.respectRobotsDesc')}
              </div>
            </div>
            <input
              type="checkbox"
              disabled={simulating}
              checked={respectRobotsTxt}
              onChange={(e) => setRespectRobotsTxt(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>

          <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {t('audit.crawlModal.includeSubdomains')}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('audit.crawlModal.includeSubdomainsDesc')}
                </div>
              </div>
              <input
                type="checkbox"
                disabled={simulating}
                checked={includeSubdomains}
                onChange={(e) => setIncludeSubdomains(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>
          </div>
        </div>

        {simulating && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200">{stageText}</span>
              <span className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {progressPct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};
