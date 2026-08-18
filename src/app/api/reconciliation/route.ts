import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export const dynamic = 'force-dynamic';
import { authOptions } from '@/lib/auth/options';
import { Repository } from '@/lib/db/repository';
import { reconcileConsumption } from '@/lib/engine/reconciliation';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);

    const reconciliation = reconcileConsumption(readings, sessions);

    return NextResponse.json({
      success: true,
      reconciliation
    });
  } catch (error: any) {
    console.error('Error running reconciliation:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to calculate reconciliation' },
      { status: 500 }
    );
  }
}
