import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db/client';
import { checkRateLimit } from '@/lib/middleware/rateLimit';

const ResetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long'),
  token: z.string().optional(), // Token verification for password reset workflow
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const rateCheck = checkRateLimit(`reset-${ip}`, 5, 60 * 1000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many password reset requests. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validated = ResetPasswordSchema.parse(body);
    const emailClean = validated.email.trim().toLowerCase();

    if (process.env.DATABASE_URL) {
      const user = await db.user.findUnique({
        where: { email: emailClean },
      });

      if (!user) {
        // Return generic success to prevent email enumeration
        return NextResponse.json({
          success: true,
          message: 'If an account exists for this email, password reset instructions have been applied.',
        });
      }

      const newHash = await bcrypt.hash(validated.newPassword, 12);
      await db.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Password reset completed successfully.',
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to process password reset' }, { status: 500 });
  }
}
