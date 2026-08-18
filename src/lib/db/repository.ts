/**
 * Unified Data Access Repository for Saon AI
 * 
 * Enforces production-safety rules:
 * - In PRODUCTION: Queries PostgreSQL via Prisma Client (db). If DATABASE_URL is missing or connection fails, fails safely with explicit Database Error. DO NOT silently fall back to memory in production.
 * - In DEVELOPMENT / TEST: Uses devFileStore + globalThis if DATABASE_URL is missing for local offline dev.
 */

import { db } from './client';
import { env } from '@/lib/env';
import { 
  getMemoryUsersStore,
  addUserToMemoryStore,
  getMemoryHouseholdsStore,
  addHouseholdToMemoryStore,
  getMemoryReadingsStore,
  addReadingToMemoryStore,
  getMemoryActivitySessionsStore,
  addSessionToMemoryStore,
  getMemoryTariffConfig,
  getMemoryBenchmarkConfig,
  ActivitySessionRecord,
  UserRecord
} from './memoryStore';
import { 
  MeterReadingRecord, 
  DataClassification, 
  TariffConfig, 
  BenchmarkConfig, 
  ActivityCategory 
} from '@/types';

export class Repository {
  /**
   * Fetches a User by email.
   */
  static async getUserByEmail(email: string): Promise<UserRecord | null> {
    const emailClean = email.trim().toLowerCase();

    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: DATABASE_URL is missing in production environment.');
    }

