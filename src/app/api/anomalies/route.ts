import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export const dynamic = 'force-dynamic';
import { authOptions } from '@/lib/auth/options';
import { Repository } from '@/lib/db/repository';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { detectAnomalies } from '@/lib/engine/anomalyDetector';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);

    const fingerprint = calculateWaterFingerprint(readings, sessions);
    const anomalies = detectAnomalies(readings, sessions, fingerprint);

    return NextResponse.json({
      success: true,
      count: anomalies.length,
      anomalies
    });
  } catch (error: any) {
    console.error('Error retrieving anomalies:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to detect anomalies' },
      { status: 500 }
    );
  }
}
