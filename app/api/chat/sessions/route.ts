import { v4 as uuidv4 } from 'uuid';
import { connectToDatabase } from '@/lib/db';
import { z } from 'zod';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const Schema = z.object({ userId: z.string().uuid(), level: z.enum(['A1','A2','B1','B2','C1']), topic: z.string().default('general') });
    const { userId, level, topic } = Schema.parse(body);
    const token = cookies().get('auth_token')?.value;
    const secret = process.env.JWT_SECRET || 'change-me';
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    try {
      const payload = jwt.verify(token, secret) as any;
      if (payload.sub !== userId) return Response.json({ error: 'Forbidden' }, { status: 403 });
    } catch {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { db } = await connectToDatabase();
    const session = {
      _id: uuidv4(),
      userId,
      level,
      topic,
      createdAt: new Date(),
      summary: ''
    };

    await db.collection('chatSessions').insertOne(session as any);
    return Response.json(session);
  } catch (error) {
    console.error('Chat Session Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}


