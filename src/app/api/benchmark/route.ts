import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { Repository } from '@/lib/db/repository';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { calculatePerCapitaUsage } from '@/lib/engine/benchmarkCalculator';
import { setMemoryBenchmarkConfig, demoBenchmarkConfig } from '@/lib/db/memoryStore';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);
    const benchmarkConfig = await Repository.getBenchmarkConfig(householdId);

    const fingerprint = calculateWaterFingerprint(readings, sessions);
    const perCapitaResult = calculatePerCapitaUsage(fingerprint.typicalDailyLiters, 4, benchmarkConfig);

    return NextResponse.json({
      success: true,
      perCapita: perCapitaResult,
    });
  } catch (error: any) {
    console.error('Error calculating benchmark analysis:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to calculate benchmark analysis' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const body = await req.json();
    const { action } = body;

    if (action === 'DISABLE_BENCHMARK') {
      setMemoryBenchmarkConfig(null);
    } else if (action === 'ENABLE_DEMO_BENCHMARK') {
      setMemoryBenchmarkConfig(demoBenchmarkConfig);
    }

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);
    const benchmarkConfig = await Repository.getBenchmarkConfig(householdId);

    const fingerprint = calculateWaterFingerprint(readings, sessions);
    const perCapitaResult = calculatePerCapitaUsage(fingerprint.typicalDailyLiters, 4, benchmarkConfig);

    return NextResponse.json({
      success: true,
      perCapita: perCapitaResult,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to update benchmark state' }, { status: 500 });
  }
}
