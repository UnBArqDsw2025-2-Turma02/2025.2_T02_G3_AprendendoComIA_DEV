import { v4 as uuidv4 } from 'uuid';
import { connectToDatabase } from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { NextRequest } from 'next/server';

const RegisterSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(100),
  password: z.string().min(8).max(128),
  cefrLevel: z.enum(['A1','A2','B1','B2','C1']).optional().default('A2'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, password, cefrLevel } = RegisterSchema.parse(body);

    const { db } = await connectToDatabase();
    const exists = await db.collection('users').findOne({ email });
    if (exists) return NextResponse.json({ error: 'User already exists' }, { status: 400 });

    const passwordHash = await bcrypt.hash(password, 10);

    const user = {
      _id: uuidv4(),
      email, name,
      password: passwordHash,
      cefrLevel,
      dailyGoalMinutes: 15,
      createdAt: new Date(),
      streakDays: 0,
      totalMinutes: 0
    };

    await db.collection('users').insertOne(user as any);
    const { password: _omit, ...userWithoutPassword } = user as any;

    const jwtSecret = process.env.JWT_SECRET || 'change-me';
    const token = jwt.sign({ sub: user._id, email: user.email }, jwtSecret, { expiresIn: '7d' });

    const res = NextResponse.json({ user: userWithoutPassword });
    res.cookies.set('auth_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (e) {
    console.error('Register Error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

