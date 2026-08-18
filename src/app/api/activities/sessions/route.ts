import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { calculateActivityConsumption } from '@/lib/engine/calculator';
import { ActivityCategory, DataClassification } from '@/types';
import { Repository } from '@/lib/db/repository';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const sessions = await Repository.getActivitySessions(householdId);
    const totalEstimatedLiters = sessions.reduce((acc, curr) => acc + curr.calculatedLiters, 0);

    return NextResponse.json({
      success: true,
      sessions,
      totalEstimatedLiters: Math.round(totalEstimatedLiters * 10) / 10,
      classification: DataClassification.ESTIMATED,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch activity sessions' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const body = await req.json();
    const { 
      category = ActivityCategory.SHOWER,
      durationSeconds = null,
      flowRateLpm = null,
      eventCount = null,
      volumePerEventLiters = null,
      privateImageKey = null
    } = body;

    // Execute pure deterministic math (NO LLM)
    const calculation = calculateActivityConsumption({
      category,
      durationSeconds,
      flowRateLpm,
      eventCount,
      volumePerEventLiters
    });

    const savedSession = await Repository.saveActivitySession(householdId, {
      category,
      durationSeconds,
      flowRateLpm,
      eventCount,
      volumePerEventLiters,
      calculatedLiters: calculation.calculatedLiters,
      details: calculation.details,
      privateImageKey,
      startedAt: new Date().toISOString(),
      classification: DataClassification.ESTIMATED,
    });

    const allSessions = await Repository.getActivitySessions(householdId);
    const totalEstimatedLiters = allSessions.reduce((acc, curr) => acc + curr.calculatedLiters, 0);

    return NextResponse.json({
      success: true,
      session: savedSession,
      totalEstimatedLiters: Math.round(totalEstimatedLiters * 10) / 10,
      classification: DataClassification.ESTIMATED,
    });
  } catch (error: any) {
    console.error('Error logging activity session:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to log activity session' },
      { status: 500 }
    );
  }
}
