export const dynamic = 'force-dynamic';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { connectToDatabase } from '@/lib/db';

export async function GET() {
  try {
    const token = cookies().get('auth_token')?.value;
    if (!token) return Response.json({ user: null }, { status: 200 });
    const jwtSecret = process.env.JWT_SECRET || 'change-me';
    let payload: any;
    try {
      payload = jwt.verify(token, jwtSecret);
    } catch {
      return Response.json({ user: null }, { status: 200 });
    }
    const { db } = await connectToDatabase();
    const user = await db.collection('users').findOne({ _id: (payload as any).sub });
    if (!user) return Response.json({ user: null }, { status: 200 });
    const { password: _, ...userWithoutPassword } = user as any;
    return Response.json({ user: userWithoutPassword });
  } catch (error) {
    console.error('Auth Me Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}


