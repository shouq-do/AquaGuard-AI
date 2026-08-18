export enum DataClassification {
  MEASURED = 'MEASURED',
  ESTIMATED = 'ESTIMATED',
  AI_INFERRED = 'AI_INFERRED'
}

export enum ActivityCategory {
  SHOWER = 'SHOWER',
  SINK = 'SINK',
  TOILET = 'TOILET',
  WASHING_MACHINE = 'WASHING_MACHINE',
  DISHWASHER = 'DISHWASHER',
  CLEANING = 'CLEANING',
  IRRIGATION = 'IRRIGATION',
  OTHER = 'OTHER'
}

export enum Severity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL'
}

export interface MeterReadingRecord {
  id: string;
  meterId: string;
  householdId?: string;
  confirmedValue: number; // in m³
  readAt: string | Date;
  aiDetectedValue?: number | null;
  aiConfidence?: number | null;
  privateImageKey?: string | null;
  notes?: string | null;
  provenance?: DataClassification;
}

export interface ConsumptionIntervalResult {
  previousReading: MeterReadingRecord;
  currentReading: MeterReadingRecord;
  deltaM3: number;              // Measured volume difference in m³
  deltaLiters: number;          // Measured volume difference in Liters (deterministic)
  durationHours: number;        // Time span between readings in hours
  averageFlowRateLph: number;   // Average flow rate in Liters/Hour
  classification: DataClassification.MEASURED;
}

// ==========================================
// PHASE 3 ENGINE TYPES
// ==========================================

export type FingerprintStatus = 'LEARNING' | 'ESTABLISHED';
export type LeakStatus = 'NORMAL' | 'WATCH' | 'POSSIBLE_LEAK';
export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH';
export type AnomalyType = 
  | 'HOURLY_SPIKE'
  | 'DAILY_SPIKE'
  | 'ELEVATED_NIGHT_BASELINE'
  | 'UNEXPLAINED_CONTINUOUS_FLOW'
  | 'RECONCILIATION_DISCREPANCY';

export interface WaterFingerprint {
  status: FingerprintStatus;
  dataConfidenceScore: number; // 0 to 100
  daysAnalyzed: number;
  readingCount: number;
  typicalDailyLiters: number;
  medianDailyLiters: number;
  normalRangeMin: number;
  normalRangeMax: number;
  hourlyProfile: number[]; // 24 hourly average flow volumes in Liters
  timePeriodBreakdown: {
    night: { liters: number; percentage: number };      // 00:00 - 06:00
    morning: { liters: number; percentage: number };    // 06:00 - 12:00
    afternoon: { liters: number; percentage: number };  // 12:00 - 18:00
    evening: { liters: number; percentage: number };    // 18:00 - 24:00
  };
  categoryBreakdown: Array<{
    category: ActivityCategory;
    estimatedLiters: number;
    percentage: number;
  }>;
  recentTrendPercent: number;
  baselineNightFlowRateLph: number;
}

export interface LeakAnalysisResult {
  status: LeakStatus;
  reasons: string[];
  reasonDetails?: Array<{ code: string; params: Record<string, number | string> }>;
  supportingMeasurement: string;
  timestamp: string;
  recommendedNextStep: string;
  recommendationCode?: string;
  baselineNightFlowLph: number;
  currentNightFlowLph: number;
  unaccountedContinuousLiters: number;
}

export interface AnomalyRecord {
  id: string;
  timestamp: string;
  type: AnomalyType;
  severity: AnomalySeverity;
  observedValue: number;
  expectedMin: number;
  expectedMax: number;
  deviationLiters: number;
  deviationPercent: number;
  explanation: string;
  code?: string;
  params?: Record<string, number | string>;
  provenance: DataClassification;
}

export interface ReconciliationAnalysisResult {
  measuredTotalLiters: number;
  estimatedActivityLiters: number;
  unaccountedLiters: number;
  unaccountedPercentage: number;
  insight: string;
  insightCode?: string;
  insightParams?: Record<string, number | string>;
  classification: DataClassification;
}

// ==========================================
// PHASE 4 TYPES (Tariff, Benchmark, Advisor, Forecast, Savings)
// ==========================================

export interface TariffTier {
  upToM3: number | null; // null means uncapped (infinity)
  ratePerM3: number;
}

export interface TariffConfig {
  id: string;
  name: string;
  currency: string;
  effectiveDate: string;
  sourceMetadata?: {
    title: string;
    url?: string;
  };
  isDemo: boolean;
  fixedServiceFee?: number;
  tiers: TariffTier[];
}

export interface TariffCalculationResult {
  configAvailable: boolean;
  config?: TariffConfig;
  totalVolumeM3: number;
  tierBreakdown: Array<{
    tierIndex: number;
    volumeM3: number;
    ratePerM3: number;
    cost: number;
  }>;
  fixedServiceFee: number;
  totalCost: number;
  currency: string;
  classification: DataClassification.ESTIMATED;
}

export interface BenchmarkConfig {
  id: string;
  geographicScope: string;
  occupantScope: string;
  targetLitersPerPersonDay: number;
  effectiveYear: number;
  sourceMetadata?: {
    title: string;
    url?: string;
  };
  isDemo: boolean;
}

export interface PerCapitaAnalysisResult {
  actualLitersPerPersonDay: number;
  occupantsCount: number;
  typicalDailyLiters: number;
  benchmarkAvailable: boolean;
  benchmarkConfig?: BenchmarkConfig;
  deltaVersusTarget?: number;
  classification: DataClassification;
}

export interface ForecastResult {
  currentMonthProgressDays: number;
  daysInMonth: number;
  projectedVolumeM3: number;
  projectedVolumeLiters: number;
  projectedCost?: number;
  currency: string;
  explanation: string;
  classification: DataClassification.ESTIMATED;
}

export interface SavingsScenarioResult {
  id: string;
  title: string;
  category: ActivityCategory;
  behavioralChangeDescription: string;
  estimatedMonthlySavingsLiters: number;
  estimatedMonthlySavingsCost: number;
  currency: string;
  classification: DataClassification.ESTIMATED;
}

export interface AdvisorInsightItem {
  id: string;
  title: string;
  text: string;
  category: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  actionableStep: string;
  code?: string;
  params?: Record<string, any>;
}

export interface AdvisorResponse {
  insights: AdvisorInsightItem[];
  classification: DataClassification.AI_INFERRED;
}


