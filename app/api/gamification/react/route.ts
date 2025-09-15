import { NextResponse } from 'next/server';

// Reaproveita o mesmo array do leaderboard mock? Em produção, usaria DB.
// Aqui só confirma a ação.
export async function POST(req: Request) {
  const body = await req.json().catch(()=> ({}));
  if (!body.userId || !body.emoji) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

