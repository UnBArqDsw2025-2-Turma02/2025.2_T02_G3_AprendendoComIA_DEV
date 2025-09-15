import { connectToDatabase } from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { NextRequest } from 'next/server';

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = LoginSchema.parse(body);

    const { db } = await connectToDatabase();
    const user = await db.collection('users').findOne({ email });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const ok = await bcrypt.compare(password, (user as any).password);
    if (!ok) return NextResponse.json({ error: 'Invalid password' }, { status: 401 });

    const { password: _omit, ...userWithoutPassword } = user as any;

    const jwtSecret = process.env.JWT_SECRET || 'change-me';
    const token = jwt.sign({ sub: (user as any)._id, email: (user as any).email }, jwtSecret, { expiresIn: '7d' });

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
    console.error('Login Error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

