import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { MeterReadingRecord, DataClassification, ActivityCategory, TariffConfig, BenchmarkConfig } from '@/types';

export interface ActivitySessionRecord {
  id: string;
  householdId: string;
  category: ActivityCategory;
  durationSeconds?: number | null;
  flowRateLpm?: number | null;
  eventCount?: number | null;
  volumePerEventLiters?: number | null;
  calculatedLiters: number;
  details: string;
  privateImageKey?: string | null;
  startedAt: string;
  classification: DataClassification.ESTIMATED;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  householdId: string;
  createdAt: string;
}

export interface HouseholdRecord {
  id: string;
  name: string;
  occupantsCount: number;
  currency: string;
  createdAt: string;
}

export interface WaterMeterRecord {
  id: string;
  householdId: string;
  serialNumber: string;
  unit: string;
  createdAt: string;
}

export interface AlertNotificationRecord {
  id: string;
  householdId: string;
  type: 'LEAK' | 'ANOMALY' | 'SYSTEM';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

// Configurable Tariff Schedule (Marked DEMO / MOCK TARIFF)
export const demoTariffConfig: TariffConfig = {
  id: 'tariff-demo-sa-2026',
  name: 'Residential Municipal Water Schedule',
  currency: 'SAR',
  effectiveDate: '2026-01-01',
  sourceMetadata: {
    title: 'Demo Municipal Water Rates (Testing & Simulation Only)',
    url: 'https://example.com/demo-tariff-schedule'
  },
  isDemo: true,
  fixedServiceFee: 5.0,
  tiers: [
    { upToM3: 15, ratePerM3: 0.15 },
    { upToM3: 30, ratePerM3: 1.00 },
    { upToM3: 45, ratePerM3: 3.00 },
    { upToM3: 60, ratePerM3: 4.00 },
    { upToM3: null, ratePerM3: 6.00 }
  ]
};

// Configurable Benchmark Target (Marked DEMO BENCHMARK)
export const demoBenchmarkConfig: BenchmarkConfig = {
  id: 'bench-demo-sa-2026',
  geographicScope: 'Regional Household Efficiency Baseline',
  occupantScope: 'Standard Villa (4 Occupants)',
  targetLitersPerPersonDay: 180,
  effectiveYear: 2026,
  sourceMetadata: {
    title: 'Demo Household Per-Capita Target (Testing & Simulation Only)',
    url: 'https://example.com/demo-water-benchmark'
  },
  isDemo: true
};

const DEV_DB_FILE = path.join(process.cwd(), '.saon_dev_db.json');

export interface DevDbState {
  households: HouseholdRecord[];
  users: UserRecord[];
  meters: WaterMeterRecord[];
  readings: MeterReadingRecord[];
  sessions: ActivitySessionRecord[];
  notifications: AlertNotificationRecord[];
  tariffConfig: TariffConfig | null;
  benchmarkConfig: BenchmarkConfig | null;
}

// Process-wide singleton using globalThis to survive Next.js route bundle reloads
const globalForSaon = globalThis as unknown as {
  __saon_dev_db_state?: DevDbState;
};

export function getInitialDbState(): DevDbState {
  const demoPasswordHash = bcrypt.hashSync('SaonSecure2026!', 12);

  const defaultHouseholds: HouseholdRecord[] = [
    {
      id: 'household-riyadh-01',
      name: 'Riyadh Villa',
      occupantsCount: 4,
      currency: 'SAR',
      createdAt: new Date().toISOString(),
    },
  ];

  const defaultUsers: UserRecord[] = [
    {
      id: 'usr-demo-01',
      email: 'admin@saon.app',
      passwordHash: demoPasswordHash,
      name: 'Saon Admin',
      householdId: 'household-riyadh-01',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr-demo-02',
      email: 'user@saon.app',
      passwordHash: demoPasswordHash,
      name: 'Saon Resident',
      householdId: 'household-riyadh-01',
      createdAt: new Date().toISOString(),
    },
  ];

  const defaultMeters: WaterMeterRecord[] = [
    {
      id: 'meter-main-01',
      householdId: 'household-riyadh-01',
      serialNumber: 'SAON-METER-01',
      unit: 'CUBIC_METERS',
      createdAt: new Date().toISOString(),
    },
  ];

  const defaultReadings: MeterReadingRecord[] = [
    {
      id: 'rdg-seed-1',
      meterId: 'meter-main-01',
      householdId: 'household-riyadh-01',
      confirmedValue: 438.10,
      readAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      notes: 'Initial confirmed baseline reading',
      aiDetectedValue: 438.10,
      aiConfidence: 0.96,
      provenance: DataClassification.MEASURED,
    },
    {
      id: 'rdg-seed-2',
      meterId: 'meter-main-01',
      householdId: 'household-riyadh-01',
      confirmedValue: 438.35,
      readAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      notes: 'Confirmed reading',
      aiDetectedValue: 438.35,
      aiConfidence: 0.98,
      provenance: DataClassification.MEASURED,
    },
  ];

  const defaultSessions: ActivitySessionRecord[] = [
    {
      id: 'act-seed-1',
      householdId: 'household-riyadh-01',
      category: ActivityCategory.SHOWER,
      durationSeconds: 600,
      flowRateLpm: 9.0,
      calculatedLiters: 90.0,
      details: '10.0 mins × 9 L/min',
      startedAt: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
      classification: DataClassification.ESTIMATED,
    },
    {
      id: 'act-seed-2',
      householdId: 'household-riyadh-01',
      category: ActivityCategory.TOILET,
      eventCount: 3,
      volumePerEventLiters: 6.0,
      calculatedLiters: 18.0,
      details: '3 event(s) × 6 L/event',
      startedAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
      classification: DataClassification.ESTIMATED,
    },
    {
      id: 'act-seed-3',
      householdId: 'household-riyadh-01',
      category: ActivityCategory.WASHING_MACHINE,
      eventCount: 1,
      volumePerEventLiters: 45.0,
      calculatedLiters: 45.0,
      details: '1 cycle × 45 L/cycle',
      startedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
      classification: DataClassification.ESTIMATED,
    },
  ];

  const defaultNotifications: AlertNotificationRecord[] = [];

  // Try reading from disk file first
  try {
    if (fs.existsSync(DEV_DB_FILE)) {
      const fileData = fs.readFileSync(DEV_DB_FILE, 'utf-8');
      const parsed = JSON.parse(fileData);
      return {
        households: Array.isArray(parsed.households) ? parsed.households : defaultHouseholds,
        users: Array.isArray(parsed.users) ? parsed.users : defaultUsers,
        meters: Array.isArray(parsed.meters) ? parsed.meters : defaultMeters,
        readings: Array.isArray(parsed.readings) ? parsed.readings : defaultReadings,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : defaultSessions,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : defaultNotifications,
        tariffConfig: parsed.tariffConfig !== undefined ? parsed.tariffConfig : demoTariffConfig,
        benchmarkConfig: parsed.benchmarkConfig !== undefined ? parsed.benchmarkConfig : demoBenchmarkConfig,
      };
    }
  } catch (err) {
    console.warn('Failed to load .saon_dev_db.json file, using initial memory defaults:', err);
  }

  return {
    households: defaultHouseholds,
    users: defaultUsers,
    meters: defaultMeters,
    readings: defaultReadings,
    sessions: defaultSessions,
    notifications: defaultNotifications,
    tariffConfig: demoTariffConfig,
    benchmarkConfig: demoBenchmarkConfig,
  };
}

export function getDevDbState(): DevDbState {
  if (!globalForSaon.__saon_dev_db_state) {
    globalForSaon.__saon_dev_db_state = getInitialDbState();
  }
  return globalForSaon.__saon_dev_db_state;
}

export function persistDevDbState(): void {
  try {
    const state = getDevDbState();
    fs.writeFileSync(DEV_DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Failed to persist state to .saon_dev_db.json file:', err);
  }
}

// User accessors
export function getMemoryUsersStore(): UserRecord[] {
  return getDevDbState().users;
}

export function addUserToMemoryStore(user: UserRecord): void {
  const state = getDevDbState();
  const existingIdx = state.users.findIndex((u) => u.email.toLowerCase() === user.email.toLowerCase());
  if (existingIdx >= 0) {
    state.users[existingIdx] = user;
  } else {
    state.users.push(user);
  }
  persistDevDbState();
}

// Household accessors
export function getMemoryHouseholdsStore(): HouseholdRecord[] {
  return getDevDbState().households;
}

export function addHouseholdToMemoryStore(household: HouseholdRecord): void {
  const state = getDevDbState();
  state.households.push(household);
  persistDevDbState();
}

// Water Meter accessors
export function getMemoryMetersStore(householdId?: string): WaterMeterRecord[] {
  const list = getDevDbState().meters;
  if (householdId) {
    return list.filter((m) => m.householdId === householdId);
  }
  return list;
}

export function addMeterToMemoryStore(meter: WaterMeterRecord): void {
  const state = getDevDbState();
  state.meters.push(meter);
  persistDevDbState();
}

// Meter Readings accessors with strict household scoping
export function getMemoryReadingsStore(householdId?: string): MeterReadingRecord[] {
  const list = getDevDbState().readings;
  if (householdId) {
    return list.filter((r) => r.householdId === householdId || (!r.householdId && householdId === 'household-riyadh-01'));
  }
  return list;
}

export function addReadingToMemoryStore(reading: MeterReadingRecord): void {
  const state = getDevDbState();
  state.readings.push(reading);
  persistDevDbState();
}

// Activity Sessions accessors with strict household scoping
export function getMemoryActivitySessionsStore(householdId?: string): ActivitySessionRecord[] {
  const list = getDevDbState().sessions;
  if (householdId) {
    return list.filter((s) => s.householdId === householdId);
  }
  return list;
}

export function addSessionToMemoryStore(session: ActivitySessionRecord): void {
  const state = getDevDbState();
  state.sessions.unshift(session);
  persistDevDbState();
}

// Notifications accessors with strict household scoping
export function getMemoryNotificationsStore(householdId?: string): AlertNotificationRecord[] {
  const list = getDevDbState().notifications;
  if (householdId) {
    return list.filter((n) => n.householdId === householdId);
  }
  return list;
}

export function addNotificationToMemoryStore(notif: AlertNotificationRecord): void {
  const state = getDevDbState();
  state.notifications.unshift(notif);
  persistDevDbState();
}

// Tariff Config accessors
export function getMemoryTariffConfig(): TariffConfig | null {
  return getDevDbState().tariffConfig;
}

export function setMemoryTariffConfig(config: TariffConfig | null): void {
  const state = getDevDbState();
  state.tariffConfig = config;
  persistDevDbState();
}

// Benchmark Config accessors
export function getMemoryBenchmarkConfig(): BenchmarkConfig | null {
  return getDevDbState().benchmarkConfig;
}

export function setMemoryBenchmarkConfig(config: BenchmarkConfig | null): void {
  const state = getDevDbState();
  state.benchmarkConfig = config;
  persistDevDbState();
}

// Backward compatibility helper
export function resetDevMemoryStoreForTesting(): void {
  globalForSaon.__saon_dev_db_state = undefined;
  if (fs.existsSync(DEV_DB_FILE)) {
    try {
      fs.unlinkSync(DEV_DB_FILE);
    } catch {}
  }
}
