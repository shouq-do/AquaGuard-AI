import { 
  LeakAnalysisResult, 
  AnomalyRecord, 
  ReconciliationAnalysisResult 
} from '@/types';

/**
 * Formats a leak detection reason in Arabic or English.
 */
export function formatLeakReason(
  detail: { code: string; params: Record<string, any> } | string,
  isRtl: boolean
): string {
  if (typeof detail === 'string') {
    // String fallback parsing for legacy/direct strings
    if (detail.includes('nighttime usage')) {
      const matchCurr = detail.match(/remained at ([\d.]+) L\/h/);
      const matchBase = detail.match(/normal range \(([\d.]+) L\/h\)/);
      const curr = matchCurr ? matchCurr[1] : '3.0';
      const base = matchBase ? matchBase[1] : '0';
      return isRtl 
        ? `استهلاك ليلي مستمر محتمل: استقر خط الأساس عند ${curr} لتر/ساعة بين 00:00–06:00، أعلى من المعدل الطبيعي (${base} لتر/ساعة).`
        : detail;
    }
    if (detail.includes('unaccounted water')) {
      const matchLit = detail.match(/water: ([\d.]+) Liters/);
      const matchPct = detail.match(/\(([\d.]+)%\)/);
      const lit = matchLit ? matchLit[1] : '0';
      const pct = matchPct ? matchPct[1] : '0';
      return isRtl 
        ? `استهلاك غير مفسر مستمر: ${lit} لتر (${pct}%) مسجلة على العداد بدون نشاط مسجل يقابلها.`
        : detail;
    }
    if (detail.includes('continuous flow pattern')) {
      const matchFlow = detail.match(/sustained average flow of ([\d.]+) L\/h/);
      const matchDur = detail.match(/over ([\d.]+) consecutive hours/);
      const flow = matchFlow ? matchFlow[1] : '0';
      const dur = matchDur ? matchDur[1] : '0';
      return isRtl 
        ? `نمط تدفق مستمر غير عادي: تدفق متوسط قدره ${flow} لتر/ساعة تم تسجيله لمدة ${dur} ساعات متواصلة.`
        : detail;
    }
    return detail;
  }

  const { code, params } = detail;
  if (code === 'ELEVATED_NIGHT_BASELINE') {
    return isRtl 
      ? `استهلاك ليلي مستمر محتمل: استقر خط الأساس عند ${params.currentNightFlowLph} لتر/ساعة بين 00:00–06:00، أعلى من المعدل الطبيعي (${params.baselineNightFlowLph} لتر/ساعة).`
      : `Possible continuous nighttime usage: baseline consumption remained at ${params.currentNightFlowLph} L/h during 00:00–06:00, above the normal range (${params.baselineNightFlowLph} L/h).`;
  }
  if (code === 'PERSISTENT_UNACCOUNTED_WATER') {
    return isRtl 
      ? `استهلاك غير مفسر مستمر: ${params.unaccountedContinuousLiters} لتر (${params.percentage}%) مسجلة على العداد بدون نشاط مسجل يقابلها.`
      : `Persistent unaccounted water: ${params.unaccountedContinuousLiters} Liters (${params.percentage}%) measured on meter without corresponding logged activity.`;
  }
  if (code === 'EXTENDED_CONTINUOUS_FLOW') {
    return isRtl 
      ? `نمط تدفق مستمر غير عادي: تدفق متوسط قدره ${params.averageFlowRateLph} لتر/ساعة تم تسجيله لمدة ${params.durationHours} ساعات متواصلة.`
      : `Extended continuous flow pattern: sustained average flow of ${params.averageFlowRateLph} L/h recorded over ${params.durationHours} consecutive hours.`;
  }

  return detail.code;
}

/**
 * Formats a leak recommendation in Arabic or English.
 */
