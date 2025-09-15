import { connectToDatabase } from '@/lib/db';
import { z } from 'zod';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const Schema = z.object({ userId: z.string().uuid(), cardId: z.string(), result: z.enum(['easy','good','hard','again']) });
    const { userId, cardId, result } = Schema.parse(body);
    const token = cookies().get('auth_token')?.value;
    const secret = process.env.JWT_SECRET || 'change-me';
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let authUserId: string;
    try { authUserId = (jwt.verify(token, secret) as any).sub; } catch { return Response.json({ error: 'Unauthorized' }, { status: 401 }); }
    if (authUserId !== userId) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { db } = await connectToDatabase();
    const intervals: Record<string, number> = { again: 1, hard: 1, good: 4, easy: 7 };
    const interval = intervals[result] || 1;
    const dueAt = new Date();
    dueAt.setDate(dueAt.getDate() + interval);

    await db.collection('srsReviews').updateOne(
      { userId, cardId },
      {
        $set: {
          dueAt,
          interval,
          ease: result === 'easy' ? 2.5 : result === 'good' ? 2.0 : 1.3,
          lastResult: result,
          reviewedAt: new Date()
        }
      },
      { upsert: true }
    );

    return Response.json({ success: true, nextDue: dueAt });
  } catch (error) {
    console.error('Vocabulary Review Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}


