'use client';

import React, { useState, useEffect } from 'react';
import { 
  Droplets, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  TrendingDown, 
  ShieldCheck, 
  Clock, 
  Search, 
  Activity, 
  Zap, 
  Info,
  HelpCircle,
  RefreshCw,
  Gauge
} from 'lucide-react';
import { 
  WaterFingerprint, 
  LeakAnalysisResult, 
  AnomalyRecord, 
  ReconciliationAnalysisResult,
  DataClassification
} from '@/types';
import { 
  formatLeakReason, 
  formatLeakRecommendation, 
  formatAnomalyExplanation, 
  formatReconciliationInsight 
} from '@/lib/utils/localization';

interface FingerprintDashboardProps {
  isRtl: boolean;
}

export function FingerprintDashboard({ isRtl }: FingerprintDashboardProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  const [fingerprint, setFingerprint] = useState<WaterFingerprint | null>(null);
  const [leakAnalysis, setLeakAnalysis] = useState<LeakAnalysisResult | null>(null);
  const [anomalies, setAnomalies] = useState<AnomalyRecord[]>([]);
  const [reconciliation, setReconciliation] = useState<ReconciliationAnalysisResult | null>(null);

  const fetchFingerprintData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/fingerprint');
      const data = await res.json();
      if (data.success) {
        setFingerprint(data.fingerprint);
        setLeakAnalysis(data.leakAnalysis);
        setAnomalies(data.anomalies || []);
        setReconciliation(data.reconciliation);
      } else {
        setError(data.error || 'Failed to load fingerprint data');
      }
    } catch (err) {
      console.error('Failed to fetch fingerprint data:', err);
      setError('Network error loading fingerprint data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFingerprintData();
  }, []);

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-12 text-center space-y-4 animate-pulse">
        <div className="w-12 h-12 rounded-xl bg-sky-500/20 text-sky-400 mx-auto flex items-center justify-center">
          <RefreshCw className="w-6 h-6 animate-spin" />
        </div>
        <p className="text-sm text-slate-300">
          {isRtl ? 'جاري تحليل البصمة المائية واكتشاف التسريبات...' : 'Computing Water Fingerprint & Analyzing Leak Signals...'}
        </p>
      </div>
    );
  }

  if (error || !fingerprint) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-4 border border-rose-500/30">
        <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-400 mx-auto flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <p className="text-sm text-rose-300">{error || (isRtl ? 'تعذر حساب البصمة المائية' : 'Unable to compute fingerprint')}</p>
        <button 
          onClick={fetchFingerprintData} 
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 rounded-lg transition"
        >
          {isRtl ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  const isLearning = fingerprint.status === 'LEARNING';

  return (
    <div className="space-y-6">

      {/* Header Banner: Status & Confidence Bar */}
      <div className="glass-card rounded-2xl p-6 relative overflow-hidden bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-sky-950/40 border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-3 space-x-reverse">
              <h2 className="text-xl font-bold text-white tracking-tight">
                {isRtl ? 'محرّك البصمة المائية المنزلية' : 'Household Water Fingerprint Engine'}
              </h2>
              {isLearning ? (
                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs px-3 py-1 rounded-full font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                  {isRtl ? 'مرحلة التعلم (LEARNING)' : 'LEARNING STATE'}
                </span>
              ) : (
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs px-3 py-1 rounded-full font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  {isRtl ? 'البصمة مستقرة (ESTABLISHED)' : 'FINGERPRINT ESTABLISHED'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {isRtl 
                ? 'نموذج إحصائي حتمي 100% بدون ذكاء اصطناعي حسابي. يحدد نمط الاستهلاك الطبيعي ويكتشف الانحرافات.' 
                : 'Pure deterministic 100% statistical model (No LLM math). Summarizes baseline water behavior.'}
            </p>
          </div>

          {/* Data Confidence Indicator */}
          <div className="bg-slate-900/80 rounded-xl p-3.5 border border-slate-800 min-w-[220px]">
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="text-slate-400 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                {isRtl ? 'مؤشر موثوقية البيانات:' : 'Data Confidence Score:'}
              </span>
              <span className="font-mono font-bold text-sky-400">{fingerprint.dataConfidenceScore}%</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  fingerprint.dataConfidenceScore > 75 
                    ? 'bg-gradient-to-r from-teal-500 to-emerald-400' 
                    : fingerprint.dataConfidenceScore > 40 
                    ? 'bg-gradient-to-r from-sky-500 to-teal-400' 
                    : 'bg-gradient-to-r from-amber-500 to-sky-400'
                }`}
                style={{ width: `${fingerprint.dataConfidenceScore}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 block mt-1">
              {fingerprint.readingCount} {isRtl ? 'قراءات مؤكدة عبر' : 'readings across'} {fingerprint.daysAnalyzed} {isRtl ? 'أيام' : 'days'}
            </span>
          </div>
        </div>
      </div>

      {/* A. Water Fingerprint Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1: Typical Daily Volume */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <span className="text-xs text-slate-400 block font-medium">
            {isRtl ? 'الاستهلاك اليومي النموذجي' : 'Typical Daily Consumption'}
          </span>
          <div className="text-2xl font-extrabold text-teal-400 tracking-tight font-mono">
            {fingerprint.typicalDailyLiters} <span className="text-sm font-normal text-slate-400">{isRtl ? 'لتر/يوم' : 'L/day'}</span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800/60 pt-2">
            <span>{isRtl ? 'الوسيط الإحصائي:' : 'Median:'}</span>
            <span className="font-mono text-slate-200">{fingerprint.medianDailyLiters} {isRtl ? 'لتر' : 'L'}</span>
          </div>
        </div>

        {/* Metric 2: Normal Operating Range */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <span className="text-xs text-slate-400 block font-medium">
            {isRtl ? 'النطاق التشغيلي الطبيعي' : 'Normal Operating Range'}
          </span>
          <div className="text-2xl font-extrabold text-sky-400 tracking-tight font-mono">
            {fingerprint.normalRangeMin}–{fingerprint.normalRangeMax} <span className="text-sm font-normal text-slate-400">{isRtl ? 'لتر' : 'L'}</span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800/60 pt-2">
            <span>{isRtl ? 'الحد الأدنى والأعلى المتوقع' : 'Min-Max expected bounds'}</span>
          </div>
        </div>

        {/* Metric 3: Baseline Night Usage */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <span className="text-xs text-slate-400 block font-medium">
            {isRtl ? 'خط الأساس الليلي (00:00–06:00)' : 'Night Baseline Usage'}
          </span>
          <div className="text-2xl font-extrabold text-indigo-400 tracking-tight font-mono">
            {fingerprint.baselineNightFlowRateLph} <span className="text-sm font-normal text-slate-400">{isRtl ? 'لتر/ساعة' : 'L/h'}</span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800/60 pt-2">
            <span>{isRtl ? 'إجمالي الساعات الست:' : 'Total 6h Night:'}</span>
            <span className="font-mono text-slate-200">{fingerprint.timePeriodBreakdown.night.liters} {isRtl ? 'لتر' : 'L'}</span>
          </div>
        </div>

        {/* Metric 4: Recent Trend */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <span className="text-xs text-slate-400 block font-medium">
            {isRtl ? 'التوجه الحديث (3 أيام)' : 'Recent 3-Day Trend'}
          </span>
          <div className="text-2xl font-extrabold tracking-tight font-mono flex items-center gap-2">
            {fingerprint.recentTrendPercent > 0 ? (
              <>
                <span className="text-amber-400">+{fingerprint.recentTrendPercent}%</span>
                <TrendingUp className="w-5 h-5 text-amber-400" />
              </>
            ) : fingerprint.recentTrendPercent < 0 ? (
              <>
                <span className="text-emerald-400">{fingerprint.recentTrendPercent}%</span>
                <TrendingDown className="w-5 h-5 text-emerald-400" />
              </>
            ) : (
              <span className="text-slate-400">0%</span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 border-t border-slate-800/60 pt-2">
            {isRtl ? 'مقارنة بخط الأساس التاريخي' : 'vs. historical baseline'}
          </div>
        </div>

      </div>

      {/* B. Diurnal 24-Hour Profile Heatmap & Time-of-Day Distribution */}
      <div className="glass-card rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" />
              <span>{isRtl ? 'منحنى الاستهلاك على مدار 24 ساعة (Diurnal Heatmap)' : '24-Hour Diurnal Consumption Profile'}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {isRtl ? 'توزيع متوسط الاستهلاك بالساعات (لتر/ساعة) المشتق حتمياً من القراءات.' : 'Average volume in Liters for each hour block (0..23) derived deterministically.'}
            </p>
          </div>
          <span className="badge-measured text-xs px-2.5 py-1 rounded-full font-medium">
            MEASURED & ESTIMATED
          </span>
        </div>

        {/* 24-Hour Profile Chart */}
        <div className="h-40 bg-slate-900/90 rounded-xl p-4 border border-slate-800 flex items-end justify-between gap-1 overflow-x-auto">
          {fingerprint.hourlyProfile.map((val, h) => {
            const maxVal = Math.max(...fingerprint.hourlyProfile, 1);
            const heightPct = Math.max(Math.round((val / maxVal) * 100), 8);
            const isNight = h >= 0 && h < 6;
            const isPeak = val > (fingerprint.typicalDailyLiters / 24) * 1.8;

            return (
              <div key={h} className="flex-1 min-w-[14px] flex flex-col items-center gap-1 group relative">
                <div 
                  className={`w-full rounded-t transition-all duration-300 ${
                    isPeak 
                      ? 'bg-gradient-to-t from-sky-600 to-teal-400 shadow-md shadow-sky-500/20' 
                      : isNight 
                      ? 'bg-slate-700/80 hover:bg-slate-600' 
                      : 'bg-slate-600 hover:bg-sky-500'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
                <span className="text-[9px] text-slate-500 font-mono">{h}h</span>
                
                {/* Interactive Tooltip */}
                <div className="absolute bottom-full mb-2 hidden group-hover:block bg-slate-800 border border-slate-700 text-[10px] text-slate-200 px-2 py-1.5 rounded-lg shadow-xl z-20 whitespace-nowrap">
                  <div className="font-bold text-sky-400 font-mono">{h}:00 - {h}:59</div>
                  <div>{val} {isRtl ? 'لتر' : 'Liters'}</div>
                  {isNight && <div className="text-[9px] text-indigo-300">{isRtl ? 'خط الأساس الليلي' : 'Night Baseline'}</div>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Time-of-Day Breakdown Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1">
              🌙 {isRtl ? 'الليل (00:00–06:00)' : 'Night (00-06)'}
            </span>
            <div className="text-base font-bold text-indigo-400 font-mono">
              {fingerprint.timePeriodBreakdown.night.liters} {isRtl ? 'لتر' : 'L'} <span className="text-xs text-slate-400">({fingerprint.timePeriodBreakdown.night.percentage}%)</span>
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1">
              🌅 {isRtl ? 'الصباح (06:00–12:00)' : 'Morning (06-12)'}
            </span>
            <div className="text-base font-bold text-sky-400 font-mono">
              {fingerprint.timePeriodBreakdown.morning.liters} {isRtl ? 'لتر' : 'L'} <span className="text-xs text-slate-400">({fingerprint.timePeriodBreakdown.morning.percentage}%)</span>
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1">
              ☀️ {isRtl ? 'الظهيرة (12:00–18:00)' : 'Afternoon (12-18)'}
            </span>
            <div className="text-base font-bold text-amber-400 font-mono">
              {fingerprint.timePeriodBreakdown.afternoon.liters} {isRtl ? 'لتر' : 'L'} <span className="text-xs text-slate-400">({fingerprint.timePeriodBreakdown.afternoon.percentage}%)</span>
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] text-slate-400 block mb-1">
              🌆 {isRtl ? 'المساء (18:00–24:00)' : 'Evening (18-24)'}
            </span>
            <div className="text-base font-bold text-teal-400 font-mono">
              {fingerprint.timePeriodBreakdown.evening.liters} {isRtl ? 'لتر' : 'L'} <span className="text-xs text-slate-400">({fingerprint.timePeriodBreakdown.evening.percentage}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* C. Leak Monitoring Card & D. Anomaly Spike History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* C. Leak Monitoring Card (Left Column) */}
        <div className="glass-card rounded-2xl p-6 space-y-5 border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-amber-400" />
              <span>{isRtl ? 'مراقبة التسريبات المستمرة' : 'Continuous Leak Monitor'}</span>
            </h3>
            <span className="badge-measured text-[10px] px-2 py-0.5 rounded font-mono">
              DETERMINISTIC
            </span>
          </div>

          {/* Status Badge Indicator */}
          {leakAnalysis?.status === 'POSSIBLE_LEAK' ? (
            <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-4 space-y-3">
              <div className="flex items-center space-x-2 space-x-reverse text-rose-400">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 animate-bounce" />
                <span className="font-extrabold text-sm tracking-wide uppercase">
                  {isRtl ? 'اشتباه وجود تسريب (POSSIBLE LEAK)' : 'POSSIBLE LEAK DETECTED'}
                </span>
              </div>
              <div className="space-y-1">
                {leakAnalysis.reasonDetails && leakAnalysis.reasonDetails.length > 0 ? (
                  leakAnalysis.reasonDetails.map((detail, idx) => (
                    <p key={idx} className="text-xs text-rose-200 leading-relaxed font-medium">
                      {formatLeakReason(detail, isRtl)}
                    </p>
                  ))
                ) : (
                  (leakAnalysis.reasons || []).map((reason, idx) => (
                    <p key={idx} className="text-xs text-rose-200 leading-relaxed font-medium">
                      {formatLeakReason(reason, isRtl)}
                    </p>
                  ))
                )}
              </div>
            </div>
          ) : leakAnalysis?.status === 'WATCH' ? (
            <div className="bg-amber-950/60 border border-amber-500/40 rounded-xl p-4 space-y-3">
              <div className="flex items-center space-x-2 space-x-reverse text-amber-400">
                <Info className="w-5 h-5 flex-shrink-0" />
                <span className="font-extrabold text-sm tracking-wide uppercase">
                  {isRtl ? 'تحت المراقبة (WATCH)' : 'WATCH STATUS'}
                </span>
              </div>
              <div className="space-y-1">
                {leakAnalysis.reasonDetails && leakAnalysis.reasonDetails.length > 0 ? (
                  leakAnalysis.reasonDetails.map((detail, idx) => (
                    <p key={idx} className="text-xs text-amber-200 leading-relaxed font-medium">
                      {formatLeakReason(detail, isRtl)}
                    </p>
                  ))
                ) : (
                  (leakAnalysis.reasons || []).map((reason, idx) => (
                    <p key={idx} className="text-xs text-amber-200 leading-relaxed font-medium">
                      {formatLeakReason(reason, isRtl)}
                    </p>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-950/50 border border-emerald-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center space-x-2 space-x-reverse text-emerald-400">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <span className="font-extrabold text-sm tracking-wide uppercase">
                  {isRtl ? 'حالة سليمة وطبيعية (NORMAL)' : 'NORMAL OPERATION'}
                </span>
              </div>
              <p className="text-xs text-emerald-200 leading-relaxed">
                {isRtl 
                  ? 'لم يُسجل أي استهلاك مستمر غير مفسر خلال ساعات الليل.' 
                  : 'No continuous nighttime usage or unexplained background leaks detected.'}
              </p>
            </div>
          )}

          {/* Supporting Metrics */}
          {leakAnalysis && (
            <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">{isRtl ? 'معدل التدفق الليلي الحالي:' : 'Current Night Flow:'}</span>
                <span className="font-mono text-slate-200">{leakAnalysis.currentNightFlowLph} {isRtl ? 'لتر/ساعة' : 'L/h'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">{isRtl ? 'خط الأساس المعياري:' : 'Baseline Night Rate:'}</span>
                <span className="font-mono text-slate-200">{leakAnalysis.baselineNightFlowLph} {isRtl ? 'لتر/ساعة' : 'L/h'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">{isRtl ? 'الفارق غير المفسر:' : 'Unaccounted Gap:'}</span>
                <span className="font-mono text-amber-400">{leakAnalysis.unaccountedContinuousLiters} {isRtl ? 'لتر' : 'L'}</span>
              </div>
            </div>
          )}

          {/* Recommended Next Step */}
          {leakAnalysis && (
            <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/80 text-xs space-y-1">
              <span className="text-slate-400 font-semibold block">
                💡 {isRtl ? 'التوصية والإجراء الموصى به:' : 'Recommended Action:'}
              </span>
              <p className="text-slate-300 leading-relaxed">
                {formatLeakRecommendation(leakAnalysis, isRtl)}
              </p>
            </div>
          )}
        </div>

        {/* D. Anomaly & Spike History Table (Right 2 Columns) */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-6 space-y-4 border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-sky-400" />
              <span>{isRtl ? 'سجل القفزات والانحرافات المستكشفة' : 'Detected Anomalies & Spikes'}</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              {anomalies.length} {isRtl ? 'حالات مستكشفة' : 'records'}
            </span>
          </div>

          {anomalies.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs text-slate-300">
                <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">{isRtl ? 'الخطورة' : 'Severity'}</th>
                    <th className="py-3 px-3">{isRtl ? 'التاريخ والوقت' : 'Timestamp'}</th>
                    <th className="py-3 px-3">{isRtl ? 'القيمة الملحوظة' : 'Observed'}</th>
                    <th className="py-3 px-3">{isRtl ? 'النطاق المتوقع' : 'Expected'}</th>
                    <th className="py-3 px-3">{isRtl ? 'التفسير' : 'Explanation'}</th>
                    <th className="py-3 px-3">{isRtl ? 'المصدر' : 'Source'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {anomalies.map((anom) => (
                    <tr key={anom.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-3 font-sans">
                        {anom.severity === 'HIGH' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            HIGH
                          </span>
                        ) : anom.severity === 'MEDIUM' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            MEDIUM
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30">
                            LOW
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-400 font-sans text-[11px] whitespace-nowrap">
                        {new Date(anom.timestamp).toLocaleString(isRtl ? 'ar-SA' : 'en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="py-3 px-3 font-bold text-amber-400">
                        {anom.observedValue} {isRtl ? 'لتر' : 'L'}
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {anom.expectedMin}–{anom.expectedMax} {isRtl ? 'لتر' : 'L'}
                      </td>
                      <td className="py-3 px-3 font-sans text-slate-300 text-[11px] max-w-xs leading-normal">
                        {formatAnomalyExplanation(anom, isRtl)}
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <span className="badge-measured px-1.5 py-0.5 rounded text-[9px]">
                          {anom.provenance}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-xs text-slate-300 font-medium">
                {isRtl ? 'لا توجد قفزات غير عادية أو انحرافات مسجلة حالياً.' : 'No consumption spikes or anomalies detected.'}
              </p>
            </div>
          )}
        </div>

      </div>

      {/* E. Hybrid Reconciliation Insight Card */}
      {reconciliation && (
        <div className="glass-card rounded-2xl p-6 space-y-5 border border-sky-500/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 space-x-reverse">
              <ShieldCheck className="w-5 h-5 text-sky-400" />
              <h3 className="text-base font-bold text-white">
                {isRtl ? 'نظام المطابقة المزدوج (Hybrid Reconciliation)' : 'Hybrid Reconciliation Integration'}
              </h3>
            </div>

            <div className="flex items-center space-x-2 space-x-reverse text-xs">
              <span className="badge-measured px-2.5 py-1 rounded-full font-medium">
                MEASURED (Meter)
              </span>
              <span>vs</span>
              <span className="badge-estimated px-2.5 py-1 rounded-full font-medium">
                ESTIMATED (Activities)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900/80 rounded-xl p-4 border border-emerald-500/30">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-slate-400">{isRtl ? 'إجمالي العداد المؤكد:' : 'Total Measured Meter:'}</span>
                <span className="badge-measured text-[9px] px-1.5 py-0.2 rounded">MEASURED</span>
              </div>
              <div className="text-2xl font-extrabold text-emerald-400 font-mono">
                {reconciliation.measuredTotalLiters} <span className="text-sm font-normal text-slate-400">{isRtl ? 'لتر' : 'L'}</span>
              </div>
            </div>

            <div className="bg-slate-900/80 rounded-xl p-4 border border-amber-500/30">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-slate-400">{isRtl ? 'إجمالي الأنشطة المسجلة:' : 'Total Logged Activities:'}</span>
                <span className="badge-estimated text-[9px] px-1.5 py-0.2 rounded">ESTIMATED</span>
              </div>
              <div className="text-2xl font-extrabold text-amber-400 font-mono">
                {reconciliation.estimatedActivityLiters} <span className="text-sm font-normal text-slate-400">{isRtl ? 'لتر' : 'L'}</span>
              </div>
            </div>

            <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-slate-400">{isRtl ? 'الفارق غير المفسر:' : 'Unaccounted Difference:'}</span>
                <span className="text-[10px] text-slate-500 font-mono">({reconciliation.unaccountedPercentage}%)</span>
              </div>
              <div className="text-2xl font-extrabold text-sky-400 font-mono">
                {reconciliation.unaccountedLiters} <span className="text-sm font-normal text-slate-400">{isRtl ? 'لتر' : 'L'}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 leading-relaxed flex items-start gap-3">
            <Info className="w-5 h-5 text-sky-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white block mb-0.5">
                {isRtl ? 'تحليل المطابقة:' : 'Reconciliation Analysis:'}
              </span>
              {formatReconciliationInsight(reconciliation, isRtl)}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
