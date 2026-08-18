import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { Repository } from '@/lib/db/repository';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { calculateTariffCost } from '@/lib/engine/tariffCalculator';
import { calculateMonthlyForecast, calculateScenarioSavings } from '@/lib/engine/forecastCalculator';
import { setMemoryTariffConfig, demoTariffConfig } from '@/lib/db/memoryStore';
import { ActivityCategory } from '@/types';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);
    const tariffConfig = await Repository.getTariffConfig(householdId);

    const fingerprint = calculateWaterFingerprint(readings, sessions);
    const totalVolumeM3 = Math.round((fingerprint.typicalDailyLiters * 30 / 1000) * 1000) / 1000;

    const tariffResult = calculateTariffCost(totalVolumeM3, tariffConfig);
    const forecast = calculateMonthlyForecast(fingerprint, tariffConfig);

    const savingsScenarios = [
      calculateScenarioSavings({
        category: ActivityCategory.SHOWER,
        reductionMinutesPerEvent: 2,
        flowRateLpm: 9,
        behavioralDescription: 'Reduce shower duration by 2 minutes per session.',
      }, tariffConfig),
      calculateScenarioSavings({
        category: ActivityCategory.TOILET,
        reductionEventsPerDay: 2,
        volumePerEventLiters: 6,
        behavioralDescription: 'Fix minor flapper seepage or utilize dual-flush short flushes.',
      }, tariffConfig),
    ];

    return NextResponse.json({
      success: true,
      tariffCost: tariffResult,
      forecast,
      savingsScenarios,
    });
  } catch (error: any) {
    console.error('Error calculating cost analytics:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to calculate water cost analytics' },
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

    if (action === 'DISABLE_TARIFF') {
      setMemoryTariffConfig(null);
    } else if (action === 'ENABLE_DEMO_TARIFF') {
      setMemoryTariffConfig(demoTariffConfig);
    }

    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);
    const tariffConfig = await Repository.getTariffConfig(householdId);

    const fingerprint = calculateWaterFingerprint(readings, sessions);
    const totalVolumeM3 = Math.round((fingerprint.typicalDailyLiters * 30 / 1000) * 1000) / 1000;
    const tariffResult = calculateTariffCost(totalVolumeM3, tariffConfig);

    return NextResponse.json({
      success: true,
      tariffCost: tariffResult,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to update tariff state' }, { status: 500 });
  }
}
