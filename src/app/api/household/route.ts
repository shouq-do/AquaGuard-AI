import { NextRequest, NextResponse } from 'next/server';

let activeHousehold = {
  id: 'household-riyadh-01',
  name: 'Al-Riyadh Villa (منزل الرياض)',
  occupantsCount: 4,
  currency: 'SAR',
  meter: {
    id: 'meter-main-01',
    serialNumber: 'SA-W-994821',
    unit: 'CUBIC_METERS',
    digitsBeforeDec: 5,
    digitsAfterDec: 3
  }
};

export async function GET() {
  return NextResponse.json({ success: true, household: activeHousehold });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, occupantsCount, serialNumber } = body;

    if (name) activeHousehold.name = name;
    if (occupantsCount) activeHousehold.occupantsCount = Number(occupantsCount);
    if (serialNumber) activeHousehold.meter.serialNumber = serialNumber;

    return NextResponse.json({ success: true, household: activeHousehold });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
