import { NextRequest, NextResponse } from 'next/server';
import { getAIProvider } from '@/lib/ai';
import { privateStorage } from '@/lib/storage/s3-supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType = 'image/jpeg', householdId = 'demo-household' } = body;

    if (!imageBase64) {
      return NextResponse.json({ error: 'imageBase64 photo buffer is required' }, { status: 400 });
    }

    const imageBuffer = Buffer.from(imageBase64, 'base64');

    // 1. Save image to private storage bucket (zero public access)
    const { storageKey } = await privateStorage.uploadPrivateImage(
      householdId,
      'meter',
      imageBuffer,
      mimeType
    );

    // 2. Execute Multimodal AI Vision analysis via AIProvider contract
    const aiProvider = getAIProvider();
    const analysisResult = await aiProvider.analyzeMeterImage(imageBuffer, mimeType);

    // 3. Return Zod-validated analysis result with private storage key
    return NextResponse.json({
      success: true,
      analysis: analysisResult,
      privateImageKey: storageKey,
      disclaimer: 'AI vision output is candidate reading only (AI_INFERRED). Human confirmation required.'
    });
  } catch (error: any) {
    console.error('Error in /api/meter/analyze:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to analyze meter image' },
      { status: 500 }
    );
  }
}