export function formatLeakRecommendation(
  leakAnalysis: LeakAnalysisResult,
  isRtl: boolean
): string {
  const code = leakAnalysis.recommendationCode || 
    (leakAnalysis.status === 'POSSIBLE_LEAK' ? 'INSPECT_FIXTURES' : leakAnalysis.status === 'WATCH' ? 'MONITOR_NIGHT_READINGS' : 'NO_ACTION_REQUIRED');

  if (code === 'INSPECT_FIXTURES' || leakAnalysis.recommendedNextStep.includes('inspection')) {
    return isRtl 
      ? 'يُوصى بإجراء فحص ميداني لصمامات دورات المياه، ومحابس الصناديق الطاردة، وصمامات أمان السخان، ووصلات الري.'
      : 'Perform a physical inspection of toilet flappers, faucet valves, water heater relief valves, and garden irrigation fixtures.';
  }
  if (code === 'MONITOR_NIGHT_READINGS' || leakAnalysis.recommendedNextStep.includes('Monitor')) {
    return isRtl 
      ? 'يُوصى بمراقبة قراءات العداد الليلية خلال الـ 24 ساعة القادمة للتأكد من عودة خط الأساس إلى الصفر.'
      : 'Monitor nighttime meter readings over the next 24 hours to confirm whether baseline usage returns to zero.';
  }

  return isRtl 
    ? 'لا يتطلب أي إجراء حالياً. أنماط استهلاك العداد تتماشى مع السلوك الطبيعي للمنزل.'
    : 'No action required. Meter consumption patterns align with normal household behavior.';
}

/**
 * Formats an anomaly explanation in Arabic or English.
 */
export function formatAnomalyExplanation(
  anomaly: AnomalyRecord,
  isRtl: boolean
): string {
  if (anomaly.code === 'HOURLY_SPIKE' && anomaly.params) {
    const { hour, deltaLiters, expectedMin, expectedMax } = anomaly.params;
    return isRtl 
      ? `ارتفاع مفاجئ غير عادي في الاستهلاك الساعة ${hour}:00: تم قياس ${deltaLiters} لتر (النطاق المتوقع: ${expectedMin}–${expectedMax} لتر).`
      : `Unusual consumption spike detected at ${hour}:00: ${deltaLiters} L measured (expected range: ${expectedMin}–${expectedMax} L).`;
  }
  if (anomaly.code === 'ELEVATED_NIGHT_BASELINE' && anomaly.params) {
    const { averageFlowRateLph, expectedNightRate } = anomaly.params;
    return isRtl 
      ? `ارتفاع استهلاك خط الأساس الليلي (${averageFlowRateLph} لتر/ساعة خلال ساعات الليل، بينما الأساس الطبيعي هو ${expectedNightRate} لتر/ساعة).`
      : `Nighttime baseline usage elevated (${averageFlowRateLph} L/h during night hours, normal baseline is ${expectedNightRate} L/h).`;
  }
  if (anomaly.code === 'DAILY_SPIKE' && anomaly.params) {
    const { observedValue, expectedMin, expectedMax } = anomaly.params;
    return isRtl 
      ? `استهلاك المياه اليومي للمنزل (${observedValue} لتر) تجاوز النطاق الطبيعي المتوقع (${expectedMin}–${expectedMax} لتر).`
      : `Daily household water consumption (${observedValue} L) exceeded normal range (${expectedMin}–${expectedMax} L).`;
  }
  if (anomaly.code === 'RECONCILIATION_DISCREPANCY' && anomaly.params) {
    const { unaccountedLiters, percentage } = anomaly.params;
    return isRtl 
      ? `فارق مطابقة كبير: ${unaccountedLiters} لتر (${percentage}%) من استهلاك العداد غير مفسرة بالأنشطة المسجلة.`
      : `Large reconciliation discrepancy: ${unaccountedLiters} L (${percentage}%) of meter usage is unaccounted for by logged activities.`;
  }

  // Fallback parsing if code/params missing
  const exp = anomaly.explanation;
  if (!isRtl) return exp;

  if (exp.includes('spike detected')) {
    const matchHour = exp.match(/at (\d+):00/);
    const matchVal = exp.match(/(\d+) L measured/);
    const matchRange = exp.match(/\(expected range: (\d+–\d+) L\)/);
    const hour = matchHour ? matchHour[1] : '0';
    const val = matchVal ? matchVal[1] : String(anomaly.observedValue);
    const range = matchRange ? matchRange[1] : `${anomaly.expectedMin}–${anomaly.expectedMax}`;
    return `ارتفاع مفاجئ غير عادي في الاستهلاك الساعة ${hour}:00: تم قياس ${val} لتر (النطاق المتوقع: ${range} لتر).`;
  }

  if (exp.includes('Nighttime baseline usage elevated')) {
    const matchRate = exp.match(/\(([\d.]+) L\/h during night/);
    const matchNorm = exp.match(/normal baseline is ([\d.]+) L\/h\)/);
    const rate = matchRate ? matchRate[1] : '3.0';
    const norm = matchNorm ? matchNorm[1] : '0';
    return `ارتفاع استهلاك خط الأساس الليلي (${rate} لتر/ساعة خلال ساعات الليل، بينما الأساس الطبيعي هو ${norm} لتر/ساعة).`;
  }

  if (exp.includes('exceeded normal range')) {
    const matchVal = exp.match(/\((\d+) L\)/);
    const matchRange = exp.match(/\((\d+–\d+) L\)/);
    const val = matchVal ? matchVal[1] : String(anomaly.observedValue);
    const range = matchRange ? matchRange[1] : `${anomaly.expectedMin}–${anomaly.expectedMax}`;
    return `استهلاك المياه اليومي للمنزل (${val} لتر) تجاوز النطاق الطبيعي المتوقع (${range} لتر).`;
  }

  if (exp.includes('reconciliation discrepancy')) {
    const matchLit = exp.match(/discrepancy: ([\d.]+) L/);
    const matchPct = exp.match(/\(([\d.]+)%\)/);
    const lit = matchLit ? matchLit[1] : String(anomaly.observedValue);
    const pct = matchPct ? matchPct[1] : String(anomaly.deviationPercent);
    return `فارق مطابقة كبير: ${lit} لتر (${pct}%) من استهلاك العداد غير مفسرة بالأنشطة المسجلة.`;
  }

  return exp;
}

