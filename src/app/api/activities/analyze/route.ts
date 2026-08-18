import { NextRequest, NextResponse } from 'next/server';
import { getAIProvider } from '@/lib/ai';
import { privateStorage } from '@/lib/storage/s3-supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType = 'image/jpeg', householdId = 'household-riyadh-01' } = body;

    if (!imageBase64) {
      return NextResponse.json({ error: 'imageBase64 photo buffer is required' }, { status: 400 });
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const imageBuffer = Buffer.from(cleanBase64, 'base64');

    // 1. Upload to private storage bucket (zero public access)
    const { storageKey } = await privateStorage.uploadPrivateImage(
      householdId,
      'activity',
      imageBuffer,
      mimeType
    );

    // 2. Execute Multimodal AI Vision activity analysis
    const aiProvider = getAIProvider();
    const analysisResult = await aiProvider.analyzeActivityImage(imageBuffer, mimeType);

    return NextResponse.json({
      success: true,
      analysis: analysisResult,
      privateImageKey: storageKey,
      disclaimer: 'AI fixture suggestion is AI_INFERRED. Human confirmation required for flow rate calibration.'
    });
  } catch (error: any) {
    console.error('Error in /api/activities/analyze:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to analyze activity image' },
      { status: 500 }
    );
  }
}