    if (process.env.DATABASE_URL) {
      try {
        const user = await db.user.findUnique({
          where: { email: emailClean },
          include: { households: true },
        });

        if (user) {
          const householdId = user.households?.[0]?.householdId || 'household-riyadh-01';
          return {
            id: user.id,
            email: user.email,
            passwordHash: user.passwordHash || '',
            name: user.name,
            householdId,
            createdAt: user.createdAt.toISOString(),
          };
        }
        return null;
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to fetch user from PostgreSQL.');
        }
        console.warn('Prisma query failed in dev mode when fetching user:', err);
      }
    }

    // In-memory / file-backed dev store lookup
    const store = getMemoryUsersStore();
    const found = store.find((u) => u.email.trim().toLowerCase() === emailClean);
    return found || null;
  }

  /**
   * Creates a new User and Household record.
   */
  static async createUser(data: {
    email: string;
    passwordHash: string;
    name: string;
    householdName?: string;
    occupants?: number;
  }): Promise<UserRecord> {
    const emailClean = data.email.trim().toLowerCase();

    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: Cannot create user without DATABASE_URL in production.');
    }

    if (process.env.DATABASE_URL) {
      try {
        const household = await db.household.create({
          data: {
            name: data.householdName || 'Riyadh Villa',
            occupantsCount: data.occupants || 4,
          },
        });

        const created = await db.user.create({
          data: {
            email: emailClean,
            passwordHash: data.passwordHash,
            name: data.name,
            households: {
              create: {
                householdId: household.id,
                role: 'OWNER',
              },
            },
          },
        });

        return {
          id: created.id,
          email: created.email,
          passwordHash: created.passwordHash || data.passwordHash,
          name: created.name,
          householdId: household.id,
          createdAt: created.createdAt.toISOString(),
        };
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to create user in PostgreSQL.');
        }
      }
    }

    // In-memory / file-backed dev store persistence
    const householdId = `house-mem-${Date.now()}`;
    addHouseholdToMemoryStore({
      id: householdId,
      name: data.householdName || 'Riyadh Villa',
      occupantsCount: data.occupants || 4,
      currency: 'SAR',
      createdAt: new Date().toISOString(),
    });

    const newUser: UserRecord = {
      id: `usr-mem-${Date.now()}`,
      email: emailClean,
      passwordHash: data.passwordHash,
      name: data.name,
      householdId,
      createdAt: new Date().toISOString(),
    };
    addUserToMemoryStore(newUser);
    return newUser;
  }

  /**
   * Fetches confirmed meter readings for a given household.
   */
  static async getMeterReadings(householdId: string): Promise<MeterReadingRecord[]> {
    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: DATABASE_URL is missing in production environment.');
    }

    if (process.env.DATABASE_URL) {
      try {
        const meter = await db.waterMeter.findFirst({
          where: { householdId },
        });

        if (!meter) {
          return [];
        }

        const records = await db.meterReading.findMany({
          where: { meterId: meter.id },
          orderBy: { readAt: 'asc' },
        });

        return records.map((r) => ({
          id: r.id,
          meterId: r.meterId,
          householdId,
          confirmedValue: r.confirmedValue,
          readAt: r.readAt.toISOString(),
          notes: r.notes || undefined,
          aiDetectedValue: r.aiDetectedValue || undefined,
          aiConfidence: r.aiConfidence || undefined,
          provenance: DataClassification.MEASURED,
        }));
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to fetch meter readings from PostgreSQL.');
        }
        console.warn('Prisma query failed in dev mode, falling back to memory store:', err);
      }
    }

    // In-memory / file-backed dev store scoped to householdId
    return getMemoryReadingsStore(householdId);
  }

  /**
   * Saves a confirmed physical meter reading.
   */
  static async saveMeterReading(
    householdId: string,
    data: Omit<MeterReadingRecord, 'id'>
  ): Promise<MeterReadingRecord> {
    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: Cannot save meter reading without DATABASE_URL in production.');
    }

    if (process.env.DATABASE_URL) {
      try {
        let meter = await db.waterMeter.findFirst({
          where: { householdId },
        });

        if (!meter) {
          meter = await db.waterMeter.create({
            data: {
              householdId,
              serialNumber: `SAON-${Math.floor(100000 + Math.random() * 900000)}`,
            },
          });
        }

        const created = await db.meterReading.create({
          data: {
            meterId: meter.id,
            confirmedValue: data.confirmedValue,
            readAt: new Date(data.readAt),
            notes: data.notes || null,
            aiDetectedValue: data.aiDetectedValue || null,
            aiConfidence: data.aiConfidence || null,
            privateImageKey: data.privateImageKey || null,
          },
        });

        return {
          id: created.id,
          meterId: created.meterId,
          householdId,
          confirmedValue: created.confirmedValue,
          readAt: created.readAt.toISOString(),
          notes: created.notes || undefined,
          aiDetectedValue: created.aiDetectedValue || undefined,
          aiConfidence: created.aiConfidence || undefined,
          provenance: DataClassification.MEASURED,
        };
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to write meter reading to PostgreSQL.');
        }
      }
    }

    // In-memory / file-backed dev store
    const newRecord: MeterReadingRecord = {
      id: `rdg-mem-${Date.now()}`,
      householdId,
      ...data,
      meterId: data.meterId || `meter-main-${householdId}`,
      provenance: DataClassification.MEASURED,
    };
    addReadingToMemoryStore(newRecord);
    return newRecord;
  }

  /**
   * Fetches logged activity sessions.
   */
  static async getActivitySessions(householdId: string): Promise<ActivitySessionRecord[]> {
    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: DATABASE_URL is missing in production environment.');
    }

    if (process.env.DATABASE_URL) {
      try {
        const records = await db.activitySession.findMany({
          where: { householdId },
          orderBy: { startedAt: 'desc' },
        });

        return records.map((s) => ({
          id: s.id,
          householdId: s.householdId,
          category: s.category as ActivityCategory,
          durationSeconds: s.durationSeconds,
          flowRateLpm: s.flowRateLpm,
          eventCount: s.eventCount,
          volumePerEventLiters: undefined,
          calculatedLiters: s.calculatedLiters,
          details: `${s.category} session`,
          startedAt: s.startedAt.toISOString(),
          classification: DataClassification.ESTIMATED,
        }));
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to fetch activity sessions from PostgreSQL.');
        }
      }
    }

    return getMemoryActivitySessionsStore(householdId);
  }

  /**
   * Saves a logged activity session.
   */
  static async saveActivitySession(
    householdId: string,
    data: Omit<ActivitySessionRecord, 'id' | 'householdId'>
  ): Promise<ActivitySessionRecord> {
    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: Cannot save activity session without DATABASE_URL in production.');
    }

    if (process.env.DATABASE_URL) {
      try {
        const startDate = new Date(data.startedAt);
        const durationSec = data.durationSeconds || 0;
        const endDate = new Date(startDate.getTime() + durationSec * 1000);

        const created = await db.activitySession.create({
          data: {
            householdId,
            category: data.category,
            durationSeconds: data.durationSeconds || null,
            flowRateLpm: data.flowRateLpm || 0,
            eventCount: data.eventCount || null,
            calculatedLiters: data.calculatedLiters,
            startedAt: startDate,
            endedAt: endDate,
            privateImageKey: data.privateImageKey || null,
          },
        });

        return {
          id: created.id,
          householdId: created.householdId,
          category: created.category as ActivityCategory,
          durationSeconds: created.durationSeconds,
          flowRateLpm: created.flowRateLpm,
          eventCount: created.eventCount,
          volumePerEventLiters: data.volumePerEventLiters,
          calculatedLiters: created.calculatedLiters,
          details: data.details || `${created.category} session`,
          startedAt: created.startedAt.toISOString(),
          classification: DataClassification.ESTIMATED,
        };
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to write activity session to PostgreSQL.');
        }
      }
    }

    const newSession: ActivitySessionRecord = {
      id: `act-mem-${Date.now()}`,
      householdId,
      ...data,
      classification: DataClassification.ESTIMATED,
    };
    addSessionToMemoryStore(newSession);
    return newSession;
  }

  /**
   * Gets active Tariff Configuration.
   */
  static async getTariffConfig(householdId: string): Promise<TariffConfig | null> {
    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: DATABASE_URL missing in production.');
    }

    if (process.env.DATABASE_URL) {
      try {
        const rec = await db.tariffConfigRecord.findFirst({
          where: { OR: [{ householdId }, { householdId: null }] },
          orderBy: { createdAt: 'desc' },
        });

        if (rec) {
          return {
            id: rec.id,
            name: rec.name,
            currency: rec.currency,
            effectiveDate: rec.effectiveDate.toISOString(),
            sourceMetadata: rec.sourceTitle ? { title: rec.sourceTitle, url: rec.sourceUrl || undefined } : undefined,
            isDemo: rec.isDemo,
            fixedServiceFee: rec.fixedServiceFee,
            tiers: rec.tiersJson as any,
          };
        }
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to fetch tariff configuration.');
        }
      }
    }

    return getMemoryTariffConfig();
  }

  /**
   * Gets active Benchmark Configuration.
   */
  static async getBenchmarkConfig(householdId: string): Promise<BenchmarkConfig | null> {
    if (env.isProduction && !process.env.DATABASE_URL) {
      throw new Error('Database unavailable: DATABASE_URL missing in production.');
    }

    if (process.env.DATABASE_URL) {
      try {
        const rec = await db.benchmarkConfigRecord.findFirst({
          where: { OR: [{ householdId }, { householdId: null }] },
          orderBy: { createdAt: 'desc' },
        });

        if (rec) {
          return {
            id: rec.id,
            geographicScope: rec.geographicScope,
            occupantScope: rec.occupantScope,
            targetLitersPerPersonDay: rec.targetLitersPerPersonDay,
            effectiveYear: rec.effectiveYear,
            sourceMetadata: rec.sourceTitle ? { title: rec.sourceTitle, url: rec.sourceUrl || undefined } : undefined,
            isDemo: rec.isDemo,
          };
        }
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to fetch benchmark configuration.');
        }
      }
    }

    return getMemoryBenchmarkConfig();
  }
}
