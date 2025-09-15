import { NextResponse } from 'next/server';

let groups = [
  { id: 't1', name: 'Team Alpha', members: 18, open: true },
  { id: 't2', name: 'Grammar Ninjas', members: 12, open: true },
  { id: 't3', name: 'Pronunciation Pros', members: 9, open: false },
];

export async function GET() {
  return NextResponse.json({ groups });
}

export async function POST(req: Request) {
  const body = await req.json().catch(()=> ({}));
  if (body.action === 'create' && body.name) {
    const g = { id: Math.random().toString(36).slice(2,9), name: body.name, members: 1, open: true };
    groups.unshift(g);
    return NextResponse.json({ ok: true, group: g });
  }
  if (body.action === 'join' && body.groupId) {
    const g = groups.find(x => x.id === body.groupId);
    if (!g) return NextResponse.json({ error: 'not found' }, { status: 404 });
    if (!g.open) return NextResponse.json({ error: 'closed' }, { status: 400 });
    g.members += 1;
    return NextResponse.json({ ok: true, group: g });
  }
  return NextResponse.json({ error: 'bad request' }, { status: 400 });
}

