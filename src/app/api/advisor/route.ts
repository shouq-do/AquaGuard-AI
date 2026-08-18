import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export const dynamic = 'force-dynamic';
import { authOptions } from '@/lib/auth/options';
import { Repository } from '@/lib/db/repository';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { detectHouseholdLeaks } from '@/lib/engine/leakDetector';
import { detectAnomalies } from '@/lib/engine/anomalyDetector';
import { reconcileConsumption } from '@/lib/engine/reconciliation';
import { generateAdvisorInsights } from '@/lib/ai/advisorProvider';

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

    // Sanitize context: send only numerical summary totals to AI (no PII or raw photos)
    const sanitizedContext = {
      typicalDailyLiters: fingerprint.typicalDailyLiters,
      baselineNightFlowRateLph: fingerprint.baselineNightFlowRateLph,
      fingerprintStatus: fingerprint.status,
      leakStatus: leakAnalysis.status,
      anomalyCount: anomalies.length,
      occupantsCount: 4,
      unaccountedLiters: reconciliation.unaccountedLiters,
    };

    const advisorResult = await generateAdvisorInsights(sanitizedContext);

    return NextResponse.json({
      success: true,
      advisor: advisorResult,
    });
  } catch (error: any) {
    console.error('Error in advisor route:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate advisor insights' },
      { status: 500 }
    );
  }
}
