import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../../i18n/I18nContext';
import { ChartComparisonPoint, ComparisonDeltas, PeriodTotals } from '../../utils/seoPerformanceHelpers';

interface PerformanceChartsGridProps {
  data: ChartComparisonPoint[];
  compareActive: boolean;
  totals: PeriodTotals;
  compareTotals: PeriodTotals | null;
  deltas: ComparisonDeltas | null;
  currentLabel: string;
  compareLabel: string;
}

interface MetricChartCardProps {
  title: string;
  subtitle: string;
  valueLabel: string;
  deltaBadge?: { text: string; positive: boolean } | null;
  data: ChartComparisonPoint[];
  dataKey: 'clicks' | 'impressions' | 'ctr' | 'position';
  compareKey: 'compareClicks' | 'compareImpressions' | 'compareCtr' | 'comparePosition';
  color: string;
  compareColor: string;
  compareActive: boolean;
  currentLabel: string;
  compareLabel: string;
  reversedY?: boolean;
  yFormatter?: (val: number) => string;
  valueFormatter: (val: number) => string;
}

const MetricChartCard: React.FC<MetricChartCardProps> = ({
  title,
  subtitle,
  valueLabel,
  deltaBadge,
  data,
  dataKey,
  compareKey,
  color,
  compareColor,
  compareActive,
  currentLabel,
  compareLabel,
  reversedY = false,
  yFormatter,
  valueFormatter,
}) => {
  const { t } = useI18n();

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="font-display text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {valueLabel}
            </span>
            {deltaBadge && (
              <span
                className={`text-xs font-semibold tabular-nums ${
                  deltaBadge.positive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {deltaBadge.text}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            {subtitle}
          </span>
          {compareActive && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-0.5 w-3 border-t-2 border-dashed"
                style={{ borderColor: compareColor }}
              />
              {t('performance.charts.compareSeries')}
            </span>
          )}
        </div>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
            <XAxis
              dataKey="shortDate"
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              minTickGap={22}
            />
            <YAxis
              reversed={reversedY}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={yFormatter}
              domain={reversedY ? ['dataMin - 0.5', 'dataMax + 0.5'] : ['auto', 'auto']}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const pt = payload[0].payload as ChartComparisonPoint;
                const currVal = pt[dataKey];
                const cmpVal = pt[compareKey];
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {currentLabel}: {pt.fullDate}
                    </div>
                    <div className="mt-0.5 tabular-nums text-slate-700 dark:text-slate-300">
                      {title}: <span className="font-semibold">{valueFormatter(currVal)}</span>
                    </div>
                    {compareActive && cmpVal !== null && (
                      <div className="mt-1.5 border-t border-slate-100 pt-1.5 dark:border-slate-800">
                        <div className="text-slate-500 dark:text-slate-400">
                          {compareLabel}: {pt.compareDate ?? '—'}
                        </div>
                        <div className="tabular-nums text-slate-600 dark:text-slate-300">
                          {t('performance.charts.baselineLabel')}:{' '}
                          <span className="font-semibold">{valueFormatter(cmpVal)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              name={title}
              stroke={color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            {compareActive && (
              <Line
                type="monotone"
                dataKey={compareKey}
                name={t('performance.charts.compareLineName', { title })}
                stroke={compareColor}
                strokeWidth={1.75}
                strokeDasharray="4 4"
                dot={false}
                connectNulls={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const PerformanceChartsGrid: React.FC<PerformanceChartsGridProps> = ({
  data,
  compareActive,
  totals,
  deltas,
  currentLabel,
  compareLabel,
}) => {
  const { t, formatNumber } = useI18n();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <MetricChartCard
        title={t('performance.charts.clicksTitle')}
        subtitle={t('performance.charts.clicksSubtitle')}
        valueLabel={formatNumber(totals.clicks)}
        deltaBadge={
          deltas
            ? {
                text: `${deltas.clicksPct >= 0 ? '+' : ''}${deltas.clicksPct}%`,
                positive: deltas.clicksPct >= 0,
              }
            : null
        }
        data={data}
        dataKey="clicks"
        compareKey="compareClicks"
        color="#2563eb"
        compareColor="#93c5fd"
        compareActive={compareActive}
        currentLabel={currentLabel}
        compareLabel={compareLabel}
        yFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))}
        valueFormatter={(v) => formatNumber(v)}
      />

      <MetricChartCard
        title={t('performance.charts.impressionsTitle')}
        subtitle={t('performance.charts.impressionsSubtitle')}
        valueLabel={formatNumber(totals.impressions)}
        deltaBadge={
          deltas
            ? {
                text: `${deltas.impressionsPct >= 0 ? '+' : ''}${deltas.impressionsPct}%`,
                positive: deltas.impressionsPct >= 0,
              }
            : null
        }
        data={data}
        dataKey="impressions"
        compareKey="compareImpressions"
        color="#0ea5e9"
        compareColor="#7dd3fc"
        compareActive={compareActive}
        currentLabel={currentLabel}
        compareLabel={compareLabel}
        yFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
        valueFormatter={(v) => formatNumber(v)}
      />

      <MetricChartCard
        title={t('performance.charts.ctrAxisTitle')}
        subtitle={t('performance.charts.ctrShortSubtitle')}
        valueLabel={`${totals.ctr.toFixed(2)}%`}
        deltaBadge={
          deltas
            ? {
                text: `${deltas.ctrPct >= 0 ? '+' : ''}${deltas.ctrPct}%`,
                positive: deltas.ctrPct >= 0,
              }
            : null
        }
        data={data}
        dataKey="ctr"
        compareKey="compareCtr"
        color="#16a34a"
        compareColor="#86efac"
        compareActive={compareActive}
        currentLabel={currentLabel}
        compareLabel={compareLabel}
        yFormatter={(v) => `${v}%`}
        valueFormatter={(v) => `${v.toFixed(2)}%`}
      />

      <MetricChartCard
        title={t('performance.charts.positionTitle')}
        subtitle={t('performance.charts.positionAxisSubtitle')}
        valueLabel={`#${totals.position.toFixed(1)}`}
        deltaBadge={
          deltas
            ? {
                text: `${deltas.positionPct >= 0 ? '+' : ''}${deltas.positionPct}% (${
                  deltas.positionDiff <= 0 ? '' : '+'
                }${deltas.positionDiff})`,
                positive: deltas.positionPct >= 0,
              }
            : null
        }
        data={data}
        dataKey="position"
        compareKey="comparePosition"
        color="#d97706"
        compareColor="#fcd34d"
        compareActive={compareActive}
        currentLabel={currentLabel}
        compareLabel={compareLabel}
        reversedY
        yFormatter={(v) => `#${v}`}
        valueFormatter={(v) => `#${v.toFixed(1)}`}
      />
    </div>
  );
};

