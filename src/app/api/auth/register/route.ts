import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Repository } from '@/lib/db/repository';
import { checkRateLimit } from '@/lib/middleware/rateLimit';

const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters long'),
  householdName: z.string().optional().default('Riyadh Villa'),
  occupants: z.number().int().min(1).optional().default(4),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const rateCheck = checkRateLimit(`register-${ip}`, 5, 60 * 1000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please try again in 1 minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validated = RegisterSchema.parse(body);
    const emailClean = validated.email.trim().toLowerCase();

    // Check if user already exists
    const existingUser = await Repository.getUserByEmail(emailClean);
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email address already exists.' },
        { status: 400 }
      );
    }

    // Hash password securely with bcrypt (12 salt rounds)
    const passwordHash = await bcrypt.hash(validated.password, 12);

    // Create user via unified Repository (persists to PostgreSQL in prod or memoryStore in dev)
    const newUser = await Repository.createUser({
      email: emailClean,
      passwordHash,
      name: validated.fullName,
      householdName: validated.householdName,
      occupants: validated.occupants,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.name,
        householdId: newUser.householdId,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Failed to create user account' }, { status: 500 });
  }
}
