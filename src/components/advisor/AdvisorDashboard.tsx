'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  DollarSign, 
  Award, 
  TrendingUp, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  Info,
  ExternalLink,
  Layers,
  Zap,
  Sliders,
  Calendar,
  Users
} from 'lucide-react';
import { 
  AdvisorResponse, 
  TariffCalculationResult, 
  PerCapitaAnalysisResult, 
  ForecastResult, 
  SavingsScenarioResult 
} from '@/types';
import { formatAdvisorInsight } from '@/lib/utils/localization';

interface AdvisorDashboardProps {
  isRtl: boolean;
}

export function AdvisorDashboard({ isRtl }: AdvisorDashboardProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [advisorData, setAdvisorData] = useState<AdvisorResponse | null>(null);
  const [costData, setCostData] = useState<TariffCalculationResult | null>(null);
  const [perCapitaData, setPerCapitaData] = useState<PerCapitaAnalysisResult | null>(null);
  const [forecastData, setForecastData] = useState<ForecastResult | null>(null);
  const [savingsScenarios, setSavingsScenarios] = useState<SavingsScenarioResult[]>([]);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [advisorRes, costRes, benchmarkRes] = await Promise.all([
        fetch('/api/advisor'),
        fetch('/api/cost'),
        fetch('/api/benchmark')
      ]);

      const advJson = await advisorRes.json();
      const costJson = await costRes.json();
      const benchJson = await benchmarkRes.json();

      if (advJson.success) setAdvisorData(advJson.advisor);
      if (costJson.success) {
        setCostData(costJson.tariffCost);
        setForecastData(costJson.forecast);
        setSavingsScenarios(costJson.savingsScenarios || []);
      }
      if (benchJson.success) setPerCapitaData(benchJson.perCapita);
    } catch (err) {
      console.error('Failed to load Phase 4 Advisor data:', err);
      setError('Network error loading advisor dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleTariff = async (action: 'ENABLE_DEMO_TARIFF' | 'DISABLE_TARIFF') => {
    try {
      const res = await fetch('/api/cost', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      if (data.success) {
        setCostData(data.tariffCost);
      }
    } catch (err) {
      console.error('Failed to toggle tariff:', err);
    }
  };

  const handleToggleBenchmark = async (action: 'ENABLE_DEMO_BENCHMARK' | 'DISABLE_BENCHMARK') => {
    try {
      const res = await fetch('/api/benchmark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      if (data.success) {
        setPerCapitaData(data.perCapita);
      }
    } catch (err) {
      console.error('Failed to toggle benchmark:', err);
    }
  };

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-12 text-center space-y-4 animate-pulse">
        <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 mx-auto flex items-center justify-center">
          <RefreshCw className="w-6 h-6 animate-spin" />
        </div>
        <p className="text-sm text-slate-300">
          {isRtl ? 'جاري تحميل التوصيات والتحليلات المالية...' : 'Generating AI Advisor Recommendations & Cost Analytics...'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-6 relative overflow-hidden bg-gradient-to-br from-slate-900/90 via-purple-950/30 to-sky-950/40 border border-purple-500/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {isRtl ? 'المرشد الذكي والتحليلات المالية' : 'AI Advisor & Cost Analytics'}
              </h2>
              <span className="badge-ai text-xs px-2.5 py-0.5 rounded-full font-semibold">
                AI_INFERRED & ESTIMATED
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isRtl 
                ? 'استشارات سلوكية مدعومة بالذكاء الاصطناعي مع حسابات مالية وفئوية حتمية 100%.' 
                : 'AI-inferred contextual recommendations coupled with 100% deterministic financial math.'}
            </p>
          </div>
        </div>
      </div>

      {/* 1. AI Water Advisor Section */}
      <div className="glass-card rounded-2xl p-6 space-y-4 border border-purple-500/30">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>{isRtl ? 'التوصيات والإرشادات المخصصة' : 'Personalized AI Water Advisor'}</span>
          </h3>
          <span className="badge-ai text-xs px-2.5 py-1 rounded-full font-medium">
            AI_INFERRED
          </span>
        </div>

        {advisorData && advisorData.insights.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {advisorData.insights.map((item) => {
              const formatted = formatAdvisorInsight(item, isRtl);
              const isHigh = item.priority === 'HIGH';
              const isMed = item.priority === 'MEDIUM';

              return (
                <div 
                  key={item.id} 
                  className={`rounded-xl p-4 space-y-3 border transition ${
                    isHigh 
                      ? 'bg-rose-950/40 border-rose-500/30 text-rose-100' 
                      : isMed 
                      ? 'bg-amber-950/40 border-amber-500/30 text-amber-100' 
                      : 'bg-slate-900/60 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      isHigh ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : isMed ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                    }`}>
                      {item.priority} PRIORITY
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">{item.category}</span>
                  </div>

                  <h4 className="text-sm font-bold text-white leading-snug">
                    {formatted.title}
                  </h4>

                  <p className="text-xs leading-relaxed text-slate-300">
                    {formatted.text}
                  </p>

                  <div className="pt-2 border-t border-slate-800/60 text-xs text-sky-300 flex items-start gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <span><strong>{isRtl ? 'الخطوة الإجرائية:' : 'Action:'}</strong> {formatted.actionableStep}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">
            {isRtl ? 'لا توجد توصيات خاصة حالياً.' : 'No advisor recommendations available.'}
          </div>
        )}
      </div>

      {/* 2. Municipal Tariff & Cost Analytics Section */}
      <div className="glass-card rounded-2xl p-6 space-y-5 border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 space-x-reverse">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              {isRtl ? 'تحليلات التعرفة والفاتورة المائية' : 'Water Tariff & Cost Analytics'}
            </h3>
          </div>

          <div className="flex items-center space-x-2 space-x-reverse">
            {costData?.configAvailable && costData.config?.isDemo && (
              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                DEMO / MOCK TARIFF
              </span>
            )}
            <span className="badge-estimated text-xs px-2.5 py-1 rounded-full font-medium">
              ESTIMATED
            </span>
          </div>
        </div>

        {!costData?.configAvailable ? (
          /* Tariff Unavailable State */
          <div className="bg-slate-900/80 rounded-xl p-8 text-center space-y-3 border border-slate-800">
            <Info className="w-8 h-8 text-slate-500 mx-auto" />
            <h4 className="text-sm font-bold text-slate-300">
              {isRtl ? 'إعدادات التعرفة غير متوفرة' : 'Tariff configuration unavailable'}
            </h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {isRtl 
                ? 'لم يتم ربط تعرفة بلدية معتمدة لهذا العداد. لا يتم افتراض أو اختلاق أي مبالغ مالية بدون جدول تعرفة محدد.' 
                : 'No official water utility tariff schedule is attached. Financial bills are not fabricated without a verified tariff schedule.'}
            </p>
            <button 
              onClick={() => handleToggleTariff('ENABLE_DEMO_TARIFF')}
              className="mt-2 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-semibold rounded-lg border border-slate-700 transition"
            >
              {isRtl ? 'تفعيل تعرفة تجريبية للتجربة (Demo Tariff)' : 'Enable Demo Tariff Schedule for Testing'}
            </button>
          </div>
        ) : (
          /* Configured Tariff Billing Breakdown */
          <div className="space-y-5">
            {costData.config?.isDemo && (
              <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between">
                <span>
                  ⚠️ {isRtl ? 'تنويه: هذه التعرفة مخصصة للتجربة والاختبار فقط وليست تعرفة حكومية رسمية.' : 'Notice: This tariff schedule is for testing & simulation only, not official pricing.'}
                </span>
                <button 
                  onClick={() => handleToggleTariff('DISABLE_TARIFF')}
                  className="text-[11px] text-amber-400 hover:underline font-mono"
                >
                  [{isRtl ? 'إلغاء التفعيل' : 'Disable'}]
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/80 rounded-xl p-4 border border-emerald-500/30">
                <span className="text-xs text-slate-400 block mb-1">
                  {isRtl ? 'التكلفة الإجمالية المقدرة:' : 'Estimated Monthly Cost:'}
                </span>
                <div className="text-2xl font-extrabold text-emerald-400 font-mono">
                  {costData.totalCost} <span className="text-sm font-normal text-slate-400">{costData.currency}</span>
                </div>
              </div>

              <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">
                  {isRtl ? 'الحجم الكلي المحسوب:' : 'Calculated Total Volume:'}
                </span>
                <div className="text-2xl font-extrabold text-sky-400 font-mono">
                  {costData.totalVolumeM3} <span className="text-sm font-normal text-slate-400">m³</span>
                </div>
              </div>

              <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">
                  {isRtl ? 'رسوم الخدمة الثابتة:' : 'Fixed Meter Service Fee:'}
                </span>
                <div className="text-2xl font-extrabold text-slate-300 font-mono">
                  {costData.fixedServiceFee} <span className="text-sm font-normal text-slate-400">{costData.currency}</span>
                </div>
              </div>
            </div>

            {/* Tier Breakdown Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs text-slate-300">
                <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">{isRtl ? 'شرائح الاستهلاك' : 'Tariff Tier'}</th>
                    <th className="py-2.5 px-3">{isRtl ? 'الحجم المشرّح (m³)' : 'Volume in Tier (m³)'}</th>
                    <th className="py-2.5 px-3">{isRtl ? 'سعر المتر المكعب' : 'Rate / m³'}</th>
                    <th className="py-2.5 px-3">{isRtl ? 'تكلفة الشريحة' : 'Tier Cost'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {costData.tierBreakdown.map((tb) => (
                    <tr key={tb.tierIndex} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 px-3 font-sans text-slate-400">
                        {isRtl ? `الشريحة ${tb.tierIndex}` : `Tier ${tb.tierIndex}`}
                      </td>
                      <td className="py-2.5 px-3 text-sky-400 font-bold">
                        {tb.volumeM3} m³
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {tb.ratePerM3} {costData.currency}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-400">
                        {tb.cost} {costData.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Source Metadata Citation */}
            {costData.config?.sourceMetadata && (
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-2 border-t border-slate-800">
                <Info className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  <strong>{isRtl ? 'مصدر التعرفة:' : 'Tariff Source:'}</strong> {costData.config.sourceMetadata.title}
                </span>
                {costData.config.sourceMetadata.url && (
                  <a href={costData.config.sourceMetadata.url} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline flex items-center gap-0.5">
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Household Per-Capita & Benchmark Comparison Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Left Column: Per-Capita Metric & Benchmark Status */}
        <div className="glass-card rounded-2xl p-6 space-y-4 border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              <span>{isRtl ? 'معدل استهلاك الفرد اليومي' : 'Per-Capita Daily Usage'}</span>
            </h3>
            <span className="badge-measured text-xs px-2 py-0.5 rounded font-mono">
              MEASURED / ESTIMATED
            </span>
          </div>

          {perCapitaData && (
            <div className="space-y-4">
              <div className="bg-slate-900/80 rounded-xl p-5 border border-sky-500/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block mb-1">
                    {isRtl ? 'الاستهلاك الفعلي للفرد:' : 'Actual Per-Capita Rate:'}
                  </span>
                  <div className="text-3xl font-extrabold text-sky-400 font-mono">
                    {perCapitaData.actualLitersPerPersonDay} <span className="text-sm font-normal text-slate-400">{isRtl ? 'لتر/فرد/يوم' : 'L/person/day'}</span>
                  </div>
                </div>
                <div className="text-right text-xs text-slate-400 font-mono">
                  <div>{perCapitaData.occupantsCount} {isRtl ? 'أفراد' : 'occupants'}</div>
                  <div className="text-[11px] text-slate-500">({perCapitaData.typicalDailyLiters} L/day total)</div>
                </div>
              </div>

              {/* Benchmark Comparison */}
              {!perCapitaData.benchmarkAvailable ? (
                <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 text-center space-y-2">
                  <span className="text-xs font-bold text-slate-400 block">
                    {isRtl ? 'بيانات المقارنة المعيارية غير متوفرة' : 'Benchmark data unavailable'}
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {isRtl 
                      ? 'لم يتم تحديد مستهدف معياري إقليمي معتمد. لا يتم تصنيف المنزل بـ (مرتفع/منخفض) بدون مصدر معياري موثق.' 
                      : 'No regional benchmark target configured. Household is not categorized without a verified source.'}
                  </p>
                  <button 
                    onClick={() => handleToggleBenchmark('ENABLE_DEMO_BENCHMARK')}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-medium rounded border border-slate-700 transition"
                  >
                    {isRtl ? 'تفعيل هدف معياري تجريبي' : 'Enable Demo Benchmark Target'}
                  </button>
                </div>
              ) : (
                <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">{isRtl ? 'المستهدف المعياري:' : 'Benchmark Target:'}</span>
                    <span className="font-mono font-bold text-slate-200">
                      {perCapitaData.benchmarkConfig?.targetLitersPerPersonDay} L/person/day
                    </span>
                  </div>

                  {perCapitaData.deltaVersusTarget !== undefined && (
                    <div className="flex justify-between items-center text-xs border-t border-slate-800 pt-2">
                      <span className="text-slate-400">{isRtl ? 'الفارق عن المستهدف:' : 'Delta vs Target:'}</span>
                      <span className={`font-mono font-bold ${perCapitaData.deltaVersusTarget > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {perCapitaData.deltaVersusTarget > 0 ? `+${perCapitaData.deltaVersusTarget}` : perCapitaData.deltaVersusTarget} L/person/day
                      </span>
                    </div>
                  )}

                  {perCapitaData.benchmarkConfig?.sourceMetadata && (
                    <div className="text-[10px] text-slate-500 pt-1">
                      Source: {perCapitaData.benchmarkConfig.sourceMetadata.title}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Monthly Forecast & Savings Scenarios */}
        <div className="glass-card rounded-2xl p-6 space-y-4 border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span>{isRtl ? 'التوقعات الشهرية والوفر المحتمل' : 'Monthly Forecast & Savings'}</span>
            </h3>
            <span className="badge-estimated text-xs px-2 py-0.5 rounded font-mono">
              ESTIMATED
            </span>
          </div>

          {forecastData && (
            <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800 space-y-2">
              <span className="text-xs text-slate-400 block font-medium">
                {isRtl ? 'التوقع الحتمي لنهاية الشهر الحالي:' : 'Projected End-of-Month Volume:'}
              </span>
              <div className="text-2xl font-extrabold text-emerald-400 font-mono">
                ~{forecastData.projectedVolumeM3} m³ <span className="text-sm font-normal text-slate-400">({forecastData.projectedVolumeLiters} L)</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {forecastData.explanation}
              </p>
            </div>
          )}

          {/* Deterministic Savings Scenarios */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-slate-400 block">
              💡 {isRtl ? 'سيناريوهات الوفر المالي والمائي المحتملة:' : 'Potential Deterministic Savings Scenarios:'}
            </span>
            {savingsScenarios.map((scen) => (
              <div key={scen.id} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs flex justify-between items-center">
                <div>
                  <div className="font-bold text-white">{scen.behavioralChangeDescription}</div>
                  <div className="text-[11px] text-slate-400">{scen.category}</div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-emerald-400 font-bold">+{scen.estimatedMonthlySavingsLiters} L/mo</div>
                  {scen.estimatedMonthlySavingsCost > 0 && (
                    <div className="text-teal-300 text-[11px]">+{scen.estimatedMonthlySavingsCost} {scen.currency}/mo</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
