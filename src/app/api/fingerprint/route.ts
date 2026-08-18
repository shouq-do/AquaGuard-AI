import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export const dynamic = 'force-dynamic';
import { authOptions } from '@/lib/auth/options';
import { Repository } from '@/lib/db/repository';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { detectHouseholdLeaks } from '@/lib/engine/leakDetector';
import { detectAnomalies } from '@/lib/engine/anomalyDetector';
import { reconcileConsumption } from '@/lib/engine/reconciliation';
import { NotificationManager } from '@/lib/engine/notificationManager';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);

    const fingerprint = calculateWaterFingerprint(readings, sessions);
    const leakAnalysis = detectHouseholdLeaks(readings, sessions, fingerprint);
    const anomalies = detectAnomalies(readings, sessions, fingerprint);
    const reconciliation = reconcileConsumption(readings, sessions);

    // Save alert notification if continuous leak detected
    if (leakAnalysis.status === 'POSSIBLE_LEAK') {
      await NotificationManager.createAlert(
        householdId,
        'LEAK',
        'Continuous Leak Detected',
        `Continuous night baseline flow rate recorded at ${leakAnalysis.currentNightFlowLph} L/h.`
      );
    }

    return NextResponse.json({
      success: true,
      fingerprint,
      leakAnalysis,
      anomalies,
      reconciliation,
    });
  } catch (error: any) {
    console.error('Error computing fingerprint:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to compute water fingerprint' },
      { status: 500 }
    );
  }
}
