'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Square, 
  Clock, 
  Plus, 
  CheckCircle2, 
  Sparkles, 
  Camera, 
  Info, 
  PieChart, 
  Waves,
  Upload,
  RefreshCw,
  Sliders
} from 'lucide-react';
import { ActivityCategory, DataClassification } from '@/types';

interface ActivitySession {
  id: string;
  category: ActivityCategory;
  calculatedLiters: number;
  details: string;
  startedAt: string;
  classification: DataClassification.ESTIMATED;
}

interface ActivityLoggerProps {
  isRtl?: boolean;
  totalMeasuredLiters?: number;
}

const CATEGORY_ICONS: Record<ActivityCategory, { emoji: string; arName: string; enName: string; defaultLpm: number; isEvent?: boolean }> = {
  [ActivityCategory.SHOWER]: { emoji: '🚿', arName: 'الاستحمام', enName: 'Shower', defaultLpm: 9.0 },
  [ActivityCategory.SINK]: { emoji: '🚰', arName: 'المغسلة / الحنفية', enName: 'Sink', defaultLpm: 6.0 },
  [ActivityCategory.TOILET]: { emoji: '🚽', arName: 'دورة المياه (سيفون)', enName: 'Toilet Flush', defaultLpm: 6.0, isEvent: true },
  [ActivityCategory.WASHING_MACHINE]: { emoji: '🧺', arName: 'غسالة الملابس', enName: 'Washing Machine', defaultLpm: 45.0, isEvent: true },
  [ActivityCategory.DISHWASHER]: { emoji: '🍽️', arName: 'غسالة الصحون', enName: 'Dishwasher', defaultLpm: 12.0, isEvent: true },
  [ActivityCategory.CLEANING]: { emoji: '🧹', arName: 'التنظيف والغسيل', enName: 'Cleaning', defaultLpm: 8.0 },
  [ActivityCategory.IRRIGATION]: { emoji: '🪴', arName: 'ريّ الحديقة', enName: 'Irrigation', defaultLpm: 12.0 },
  [ActivityCategory.OTHER]: { emoji: '❓', arName: 'نشاط آخر', enName: 'Other', defaultLpm: 5.0 },
};

