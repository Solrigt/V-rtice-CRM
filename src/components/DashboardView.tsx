import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Check, Database, Plus } from 'lucide-react';
import {
  DEAL_STAGES,
  type Activity,
  type Company,
  type Contact,
  type Deal,
  type DealStage,
} from '../types/crm.ts';
import { isOverdue } from '../lib/format.ts';
import { useLanguage } from '../context/LanguageContext.tsx';

interface DashboardViewProps {
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
  seeding: boolean;
  onSeedDemo: () => void;
  onToggleActivity: (activity: Activity) => void;
  onSelectDeal: (deal: Deal) => void;
  onOpenNewDeal: () => void;
  onOpenNewActivity: () => void;
  onNavigate: (tab: 'deals' | 'contacts' | 'companies' | 'activities') => void;
}

interface StageVolumeDatum {
  stage: string;
  stageId: DealStage;
  total: number;
  weighted: number;
  count: number;
}

interface FunnelStageDatum {
  stageId: DealStage;
  name: string;
  count: number;
  amount: number;
  conversionFromTop: number;
  stepConversion: number;
  fill: string;
}

const FUNNEL_STAGE_ORDER: { id: DealStage; fill: string }[] = [
  { id: 'prospeccion', fill: '#0F172A' },
  { id: 'calificacion', fill: '#1E3A8A' },
  { id: 'propuesta', fill: '#1D4ED8' },
  { id: 'negociacion', fill: '#3B82F6' },
  { id: 'ganada', fill: '#15803D' },
];

const STAGE_RANK: Record<DealStage, number> = {
  prospeccion: 0,
  calificacion: 1,
  propuesta: 2,
  negociacion: 3,
  ganada: 4,
  perdida: -1,
};

function StageVolumeTooltip({
  active,
  payload,
  metricMode,
}: {
  active?: boolean;
  payload?: Array<{ payload: StageVolumeDatum }>;
  metricMode: 'total' | 'weighted';
}) {
  const { t, formatCurrency } = useLanguage();
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-slate-900">{item.stage}</p>
      <div className="mt-1.5 space-y-1 text-slate-600">
        <div className="flex items-center justify-between gap-5">
          <span>
            {metricMode === 'total'
              ? t.dashboard.tooltipTotalAmount
              : t.dashboard.tooltipWeightedAmount}
          </span>
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            {formatCurrency(metricMode === 'total' ? item.total : item.weighted)}
          </span>
        </div>
        {metricMode === 'total' &&
          item.stageId !== 'ganada' &&
          item.stageId !== 'perdida' && (
            <div className="flex items-center justify-between gap-5">
              <span>{t.dashboard.tooltipWeighted}</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatCurrency(item.weighted)}
              </span>
            </div>
          )}
        <div className="flex items-center justify-between gap-5">
          <span>{t.dashboard.tooltipDeals}</span>
          <span className="font-mono tabular-nums text-slate-900">
            {item.count}
          </span>
        </div>
      </div>
    </div>
  );
}

function FunnelTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: FunnelStageDatum }>;
}) {
  const { t, formatCurrency } = useLanguage();
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-slate-900">{item.name}</p>
      <div className="mt-1.5 space-y-1 text-slate-600">
        <div className="flex items-center justify-between gap-5">
          <span>{t.dashboard.funnelTooltipReached}</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            {item.count}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span>{t.dashboard.funnelTooltipVolume}</span>
          <span className="font-mono tabular-nums text-slate-900">
            {formatCurrency(item.amount)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span>{t.dashboard.funnelTooltipGlobalConv}</span>
          <span className="font-mono tabular-nums font-medium text-blue-700">
            {item.conversionFromTop}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span>{t.dashboard.funnelTooltipStepConv}</span>
          <span className="font-mono tabular-nums text-slate-700">
            {item.stepConversion}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function DashboardView({
  companies,
  contacts,
  deals,
  activities,
  seeding,
  onSeedDemo,
  onToggleActivity,
  onSelectDeal,
  onOpenNewDeal,
  onOpenNewActivity,
  onNavigate,
}: DashboardViewProps) {
  const { t, formatCurrency, formatCompactCurrency, formatDate } = useLanguage();
  const [volumeMode, setVolumeMode] = useState<'total' | 'weighted'>('total');

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );
  const contactMap = useMemo(
    () => new Map(contacts.map((c) => [c.id, c])),
    [contacts]
  );

  const metrics = useMemo(() => {
    const activeDeals = deals.filter(
      (d) => d.stage !== 'ganada' && d.stage !== 'perdida'
    );
    const wonDeals = deals.filter((d) => d.stage === 'ganada');
    const lostDeals = deals.filter((d) => d.stage === 'perdida');

    const activePipelineValue = activeDeals.reduce((sum, d) => sum + d.value, 0);
    const wonRevenue = wonDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedForecast = activeDeals.reduce(
      (sum, d) => sum + Math.round((d.value * d.probability) / 100),
      0
    );
    const closedTotal = wonDeals.length + lostDeals.length;
    const winRate =
      closedTotal > 0 ? Math.round((wonDeals.length / closedTotal) * 100) : 0;

    return {
      activePipelineValue,
      activeCount: activeDeals.length,
      wonRevenue,
      wonCount: wonDeals.length,
      weightedForecast,
      winRate,
      closedTotal,
    };
  }, [deals]);

  const stageChartData = useMemo<StageVolumeDatum[]>(() => {
    return DEAL_STAGES.map((stage) => {
      const stageDeals = deals.filter((d) => d.stage === stage.id);
      const total = stageDeals.reduce((sum, d) => sum + d.value, 0);
      const weighted = stageDeals.reduce(
        (sum, d) => sum + Math.round((d.value * d.probability) / 100),
        0
      );
      return {
        stage: t.enums.dealStages[stage.id],
        stageId: stage.id,
        total,
        weighted,
        count: stageDeals.length,
      };
    });
  }, [deals, t.enums.dealStages]);

  const funnel30Days = useMemo(() => {
    const cutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentDeals = deals.filter((d) => {
      const createdMs = Date.parse(d.createdAt);
      const updatedMs = Date.parse(d.updatedAt);
      const latestMs = Math.max(
        Number.isNaN(createdMs) ? 0 : createdMs,
        Number.isNaN(updatedMs) ? 0 : updatedMs
      );
      return latestMs >= cutoffMs;
    });

    const totalEntered = recentDeals.length;
    const stages: FunnelStageDatum[] = [];

    FUNNEL_STAGE_ORDER.forEach((stage, index) => {
      const reachedDeals =
        index === 0
          ? recentDeals
          : recentDeals.filter((d) => STAGE_RANK[d.stage] >= index);

      const count = reachedDeals.length;
      const amount = reachedDeals.reduce((sum, d) => sum + d.value, 0);
      const prevCount = index === 0 ? totalEntered : stages[index - 1].count;

      const conversionFromTop =
        totalEntered > 0 ? Math.round((count / totalEntered) * 100) : 0;
      const stepConversion =
        prevCount > 0 ? Math.round((count / prevCount) * 100) : 0;

      stages.push({
        stageId: stage.id,
        name: t.enums.dealStages[stage.id],
        count,
        amount,
        conversionFromTop,
        stepConversion,
        fill: stage.fill,
      });
    });

    const wonCount = stages[stages.length - 1]?.count ?? 0;
    const overallConversion =
      totalEntered > 0 ? Math.round((wonCount / totalEntered) * 100) : 0;

    return {
      totalEntered,
      wonCount,
      overallConversion,
      stages,
      chartStages: stages.filter((s) => s.count > 0),
    };
  }, [deals, t.enums.dealStages]);

  const upcomingActivities = useMemo(() => {
    return activities
      .filter((a) => !a.completed)
      .sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return b.id - a.id;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      })
      .slice(0, 6);
  }, [activities]);

  const topActiveDeals = useMemo(() => {
    return deals
      .filter((d) => d.stage !== 'ganada' && d.stage !== 'perdida')
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [deals]);

  const isEmptyWorkspace =
    companies.length === 0 &&
    contacts.length === 0 &&
    deals.length === 0 &&
    activities.length === 0;

  if (isEmptyWorkspace) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-12 max-w-3xl">
        <p className="text-xs font-medium text-slate-500 mb-2">
          {t.dashboard.emptyEyebrow}
        </p>
        <h2 className="text-2xl font-semibold text-slate-900 tracking-tight mb-3">
          {t.dashboard.emptyTitle}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed max-w-xl mb-8">
          {t.dashboard.emptyDesc}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>
              {seeding ? t.dashboard.loadingDemo : t.dashboard.loadDemo}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenNewDeal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.dashboard.createFirstDeal}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-column flat KPI strip */}
      <section
        aria-label={t.dashboard.kpiAria}
        className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {t.dashboard.activePipeline}
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
            {formatCurrency(metrics.activePipelineValue)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {metrics.activeCount}{' '}
            {metrics.activeCount === 1
              ? t.dashboard.openDealSingular
              : t.dashboard.openDealPlural}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {t.dashboard.wonRevenue}
          </p>
          <p className="mt-2 text-2xl font-semibold text-emerald-700 font-mono tabular-nums tracking-tight">
            {formatCurrency(metrics.wonRevenue)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {metrics.wonCount}{' '}
            {metrics.wonCount === 1
              ? t.dashboard.closedDealSingular
              : t.dashboard.closedDealPlural}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {t.dashboard.weightedForecast}
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
            {formatCurrency(metrics.weightedForecast)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {t.dashboard.adjustedByProb}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {t.dashboard.winRate}
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
            {metrics.winRate}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {metrics.closedTotal > 0
              ? t.dashboard.wonOfClosed(metrics.wonCount, metrics.closedTotal)
              : t.dashboard.noClosedYet}
          </p>
        </div>
      </section>

      {/* Primary Data Visualization Row: Sales Volume by Stage + 30-Day Conversion Funnel */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Sales Volume by Stage (Recharts BarChart) */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t.dashboard.salesVolumeTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.dashboard.salesVolumeSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div
                role="group"
                aria-label={t.dashboard.volumeModeAria}
                className="inline-flex items-center p-0.5 bg-slate-100 rounded-md"
              >
                <button
                  type="button"
                  onClick={() => setVolumeMode('total')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    volumeMode === 'total'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.dashboard.total}
                </button>
                <button
                  type="button"
                  onClick={() => setVolumeMode('weighted')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    volumeMode === 'weighted'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.dashboard.weighted}
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('deals')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t.dashboard.viewPipeline}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stageChartData}
                margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="stage"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  width={78}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={<StageVolumeTooltip metricMode={volumeMode} />}
                />
                <Bar
                  dataKey={volumeMode === 'total' ? 'total' : 'weighted'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                  animationDuration={250}
                >
                  {stageChartData.map((entry) => (
                    <Cell
                      key={entry.stageId}
                      fill={
                        entry.stageId === 'ganada'
                          ? '#15803D'
                          : entry.stageId === 'perdida'
                            ? '#94A3B8'
                            : '#1D4ED8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-700 inline-block" />
                {t.dashboard.inProgress}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-700 inline-block" />
                {t.dashboard.won}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-400 inline-block" />
                {t.dashboard.lost}
              </span>
            </div>
            <span className="font-mono tabular-nums text-slate-600">
              {t.dashboard.totalDealsCount(deals.length)}
            </span>
          </div>
        </div>

        {/* Right: 30-Day Conversion Funnel (Recharts FunnelChart) */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t.dashboard.funnelTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.dashboard.funnelSubtitle}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-lg font-semibold font-mono tabular-nums text-emerald-700 leading-none">
                {funnel30Days.overallConversion}%
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {t.dashboard.netConversion}
              </p>
            </div>
          </div>

          {funnel30Days.totalEntered === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-slate-600">{t.dashboard.funnelEmpty}</p>
              <button
                type="button"
                onClick={onOpenNewDeal}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.dashboard.registerNewDeal}</span>
              </button>
            </div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <FunnelChart margin={{ top: 4, right: 16, left: 16, bottom: 4 }}>
                    <Tooltip content={<FunnelTooltip />} />
                    <Funnel
                      dataKey="count"
                      data={funnel30Days.chartStages}
                      isAnimationActive={true}
                      animationDuration={250}
                    >
                      {funnel30Days.chartStages.map((entry) => (
                        <Cell key={entry.stageId} fill={entry.fill} />
                      ))}
                      <LabelList
                        position="center"
                        fill="#FFFFFF"
                        stroke="none"
                        dataKey="name"
                        style={{ fontSize: 11, fontWeight: 500 }}
                      />
                    </Funnel>
                  </FunnelChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-100">
                      <th className="py-1.5 text-left font-medium">
                        {t.dashboard.funnelColStage}
                      </th>
                      <th className="py-1.5 text-right font-medium">
                        {t.dashboard.funnelColDeals}
                      </th>
                      <th className="py-1.5 text-right font-medium">
                        {t.dashboard.funnelColVolume}
                      </th>
                      <th className="py-1.5 text-right font-medium">
                        {t.dashboard.funnelColConv}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {funnel30Days.stages.map((st) => (
                      <tr key={st.stageId}>
                        <td className="py-1.5 text-slate-700 font-medium">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="w-2 h-2 rounded-[2px] shrink-0"
                              style={{ backgroundColor: st.fill }}
                            />
                            <span>{st.name}</span>
                          </span>
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums text-slate-900">
                          {st.count}
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums text-slate-600">
                          {formatCompactCurrency(st.amount)}
                        </td>
                        <td
                          className={`py-1.5 text-right font-mono tabular-nums font-medium ${
                            st.stageId === 'ganada'
                              ? 'text-emerald-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {st.conversionFromTop}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Lower section: Upcoming activities + Top deals + Portfolio Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t.dashboard.upcomingActivities}
            </h2>
            <button
              type="button"
              onClick={onOpenNewActivity}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.dashboard.newActivity}</span>
            </button>
          </div>

          {upcomingActivities.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">
                {t.dashboard.noUpcomingActivities}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {upcomingActivities.map((act) => {
                const overdue = isOverdue(act.dueDate, act.completed);
                const company = act.companyId ? companyMap.get(act.companyId) : null;
                const contact = act.contactId ? contactMap.get(act.contactId) : null;
                return (
                  <li
                    key={act.id}
                    className="px-6 py-3.5 flex items-start gap-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleActivity(act)}
                      aria-label={t.dashboard.markCompletedAria(act.subject)}
                      className="mt-0.5 w-4 h-4 rounded border border-slate-300 hover:border-blue-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      {act.completed && <Check className="w-3 h-3 text-blue-700" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {act.subject}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span>{t.enums.activityType[act.type]}</span>
                        {company && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[160px]">
                              {company.name}
                            </span>
                          </>
                        )}
                        {contact && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {contact.firstName} {contact.lastName}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-mono tabular-nums ${
                          overdue ? 'text-red-700 font-medium' : 'text-slate-600'
                        }`}
                      >
                        {formatDate(act.dueDate)}
                      </p>
                      {overdue && (
                        <p className="text-[11px] font-medium text-red-700 mt-0.5">
                          {t.common.overdue}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t.dashboard.priorityDeals}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('deals')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t.dashboard.viewAll}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topActiveDeals.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">{t.dashboard.noOpenDeals}</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {topActiveDeals.map((deal) => {
                const company = deal.companyId
                  ? companyMap.get(deal.companyId)
                  : null;
                return (
                  <li key={deal.id}>
                    <button
                      type="button"
                      onClick={() => onSelectDeal(deal)}
                      className="w-full px-6 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {deal.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="truncate max-w-[140px]">
                            {company ? company.name : t.dashboard.noCompany}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{t.enums.dealStages[deal.stage]}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              deal.priority === 'alta'
                                ? 'text-red-700 font-medium'
                                : 'text-slate-500'
                            }
                          >
                            {t.enums.dealPriority[deal.priority]}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                          {formatCurrency(deal.value, deal.currency)}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {deal.probability}% {t.dashboard.probShort}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900">
            {t.dashboard.portfolioTitle}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            {t.dashboard.portfolioSubtitle}
          </p>

          <div className="divide-y divide-slate-200">
            <button
              type="button"
              onClick={() => onNavigate('companies')}
              className="w-full py-3.5 flex items-center justify-between text-left hover:bg-slate-50 -mx-2 px-2 rounded transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {t.dashboard.companiesLabel}
                </p>
                <p className="text-xs text-slate-500">
                  {t.dashboard.clientsCount(
                    companies.filter((c) => c.status === 'cliente').length
                  )}
                </p>
              </div>
              <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {companies.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('contacts')}
              className="w-full py-3.5 flex items-center justify-between text-left hover:bg-slate-50 -mx-2 px-2 rounded transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {t.dashboard.contactsLabel}
                </p>
                <p className="text-xs text-slate-500">
                  {t.dashboard.qualifiedCount(
                    contacts.filter((c) => c.status === 'calificado').length
                  )}
                </p>
              </div>
              <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {contacts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('deals')}
              className="w-full py-3.5 flex items-center justify-between text-left hover:bg-slate-50 -mx-2 px-2 rounded transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {t.dashboard.dealsLabel}
                </p>
                <p className="text-xs text-slate-500">
                  {t.dashboard.openCount(metrics.activeCount)}
                </p>
              </div>
              <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {deals.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="w-full py-3.5 flex items-center justify-between text-left hover:bg-slate-50 -mx-2 px-2 rounded transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {t.dashboard.pendingLabel}
                </p>
                <p className="text-xs text-slate-500">
                  {t.dashboard.overdueCount(
                    activities.filter((a) => isOverdue(a.dueDate, a.completed))
                      .length
                  )}
                </p>
              </div>
              <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {activities.filter((a) => !a.completed).length}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
