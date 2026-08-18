import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export const dynamic = 'force-dynamic';
import { authOptions } from '@/lib/auth/options';
import { Repository } from '@/lib/db/repository';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { detectHouseholdLeaks } from '@/lib/engine/leakDetector';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);

    const fingerprint = calculateWaterFingerprint(readings, sessions);
    const leakAnalysis = detectHouseholdLeaks(readings, sessions, fingerprint);

    return NextResponse.json({
      success: true,
      leakAnalysis
    });
  } catch (error: any) {
    console.error('Error executing leak detection:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to analyze household leak status' },
      { status: 500 }
    );
  }
}