/**
 * Formats a reconciliation insight string in Arabic or English.
 */
export function formatReconciliationInsight(
  reconciliation: ReconciliationAnalysisResult,
  isRtl: boolean
): string {
  const code = reconciliation.insightCode;
  const params = reconciliation.insightParams || {};

  if (code === 'AWAITING_SECOND_READING') {
    return isRtl 
      ? 'تم تسجيل الأنشطة، وفي انتظار قراءة العداد المؤكدة الثانية لحساب مطابقة الاستهلاك المباشر.'
      : 'Logged activities recorded, awaiting a 2nd confirmed meter reading to calculate total measured consumption reconciliation.';
  }
  if (code === 'MATCHES_100_PERCENT') {
    return isRtl 
      ? 'تطابق تام: تقديرات الأنشطة المسجلة تتطابق أو تغطي 100% من قراءات العداد المؤكدة.'
      : 'Logged activity estimates closely match or account for 100% of confirmed meter readings.';
  }
  if (code === 'GOOD_ALIGNMENT') {
    const acc = params.accountedPct ?? (100 - reconciliation.unaccountedPercentage);
    const lit = params.unaccountedLiters ?? reconciliation.unaccountedLiters;
    return isRtl 
      ? `توافق ممتاز: ${acc}% من مياه العداد المؤكدة مفسرة بالأنشطة المسجلة. الفارق البسيط (${lit} لتر) يمثل استخدامات روتينية غير مسجلة (غسيل الأيدي، الطبخ).`
      : `Good alignment: ${acc}% of confirmed meter water is accounted for by logged activities. Unaccounted delta (${lit} L) represents unlogged routine uses (handwashing, cooking).`;
  }
  if (code === 'NOTICEABLE_GAP') {
    const lit = params.unaccountedLiters ?? reconciliation.unaccountedLiters;
    const pct = params.unaccountedPct ?? reconciliation.unaccountedPercentage;
    return isRtl 
      ? `فارق مطابقة ملحوظ: ${lit} لتر (${pct}%) من مياه العداد المؤكدة غير مفسرة بالأنشطة المسجلة. يعتبر هذا الفارق مؤشراً رئيسياً على تسريب خفي خلفي أو استخدامات غير مسجلة ذات حجم كبير.`
      : `Noticeable reconciliation gap: ${lit} L (${pct}%) of confirmed meter water is not accounted for by logged activity sessions. This difference serves as a key signal for potential continuous background leakage or unlogged high-volume usage.`;
  }

  // String fallback parsing
  const ins = reconciliation.insight;
  if (!isRtl) return ins;

  if (ins.includes('awaiting a 2nd confirmed meter reading')) {
    return 'تم تسجيل الأنشطة، وفي انتظار قراءة العداد المؤكدة الثانية لحساب مطابقة الاستهلاك المباشر.';
  }
  if (ins.includes('match or account for 100%')) {
    return 'تطابق تام: تقديرات الأنشطة المسجلة تتطابق أو تغطي 100% من قراءات العداد المؤكدة.';
  }
  if (ins.includes('Good alignment')) {
    const matchAcc = ins.match(/Good alignment: (\d+)%/);
    const matchLit = ins.match(/Unaccounted delta \(([\d.]+) L\)/);
    const acc = matchAcc ? matchAcc[1] : String(100 - reconciliation.unaccountedPercentage);
    const lit = matchLit ? matchLit[1] : String(reconciliation.unaccountedLiters);
    return `توافق ممتاز: ${acc}% من مياه العداد المؤكدة مفسرة بالأنشطة المسجلة. الفارق البسيط (${lit} لتر) يمثل استخدامات روتينية غير مسجلة (غسيل الأيدي، الطبخ).`;
  }
  if (ins.includes('Noticeable reconciliation gap')) {
    const matchLit = ins.match(/gap: ([\d.]+) L/);
    const matchPct = ins.match(/\((\d+)%\)/);
    const lit = matchLit ? matchLit[1] : String(reconciliation.unaccountedLiters);
    const pct = matchPct ? matchPct[1] : String(reconciliation.unaccountedPercentage);
    return `فارق مطابقة ملحوظ: ${lit} لتر (${pct}%) من مياه العداد المؤكدة غير مفسرة بالأنشطة المسجلة. يعتبر هذا الفارق مؤشراً رئيسياً على تسريب خفي خلفي أو استخدامات غير مسجلة ذات حجم كبير.`;
  }

  return ins;
}

