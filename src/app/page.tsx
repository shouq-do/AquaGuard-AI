'use client';

import React, { useState, useEffect } from 'react';
import { 
  Droplets, 
  Camera, 
  CheckCircle2, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  Home, 
  Clock, 
  FileText, 
  Globe,
  Sliders,
  User,
  Activity as ActivityIcon
} from 'lucide-react';
import { DataClassification, MeterReadingRecord, ConsumptionIntervalResult } from '@/types';
import { useSession } from 'next-auth/react';
import { MeterCameraModal } from '@/components/camera/MeterCameraModal';
import { ActivityLogger } from '@/components/activities/ActivityLogger';
import { FingerprintDashboard } from '@/components/fingerprint/FingerprintDashboard';
import { AdvisorDashboard } from '@/components/advisor/AdvisorDashboard';
import { AuthModal } from '@/components/auth/AuthModal';

export default function HomePage() {
  const { data: session } = useSession();
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'flow' | 'activities' | 'fingerprint' | 'advisor' | 'setup'>('flow');
  
  // Household State
  const [household, setHousehold] = useState({
    name: 'منزل الرياض (Al-Riyadh Villa)',
    occupants: 4,
    meterSerial: 'SA-W-994821',
    tariffRate: 0.15
  });

  // Flow State
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  
  // Readings & Consumption State
  const [readings, setReadings] = useState<MeterReadingRecord[]>([]);
  const [latestConsumption, setLatestConsumption] = useState<ConsumptionIntervalResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Load initial readings from API
  useEffect(() => {
    fetchReadings();
  }, []);

  const fetchReadings = async () => {
    try {
      const res = await fetch('/api/meter/readings');
      const data = await res.json();
      if (data.success && data.readings) {
        setReadings(data.readings);
      }
    } catch (err) {
      console.error('Failed to fetch readings:', err);
    }
  };

  // Callback when reading is confirmed in MeterCameraModal
  const handleConfirmReadingFromModal = async (
    confirmedValue: number, 
    aiResult: any, 
    privateImageKey: string | null
  ) => {
    try {
      const res = await fetch('/api/meter/readings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meterId: 'meter-main-01',
          confirmedValue,
          readAt: new Date().toISOString(),
          aiDetectedValue: aiResult?.candidateValue || null,
          aiConfidence: aiResult?.confidence || null,
          privateImageKey,
          notes: aiResult ? 'Confirmed via AI Vision Scanner' : 'Manual Entry'
        })
      });

      const data = await res.json();
      if (data.success) {
        setIsScanModalOpen(false);
        await fetchReadings();
        if (data.measuredConsumption) {
          setLatestConsumption(data.measuredConsumption);
          setStatusMessage(
            lang === 'ar' 
              ? `تم تسجيل القراءة بنجاح! الاستهلاك المحسوب: +${data.measuredConsumption.deltaLiters} لتر` 
              : `Reading recorded! Calculated consumption: +${data.measuredConsumption.deltaLiters} Liters`
          );
        } else {
          setStatusMessage(
            lang === 'ar' 
              ? 'تم تسجيل القراءة الأولى بنجاح كخط أساس (Baseline).' 
              : 'Initial baseline reading recorded successfully.'
          );
        }
      }
    } catch (err) {
      console.error('Save reading error:', err);
    }
  };

  const isRtl = lang === 'ar';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col font-sans">
      {/* Header Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-teal-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Droplets className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">صَوْن</h1>
            <p className="text-xs text-slate-400">
              {isRtl ? 'منصة البصمة المائية المنزلية الذكية' : 'AI Household Water Consumption Fingerprint Platform'}
            </p>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex items-center space-x-3 space-x-reverse">
          <button 
            onClick={() => setIsAuthModalOpen(true)}
            className="flex items-center space-x-1.5 space-x-reverse text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700 transition font-medium"
          >
            <User className="w-3.5 h-3.5 text-purple-400" />
            <span>{session?.user ? (session.user.name || session.user.email) : (isRtl ? 'حسابي / تسجيل الدخول' : 'Account / Sign In')}</span>
          </button>

          <button 
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="flex items-center space-x-1.5 space-x-reverse text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700 transition"
          >
            <Globe className="w-3.5 h-3.5 text-sky-400" />
            <span>{lang === 'ar' ? 'English (LTR)' : 'العربية (RTL)'}</span>
          </button>

          <div className="hidden md:flex items-center text-xs bg-slate-800/80 border border-slate-700/60 rounded-lg px-3 py-1.5 text-slate-300">
            <Home className="w-3.5 h-3.5 text-teal-400 ml-1.5" />
            <span>{household.name}</span>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

        {/* Architecture Data Classification Banner */}
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-sky-500">
          <div className="flex items-center space-x-3 space-x-reverse">
            <ShieldCheck className="w-5 h-5 text-sky-400 flex-shrink-0" />
            <div className="text-xs text-slate-300">
              <span className="font-semibold text-white">
                {isRtl ? 'مبدأ موثوقية البيانات في صَوْن:' : 'Saon AI Data Integrity Framework:'}
              </span>{' '}
              {isRtl 
                ? 'الحسابات العدديّة حتمية ومبنية في الكود التطبقي (TypeScript Engine)، بينما الذكاء الاصطناعي مخصص لتحليل صور العدادات والأدوات والاستنتاجات.'
                : 'Numerical calculations are deterministic in TypeScript. LLM is strictly reserved for multimodal vision analysis.'}
            </div>
          </div>
          
          <div className="flex items-center space-x-2 space-x-reverse text-xs">
            <span className="badge-measured px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              MEASURED
            </span>
            <span className="badge-estimated px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              ESTIMATED
            </span>
            <span className="badge-ai px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
              AI_INFERRED
            </span>
          </div>
        </div>

        {/* System Alert Status Toast */}
        {statusMessage && (
          <div className="bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 px-4 py-3 rounded-xl flex items-center justify-between text-sm animate-fade-in">
            <div className="flex items-center space-x-2 space-x-reverse">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <button onClick={() => setStatusMessage(null)} className="text-xs text-emerald-400 hover:underline">
              {isRtl ? 'إغلاق' : 'Dismiss'}
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-800 space-x-4 space-x-reverse text-sm font-medium overflow-x-auto">
          <button
            onClick={() => setActiveTab('flow')}
            className={`pb-3 flex items-center space-x-2 space-x-reverse border-b-2 transition whitespace-nowrap ${
              activeTab === 'flow'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>{isRtl ? 'قراءة العداد المباشرة (MEASURED)' : 'Meter Readings (MEASURED)'}</span>
          </button>

          <button
            onClick={() => setActiveTab('activities')}
            className={`pb-3 flex items-center space-x-2 space-x-reverse border-b-2 transition whitespace-nowrap ${
              activeTab === 'activities'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ActivityIcon className="w-4 h-4" />
            <span>{isRtl ? 'سجل أنشطة المياه (ESTIMATED)' : 'Activity Logger (ESTIMATED)'}</span>
          </button>

          <button
            onClick={() => setActiveTab('fingerprint')}
            className={`pb-3 flex items-center space-x-2 space-x-reverse border-b-2 transition whitespace-nowrap ${
              activeTab === 'fingerprint'
                ? 'border-teal-500 text-teal-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Droplets className="w-4 h-4" />
            <span>{isRtl ? 'البصمة المائية المنزلية (Water Fingerprint)' : 'Water Fingerprint'}</span>
          </button>

          <button
            onClick={() => setActiveTab('advisor')}
            className={`pb-3 flex items-center space-x-2 space-x-reverse border-b-2 transition whitespace-nowrap ${
              activeTab === 'advisor'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{isRtl ? 'المرشد الذكي والتحليلات المالية' : 'AI Advisor & Cost Analytics'}</span>
          </button>

          <button
            onClick={() => setActiveTab('setup')}
            className={`pb-3 flex items-center space-x-2 space-x-reverse border-b-2 transition whitespace-nowrap ${
              activeTab === 'setup'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>{isRtl ? 'إعدادات المنزل والعداد' : 'Household & Meter Setup'}</span>
          </button>
        </div>

        {/* Tab 1: Core Flow (Scanner & Deterministic Consumption Calculation) */}
        {activeTab === 'flow' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Left Column: Quick Actions & Camera Scanner Launcher */}
            <div className="space-y-6">
              
              {/* Primary Action Card */}
              <div className="glass-card rounded-2xl p-6 bg-gradient-to-br from-slate-900/90 to-sky-950/40 border border-sky-500/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                    <Camera className="w-5 h-5" />
                  </div>
                  <span className="badge-ai text-xs px-2.5 py-0.5 rounded-full font-medium">
                    Vision AI
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white mb-2">
                  {isRtl ? 'مسح عداد المياه بالذكاء الاصطناعي' : 'Scan Meter with Vision AI'}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed mb-6">
                  {isRtl 
                    ? 'التقط صورة لعداد المياه الخاص بك. يحلل نموذج Gemini Vision الأرقام، ويطلب منك التأكيد لتسجيل قراءة معتمدة.'
                    : 'Photograph your water meter. Gemini Vision reads the digits, prompting your explicit confirmation.'}
                </p>

                <button
                  onClick={() => setIsScanModalOpen(true)}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-semibold shadow-lg shadow-sky-600/25 flex items-center justify-center space-x-2 space-x-reverse transition cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                  <span>{isRtl ? 'فتح الكاميرا ومسح العداد الآن' : 'Launch Camera & Scan Meter'}</span>
                </button>
              </div>

              {/* Household Status Brief */}
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {isRtl ? 'تفاصيل العداد المربوط' : 'Linked Meter Specs'}
                </h4>
                <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">{isRtl ? 'الرقم التسلسلي:' : 'Serial:'}</span>
                  <span className="font-mono text-sky-400">{household.meterSerial}</span>
                </div>
                <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">{isRtl ? 'وحدة القياس:' : 'Unit:'}</span>
                  <span className="text-slate-200">متر مكعب (m³)</span>
                </div>
                <div className="flex justify-between items-center text-xs py-1.5">
                  <span className="text-slate-400">{isRtl ? 'عدد الأفراد:' : 'Occupants:'}</span>
                  <span className="text-slate-200">{household.occupants} أفراد</span>
                </div>
              </div>

            </div>

            {/* Middle & Right Column: Measured Consumption & History */}
            <div className="lg:col-span-2 space-y-6">

              {/* Deterministic Consumption Card (The Core Deliverable) */}
              <div className="glass-card rounded-2xl p-6 relative overflow-hidden border border-emerald-500/30">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-white">
                      {isRtl ? 'الاستهلاك المباشر المحسوب (Measured Consumption)' : 'Direct Measured Consumption'}
                    </h3>
                  </div>

                  <span className="badge-measured text-xs px-3 py-1 rounded-full font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    MEASURED
                  </span>
                </div>

                {latestConsumption ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Metric 1: Delta Liters */}
                      <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800">
                        <span className="text-xs text-slate-400 block mb-1">
                          {isRtl ? 'الاستهلاك الصافي (لتر)' : 'Consumption Delta'}
                        </span>
                        <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400 tracking-tight">
                          +{latestConsumption.deltaLiters} <span className="text-sm font-normal text-slate-400">L</span>
                        </div>
                        <span className="text-[11px] text-slate-500 block mt-1">
                          (+{latestConsumption.deltaM3} m³)
                        </span>
                      </div>

                      {/* Metric 2: Time Interval */}
                      <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800">
                        <span className="text-xs text-slate-400 block mb-1">
                          {isRtl ? 'الفترة الزمنية بين القراءتين' : 'Time Interval'}
                        </span>
                        <div className="text-2xl sm:text-3xl font-extrabold text-sky-400 tracking-tight">
                          {latestConsumption.durationHours} <span className="text-sm font-normal text-slate-400">ساعة</span>
                        </div>
                        <span className="text-[11px] text-slate-500 block mt-1">
                          {isRtl ? 'بين القراءة السابقة والحالية' : 'Between readings'}
                        </span>
                      </div>

                      {/* Metric 3: Average Flow Rate */}
                      <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800">
                        <span className="text-xs text-slate-400 block mb-1">
                          {isRtl ? 'معدل التدفق المتوسط' : 'Avg Flow Rate'}
                        </span>
                        <div className="text-2xl sm:text-3xl font-extrabold text-teal-400 tracking-tight">
                          {latestConsumption.averageFlowRateLph} <span className="text-sm font-normal text-slate-400">L/h</span>
                        </div>
                        <span className="text-[11px] text-slate-500 block mt-1">
                          {isRtl ? 'لتر لكل ساعة' : 'Liters per hour'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-300 flex items-center justify-between">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Clock className="w-4 h-4 text-slate-400" />
                        <span>
                          {isRtl ? 'القراءة السابقة:' : 'Prev:'} <strong className="font-mono text-slate-100">{latestConsumption.previousReading.confirmedValue} m³</strong>
                        </span>
                        <span>←</span>
                        <span>
                          {isRtl ? 'القراءة الحالية:' : 'Current:'} <strong className="font-mono text-emerald-400">{latestConsumption.currentReading.confirmedValue} m³</strong>
                        </span>
                      </div>

                      <span className="text-slate-500 font-mono text-[11px]">
                        {new Date(latestConsumption.currentReading.readAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-slate-800/80 mx-auto flex items-center justify-center text-slate-500">
                      <Droplets className="w-6 h-6" />
                    </div>
                    <p className="text-sm text-slate-300 font-medium">
                      {isRtl 
                        ? 'توجد قراءة أولية واحدة فقط حالياً. التقط قراءة ثانية لحساب الاستهلاك المباشر!' 
                        : 'Single reading baseline recorded. Take a 2nd reading to calculate consumption delta!'}
                    </p>
                    <button
                      onClick={() => setIsScanModalOpen(true)}
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold transition"
                    >
                      {isRtl ? 'تسجيل القراءة الثانية الآن' : 'Record 2nd Reading Now'}
                    </button>
                  </div>
                )}
              </div>

              {/* Meter Readings History Table */}
              <div className="glass-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-400" />
                    <span>{isRtl ? 'سجل القراءات المؤكدة (Confirmed Meter Log)' : 'Confirmed Meter Log'}</span>
                  </h4>
                  <span className="text-xs text-slate-400 font-mono">
                    {readings.length} {isRtl ? 'قراءات' : 'readings'}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs text-slate-300">
                    <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-3">{isRtl ? 'التاريخ والوقت' : 'Timestamp'}</th>
                        <th className="py-3 px-3">{isRtl ? 'القراءة المؤكدة (m³)' : 'Confirmed (m³)'}</th>
                        <th className="py-3 px-3">{isRtl ? 'اقتراح AI' : 'AI Candidate'}</th>
                        <th className="py-3 px-3">{isRtl ? 'التصنيف' : 'Classification'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {readings.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3 text-slate-400 font-sans">
                            {new Date(r.readAt).toLocaleString(isRtl ? 'ar-SA' : 'en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="py-3 px-3 font-bold text-emerald-400">
                            {r.confirmedValue.toFixed(2)} m³
                          </td>
                          <td className="py-3 px-3 text-slate-400">
                            {r.aiDetectedValue ? `${r.aiDetectedValue.toFixed(2)} m³ (${Math.round((r.aiConfidence || 0) * 100)}%)` : '—'}
                          </td>
                          <td className="py-3 px-3">
                            <span className="badge-measured px-2 py-0.5 rounded text-[10px] font-sans">
                              MEASURED
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* Tab 2: Activity Logger (Phase 2 Focus) */}
        {activeTab === 'activities' && (
          <ActivityLogger 
            isRtl={isRtl} 
            totalMeasuredLiters={latestConsumption ? latestConsumption.deltaLiters : 140}
          />
        )}

        {/* Tab 3: Phase 3 Water Fingerprint & Anomaly Dashboard */}
        {activeTab === 'fingerprint' && (
          <FingerprintDashboard isRtl={isRtl} />
        )}

        {/* Tab 4: Phase 4 AI Advisor & Cost Analytics */}
        {activeTab === 'advisor' && (
          <AdvisorDashboard isRtl={isRtl} />
        )}

        {/* Tab 4: Household Setup */}
        {activeTab === 'setup' && (
          <div className="glass-card rounded-2xl p-6 max-w-2xl mx-auto space-y-6">
            <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
              {isRtl ? 'إعدادات منزل الرياض والعداد' : 'Household & Meter Configuration'}
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1.5">{isRtl ? 'اسم المنزل:' : 'Household Name:'}</label>
                <input 
                  type="text" 
                  value={household.name}
                  onChange={(e) => setHousehold({ ...household, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">{isRtl ? 'عدد الساكنين:' : 'Occupants:'}</label>
                  <input 
                    type="number" 
                    value={household.occupants}
                    onChange={(e) => setHousehold({ ...household, occupants: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">{isRtl ? 'الرقم التسلسلي للعداد:' : 'Meter Serial:'}</label>
                  <input 
                    type="text" 
                    value={household.meterSerial}
                    onChange={(e) => setHousehold({ ...household, meterSerial: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </div>

              <button 
                onClick={() => setStatusMessage(isRtl ? 'تم تحديث بيانات المنزل بنجاح' : 'Household settings saved.')}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-lg transition"
              >
                {isRtl ? 'حفظ التغييرات' : 'Save Configuration'}
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Multimodal AI Vision Scanner Modal with Live Camera & File Upload Fallback */}
      <MeterCameraModal 
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        onConfirmReading={handleConfirmReadingFromModal}
        isRtl={isRtl}
      />

      {/* Authentication Modal */}
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        isRtl={isRtl}
      />

      {/* App Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        <p>صَوْن (Saon AI) — {isRtl ? 'جميع الحسابات الهندسية حتمية 100%' : 'All core mathematical calculations are 100% deterministic'}</p>
      </footer>
    </div>
  );
}
