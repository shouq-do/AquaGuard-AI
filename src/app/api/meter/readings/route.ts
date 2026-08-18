import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import { calculateMeasuredConsumption } from '@/lib/engine/calculator';
import { DataClassification } from '@/types';
import { Repository } from '@/lib/db/repository';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const householdId = (session?.user as any)?.householdId || 'household-riyadh-01';

    const readings = await Repository.getMeterReadings(householdId);

    return NextResponse.json({
      success: true,
      readings,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch meter readings' },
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
      meterId = 'meter-main-01', 
      confirmedValue, 
      readAt = new Date().toISOString(), 
      aiDetectedValue = null,
      aiConfidence = null,
      privateImageKey = null,
      notes = null
    } = body;

    if (confirmedValue === undefined || confirmedValue === null || isNaN(Number(confirmedValue))) {
      return NextResponse.json({ error: 'Valid confirmed numerical value in m³ is required' }, { status: 400 });
    }

    const numValue = Math.round(Number(confirmedValue) * 10000) / 10000;

    const existingReadings = await Repository.getMeterReadings(householdId);

    const savedReading = await Repository.saveMeterReading(householdId, {
      meterId,
      confirmedValue: numValue,
      readAt,
      aiDetectedValue,
      aiConfidence,
      privateImageKey,
      notes,
    });

    // Find previous reading for deterministic consumption delta calculation
    const previousReading = existingReadings
      .filter((r) => r.meterId === meterId && new Date(r.readAt).getTime() < new Date(readAt).getTime())
      .sort((a, b) => new Date(b.readAt).getTime() - new Date(a.readAt).getTime())[0];

    let measuredConsumption = null;
    if (previousReading) {
      measuredConsumption = calculateMeasuredConsumption(previousReading, savedReading);
    }

    return NextResponse.json({
      success: true,
      reading: savedReading,
      measuredConsumption,
      classification: DataClassification.MEASURED,
    });
  } catch (error: any) {
    console.error('Error saving meter reading:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to save meter reading' },
      { status: 500 }
    );
  }
}