/**
 * Formats AI Advisor insights in Arabic or English based on structured codes or parameters.
 */
export function formatAdvisorInsight(
  item: { code?: string; params?: Record<string, any>; title: string; text: string; actionableStep: string },
  isRtl: boolean
): { title: string; text: string; actionableStep: string } {
  if (!isRtl) {
    return {
      title: item.title,
      text: item.text,
      actionableStep: item.actionableStep
    };
  }

  const { code, params = {} } = item;

  if (code === 'LEAK_INSPECTION_PRIORITY') {
    return {
      title: 'أولوية فحص التسريبات الليلية',
      text: `تم تسجيل استهلاك مستمر لفي خط الأساس بمعدل ${params.nightFlowLph || 3.0} لتر/ساعة خلال ساعات الليل. يُشير هذا إلى احتمال وجود تسريب خفي.`,
      actionableStep: 'افحص صمامات دورات المياه، وصناديق الطرد، وصمامات أمان السخان، ووصلات الري.'
    };
  }

  if (code === 'OPTIMIZE_DAILY_PROFILE') {
    return {
      title: 'تحسين معدل الاستهلاك اليومي للمنزل',
      text: `معدل استهلاك المنزل الفعلي يبلغ ${params.perCapita || 0} لتر/فرد/يوم لعدد ${params.occupants || 4} أفراد.`,
      actionableStep: 'ركّب مرشدات توفير المياه على مرشات الاستحمام وصنابير المياه لتقليل معدل التدفق.'
    };
  }

  if (code === 'LOG_ROUTINE_ACTIVITIES') {
    return {
      title: 'تسجيل الأنشطة الروتينية غير المؤرخة',
      text: `يوجد فارق قدره ${params.unaccountedLiters || 0} لتر بين قراءات العداد المؤكدة وسجل الأنشطة.`,
      actionableStep: 'سجّل الأنشطة الروتينية مثل ري الحديقة أو غسيل الأطباق اليدوي لرفع دقة المطابقة.'
    };
  }

  return {
    title: item.title,
    text: item.text,
    actionableStep: item.actionableStep
  };
}

