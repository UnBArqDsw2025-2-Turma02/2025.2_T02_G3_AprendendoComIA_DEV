import { v4 as uuidv4 } from 'uuid';
import { connectToDatabase } from '@/lib/db';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { z } from 'zod';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: { path?: string[] } }) {
  try {
    const path = params.path?.join('/') || '';
    const body = await request.json();

    const { db } = await connectToDatabase();

    switch (path) {
      case 'user/progress':
        return await handleUserProgress(request, body, db);
      case 'lessons':
        return await handleLessons(request, body, db);
      case 'pronunciation/analyze':
        return await handlePronunciation(request, body, db);
      default:
        return Response.json({ error: 'Route not found' }, { status: 404 });
    }
  } catch (error) {
    console.error('API Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest, { params }: { params: { path?: string[] } }) {
  try {
    const path = params.path?.join('/') || '';
    const { searchParams } = new URL(request.url);
    
    const { db } = await connectToDatabase();

    switch (path) {
      case 'user/profile':
        return await handleGetProfile(request, searchParams, db);
      case 'lessons':
        return await handleGetLessons(searchParams);
      case 'chat/history':
        return await handleGetChatHistory(searchParams, db);
      default:
        return Response.json({ error: 'Route not found' }, { status: 404 });
    }
  } catch (error) {
    console.error('API Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function handleUserProgress(request: NextRequest, body: any, db: any) {
  const Schema = z.object({ userId: z.string().uuid(), minutesStudied: z.number().int().min(1).max(600) });
  const { userId, minutesStudied } = Schema.parse(body);
  const token = cookies().get('auth_token')?.value;
  const secret = process.env.JWT_SECRET || 'change-me';
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  let sub: string;
  try { sub = (jwt.verify(token, secret) as any).sub; } catch { return Response.json({ error: 'Unauthorized' }, { status: 401 }); }
  if (sub !== userId) return Response.json({ error: 'Forbidden' }, { status: 403 });

  await db.collection('users').updateOne(
    { _id: userId },
    { 
      $inc: { totalMinutes: minutesStudied },
      $set: { lastStudyDate: new Date() }
    }
  );
  return Response.json({ success: true });
}

async function handleLessons(request: NextRequest, body: any, db: any) {
  const Schema = z.object({ userId: z.string().uuid(), lessonId: z.string(), completed: z.boolean().optional().default(true) });
  const { userId, lessonId, completed } = Schema.parse(body);
  const token = cookies().get('auth_token')?.value;
  const secret = process.env.JWT_SECRET || 'change-me';
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  let sub: string;
  try { sub = (jwt.verify(token, secret) as any).sub; } catch { return Response.json({ error: 'Unauthorized' }, { status: 401 }); }
  if (sub !== userId) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const progress = {
    _id: uuidv4(),
    userId,
    lessonId,
    completed,
    completedAt: new Date()
  };
  await db.collection('lessonProgress').insertOne(progress);
  return Response.json({ success: true });
}

async function handleGetLessons(searchParams: URLSearchParams) {
  const level = searchParams.get('level') || 'A1';
  const lessons = [
    { _id: '1', cefrLevel: level, title: 'Basic Greetings', contentMarkdown: '# Hello and Introduction\n\nLearn basic greetings...', estimatedMinutes: 10 },
    { _id: '2', cefrLevel: level, title: 'Present Simple', contentMarkdown: '# Present Simple Tense\n\nI am, you are, he is...', estimatedMinutes: 15 },
  ];
  return Response.json(lessons);
}

async function handlePronunciation(request: NextRequest, body: any, db: any) {
  const Schema = z.object({ userId: z.string().uuid(), phrase: z.string().min(1), audioBase64: z.string().optional() });
  const { userId, phrase } = Schema.parse(body);
  const token = cookies().get('auth_token')?.value;
  const secret = process.env.JWT_SECRET || 'change-me';
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  let sub: string;
  try { sub = (jwt.verify(token, secret) as any).sub; } catch { return Response.json({ error: 'Unauthorized' }, { status: 401 }); }
  if (sub !== userId) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const analysis = {
    _id: uuidv4(),
    userId,
    phrase,
    transcript: phrase.toLowerCase(),
    score: 0.85,
    tips: ['Focus on the "th" sound in "the"', 'Stress the first syllable in "beautiful"'],
    createdAt: new Date()
  };
  await db.collection('pronunciation').insertOne(analysis);
  return Response.json(analysis);
}

async function handleGetChatHistory(searchParams: URLSearchParams, db: any) {
  const sessionId = searchParams.get('sessionId');
  const limit = parseInt(searchParams.get('limit') || '20');
  if (!sessionId) return Response.json({ error: 'sessionId required' }, { status: 400 });
  const token = cookies().get('auth_token')?.value;
  const secret = process.env.JWT_SECRET || 'change-me';
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  let userId: string;
  try { userId = (jwt.verify(token, secret) as any).sub; } catch { return Response.json({ error: 'Unauthorized' }, { status: 401 }); }

  const session = await db.collection('chatSessions').findOne({ _id: sessionId });
  if (!session || session.userId !== userId) return Response.json({ error: 'Not found' }, { status: 404 });

  const turns = await db.collection('chatTurns')
    .find({ sessionId })
    .sort({ createdAt: 1 })
    .limit(limit)
    .toArray();
  return Response.json(turns);
}

async function handleGetProfile(request: NextRequest, searchParams: URLSearchParams, db: any) {
  const authCookie = cookies().get('auth_token')?.value;
  const jwtSecret = process.env.JWT_SECRET || 'change-me';
  if (!authCookie) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const payload = jwt.verify(authCookie, jwtSecret) as any;
    const user = await db.collection('users').findOne({ _id: payload.sub });
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }
    const { password: _, ...userWithoutPassword } = user as any;
    return Response.json(userWithoutPassword);
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
}