export function ActivityLogger({ isRtl = true, totalMeasuredLiters = 140 }: ActivityLoggerProps) {
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory>(ActivityCategory.SHOWER);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [calibratedFlowRate, setCalibratedFlowRate] = useState<number>(9.0);
  const [manualDurationMins, setManualDurationMins] = useState<string>('8');
  const [eventCountInput, setEventCountInput] = useState<string>('1');
  const [volumePerEventInput, setVolumePerEventInput] = useState<string>('6.0');

  // Photo fixture analysis state
  const [isAnalyzingFixture, setIsAnalyzingFixture] = useState<boolean>(false);
  const [aiFixtureResult, setAiFixtureResult] = useState<any>(null);

  // Activity session state
  const [sessions, setSessions] = useState<ActivitySession[]>([]);
  const [totalEstimatedLiters, setTotalEstimatedLiters] = useState<number>(108.0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  // Update default flow rate when category changes
  useEffect(() => {
    const meta = CATEGORY_ICONS[selectedCategory];
    if (meta.isEvent) {
      setVolumePerEventInput(meta.defaultLpm.toString());
    } else {
      setCalibratedFlowRate(meta.defaultLpm);
    }
  }, [selectedCategory]);

  // Live Timer Count-Up
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  const fetchSessions = async () => {
    try {
      const res = await fetch('/api/activities/sessions');
      const data = await res.json();
      if (data.success && data.sessions) {
        setSessions(data.sessions);
        setTotalEstimatedLiters(data.totalEstimatedLiters);
      }
    } catch (err) {
      console.error('Failed to fetch activity sessions:', err);
    }
  };

  // Toggle Live Timer Start / Stop
  const handleToggleTimer = () => {
    if (isTimerRunning) {
      // Stopping timer -> auto log session
      setIsTimerRunning(false);
      if (timerSeconds > 0) {
        logActivitySession({
          category: selectedCategory,
          durationSeconds: timerSeconds,
          flowRateLpm: calibratedFlowRate
        });
        setTimerSeconds(0);
      }
    } else {
      // Start timer
      setTimerSeconds(0);
      setIsTimerRunning(true);
    }
  };

  // Submit manual activity session log
  const handleLogManualSession = () => {
    const meta = CATEGORY_ICONS[selectedCategory];
    if (meta.isEvent) {
      const count = parseInt(eventCountInput);
      const vol = parseFloat(volumePerEventInput);
      if (isNaN(count) || count <= 0 || isNaN(vol) || vol <= 0) {
        alert(isRtl ? 'الرجاء إدخال عدد مرّات أو حجم دورة صحيح' : 'Please enter valid event counts or cycle volume');
        return;
      }
      logActivitySession({
        category: selectedCategory,
        eventCount: count,
        volumePerEventLiters: vol
      });
    } else {
      const mins = parseFloat(manualDurationMins);
      if (isNaN(mins) || mins <= 0) {
        alert(isRtl ? 'الرجاء إدخال مدة زمنية بالدقائق صالحة' : 'Please enter a valid duration in minutes');
        return;
      }
      logActivitySession({
        category: selectedCategory,
        durationSeconds: Math.round(mins * 60),
        flowRateLpm: calibratedFlowRate
      });
    }
  };

  // Post session payload to API handler
  const logActivitySession = async (payload: any) => {
    try {
      const res = await fetch('/api/activities/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          householdId: 'household-riyadh-01'
        })
      });

      const data = await res.json();
      if (data.success && data.session) {
        await fetchSessions();
        setStatusMessage(
          isRtl 
            ? `تم تسجيل نشاط ${CATEGORY_ICONS[data.session.category as ActivityCategory].arName} بنجاح (+${data.session.calculatedLiters} لتر تقديري)` 
            : `Logged ${CATEGORY_ICONS[data.session.category as ActivityCategory].enName} session (+${data.session.calculatedLiters} Liters estimated)`
        );
      }
    } catch (err) {
      console.error('Failed to log activity session:', err);
    }
  };

  // Handle Fixture Photo Analysis
  const handleFixturePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target?.result as string;
      if (!base64Data) return;

      setIsAnalyzingFixture(true);
      setAiFixtureResult(null);

      try {
        const res = await fetch('/api/activities/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64Data })
        });
        const data = await res.json();
        if (data.success && data.analysis) {
          setAiFixtureResult(data.analysis);
          if (data.analysis.detectedCategory && CATEGORY_ICONS[data.analysis.detectedCategory as ActivityCategory]) {
            setSelectedCategory(data.analysis.detectedCategory as ActivityCategory);
          }
          if (data.analysis.suggestedFlowRateLpm) {
            setCalibratedFlowRate(data.analysis.suggestedFlowRateLpm);
          }
        }
      } catch (err) {
        console.error('Fixture AI analysis failed:', err);
      } finally {
        setIsAnalyzingFixture(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Reconciliation Math
  const unaccountedLiters = Math.max(0, totalMeasuredLiters - totalEstimatedLiters);
  const unaccountedPercentage = totalMeasuredLiters > 0 ? Math.round((unaccountedLiters / totalMeasuredLiters) * 100) : 0;
  const currentMeta = CATEGORY_ICONS[selectedCategory];

  // Calculate live count-up Liters during active timer
  const liveTimerLiters = Math.round(((timerSeconds / 60) * calibratedFlowRate) * 10) / 10;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6">

      {/* System Toast Alert */}
      {statusMessage && (
        <div className="bg-amber-950/60 border border-amber-500/30 text-amber-300 px-4 py-3 rounded-xl flex items-center justify-between text-xs animate-fade-in">
          <div className="flex items-center space-x-2 space-x-reverse">
            <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-amber-400 hover:underline">
            {isRtl ? 'إغلاق' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Primary Hybrid Reconciliation Dashboard (Measured vs Logged Estimated) */}
      <div className="glass-card rounded-2xl p-6 border border-sky-500/20 bg-gradient-to-br from-slate-900/90 to-slate-950/80">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <PieChart className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white">
              {isRtl ? 'المطابقة بين العداد والأنشطة المسجلة (Hybrid Reconciliation)' : 'Hybrid Consumption Reconciliation'}
            </h3>
          </div>

          <span className="badge-estimated text-xs px-2.5 py-0.5 rounded-full font-medium">
            ESTIMATED LOGS
          </span>
        </div>

        {/* Visual Progress Bar Breakdown */}
        <div className="space-y-3">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-emerald-400">
              🟢 {isRtl ? 'إجمالي العداد المؤكد:' : 'Total Measured (Meter):'} {totalMeasuredLiters} L
            </span>
            <span className="text-amber-400">
              🟡 {isRtl ? 'الأنشطة المسجلة:' : 'Logged Activities:'} {totalEstimatedLiters} L
            </span>
            <span className="text-slate-400">
              ❓ {isRtl ? 'غير محدد:' : 'Unaccounted:'} {unaccountedLiters} L ({unaccountedPercentage}%)
            </span>
          </div>

          <div className="w-full bg-slate-950 h-3.5 rounded-full p-0.5 border border-slate-800 flex overflow-hidden">
            <div 
              className="bg-amber-500 h-full rounded-l transition-all duration-500" 
              style={{ width: `${Math.min(100, (totalEstimatedLiters / Math.max(1, totalMeasuredLiters)) * 100)}%` }} 
            />
            <div 
              className="bg-slate-700 h-full rounded-r transition-all duration-500" 
              style={{ width: `${Math.min(100, (unaccountedLiters / Math.max(1, totalMeasuredLiters)) * 100)}%` }} 
            />
          </div>

          <p className="text-[11px] text-slate-400 italic">
            {isRtl 
              ? 'تساعد مطابقة القراءات المعتمدة (MEASURED) مع الأنشطة (ESTIMATED) على تحديد تسريبات المياه والاستهلاك غير المفسر.' 
              : 'Reconciling ground-truth measured meter volumes with logged activities isolates unclassified consumption & leaks.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left 2 Columns: Category Picker & Active Logger Controls */}
        <div className="lg:col-span-2 space-y-6">

          {/* Icon Category Grid */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {isRtl ? 'اختر فئة النشاط المائي' : 'Select Water Activity Category'}
              </h4>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1.5 bg-purple-950/40 border border-purple-500/30 px-3 py-1 rounded-lg transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تعرّف تلقائي بالذكاء الاصطناعي' : 'AI Fixture Scan'}</span>
              </button>

              <input 
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFixturePhotoUpload}
                className="hidden"
              />
            </div>

            {/* AI Fixture Recognition Feedback */}
            {isAnalyzingFixture && (
              <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-center space-x-2 space-x-reverse text-xs text-purple-300">
                <RefreshCw className="w-4 h-4 animate-spin text-purple-400" />
                <span>{isRtl ? 'جاري تحليل صورة الصنبور/الأداة بالذكاء الاصطناعي...' : 'Analyzing fixture photo with Gemini Vision AI...'}</span>
              </div>
            )}

            {aiFixtureResult && (
              <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 text-xs text-purple-200 space-y-1">
                <span className="badge-ai px-2 py-0.5 rounded text-[10px] font-mono">AI_INFERRED</span>
                <p>
                  {isRtl ? 'النتيجة المقترحة:' : 'AI Suggestion:'} <strong>{CATEGORY_ICONS[aiFixtureResult.detectedCategory as ActivityCategory]?.arName}</strong> ({aiFixtureResult.suggestedFlowRateLpm} L/min)
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(Object.keys(CATEGORY_ICONS) as ActivityCategory[]).map((cat) => {
                const meta = CATEGORY_ICONS[cat];
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`p-3.5 rounded-xl border text-right transition flex flex-col justify-between space-y-2 ${
                      isSelected
                        ? 'bg-sky-950/60 border-sky-500 text-sky-300 shadow-md shadow-sky-500/10'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-2xl">{meta.emoji}</span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-sky-400" />}
                    </div>
                    <div>
                      <span className="text-xs font-bold block">{isRtl ? meta.arName : meta.enName}</span>
                      <span className="text-[10px] text-slate-400 block font-mono">
                        {meta.isEvent ? `${meta.defaultLpm} L/cycle` : `${meta.defaultLpm} L/min`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Session Logger Control Box */}
          <div className="glass-card rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2 space-x-reverse">
                <span className="text-2xl">{currentMeta.emoji}</span>
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {isRtl ? `تسجيل ${currentMeta.arName}` : `Log ${currentMeta.enName}`}
                  </h4>
                  <span className="text-xs text-slate-400">
                    {currentMeta.isEvent ? (isRtl ? 'حساب بالدورات/المرّات' : 'Event-based calculation') : (isRtl ? 'حساب بالزمن ومعدل التدفق' : 'Duration & flow rate calculation')}
                  </span>
                </div>
              </div>

              <span className="badge-estimated text-xs px-2.5 py-0.5 rounded-full font-medium">
                ESTIMATED
              </span>
            </div>

            {/* Continuous Flow Live Timer Mode */}
            {!currentMeta.isEvent ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Live Timer Box */}
                <div className="bg-slate-950/80 rounded-xl p-5 border border-slate-800 flex flex-col items-center justify-center text-center space-y-3">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    {isRtl ? 'عداد الوقت المباشر (Live Shower Timer)' : 'Live Water Timer'}
                  </span>

                  <div className="text-3xl font-extrabold font-mono text-sky-400 tracking-wider">
                    {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:{String(timerSeconds % 60).padStart(2, '0')}
                  </div>

                  <div className="text-xs text-emerald-400 font-mono">
                    +{liveTimerLiters} Liters {isRtl ? 'تقديري مجهّز' : 'estimated'}
                  </div>

                  <button
                    onClick={handleToggleTimer}
                    className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 space-x-reverse transition ${
                      isTimerRunning
                        ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30'
                    }`}
                  >
                    {isTimerRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{isTimerRunning ? (isRtl ? 'إيقاف وحفظ النشاط' : 'Stop & Save Session') : (isRtl ? 'بدء العداد المباشر' : 'Start Live Timer')}</span>
                  </button>
                </div>

                {/* Manual Slider Entry Box */}
                <div className="space-y-4 text-xs">
                  <div>
                    <div className="flex justify-between mb-1 text-slate-300">
                      <span>{isRtl ? 'أو أدخل المدة بالدقائق:' : 'Or Manual Duration (mins):'}</span>
                      <strong className="font-mono text-sky-400">{manualDurationMins} دقيقة</strong>
                    </div>
                    <input 
                      type="number"
                      step="0.5"
                      value={manualDurationMins}
                      onChange={(e) => setManualDurationMins(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-slate-300">
                      <span>{isRtl ? 'معدل التدفق (لتر/دقيقة):' : 'Calibrated Flow Rate (L/min):'}</span>
                      <strong className="font-mono text-teal-400">{calibratedFlowRate} L/min</strong>
                    </div>
                    <input 
                      type="number"
                      step="0.5"
                      value={calibratedFlowRate}
                      onChange={(e) => setCalibratedFlowRate(parseFloat(e.target.value) || 1.0)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <button
                    onClick={handleLogManualSession}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl transition flex items-center justify-center space-x-1.5 space-x-reverse"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isRtl ? 'حفظ النشاط التقديري' : 'Log Estimated Session'}</span>
                  </button>
                </div>

              </div>
            ) : (
              /* Event-based Entry Mode (Toilet Flush, Washing Machine) */
              <div className="space-y-4 text-xs max-w-md">
                <div>
                  <label className="block text-slate-300 mb-1">{isRtl ? 'عدد المرّات / الدورات:' : 'Event / Cycle Count:'}</label>
                  <input 
                    type="number"
                    value={eventCountInput}
                    onChange={(e) => setEventCountInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">{isRtl ? 'حجم المياة لكل دورة (لتر):' : 'Volume per Event (Liters):'}</label>
                  <input 
                    type="number"
                    step="0.5"
                    value={volumePerEventInput}
                    onChange={(e) => setVolumePerEventInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>

                <button
                  onClick={handleLogManualSession}
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl transition flex items-center justify-center space-x-1.5 space-x-reverse"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isRtl ? 'حفظ الدورة التقديرية' : 'Log Estimated Event'}</span>
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Logged Sessions History List */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>{isRtl ? 'سجل الأنشطة التقديرية' : 'Activity Session History'}</span>
              </h4>

              <span className="badge-estimated px-2 py-0.5 rounded text-[10px] font-mono">
                ESTIMATED
              </span>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {sessions.map((s) => {
                const meta = CATEGORY_ICONS[s.category] || CATEGORY_ICONS[ActivityCategory.OTHER];
                return (
                  <div key={s.id} className="bg-slate-900/60 rounded-xl p-3.5 border border-slate-800 flex items-center justify-between text-xs hover:border-slate-700 transition">
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <span className="text-xl">{meta.emoji}</span>
                      <div>
                        <span className="font-bold text-slate-200 block">{isRtl ? meta.arName : meta.enName}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{s.details}</span>
                      </div>
                    </div>

                    <div className="text-left font-mono">
                      <div className="text-sm font-bold text-amber-400">+{s.calculatedLiters} L</div>
                      <span className="text-[10px] text-slate-500">
                        {new Date(s.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
