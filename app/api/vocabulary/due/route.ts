export const dynamic = 'force-dynamic';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const limit = parseInt(searchParams.get('limit') || '10');

    const token = cookies().get('auth_token')?.value;
    const secret = process.env.JWT_SECRET || 'change-me';
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let authUserId: string;
    try { authUserId = (jwt.verify(token, secret) as any).sub; } catch { return Response.json({ error: 'Unauthorized' }, { status: 401 }); }
    if (!userId || authUserId !== userId) return Response.json({ error: 'Forbidden' }, { status: 403 });

    // Mock vocabulary cards
    const cards = [
      { _id: 'card1', term: 'apple', meaning: 'maçã', example: 'I eat an apple every day', cefrLevel: 'A1' },
      { _id: 'card2', term: 'beautiful', meaning: 'bonito/bonita', example: 'The sunset is beautiful', cefrLevel: 'A2' },
      { _id: 'card3', term: 'necessary', meaning: 'necessário', example: 'It is necessary to study English', cefrLevel: 'B1' },
    ].slice(0, limit);

    return Response.json(cards);
  } catch (error) {
    console.error('Vocabulary Due Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}


