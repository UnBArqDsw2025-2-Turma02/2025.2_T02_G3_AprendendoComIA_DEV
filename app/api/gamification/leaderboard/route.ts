import { NextResponse } from 'next/server';

let leaders = [
  { id: 'u1', name: 'Alice', team: 'Team Alpha', xp: 4820, minutes: 310, streak: 9, reactions: { clap: 10, fire: 8, flex: 4, lol: 2 } },
  { id: 'u2', name: 'Bruno', team: 'Grammar Ninjas', xp: 4210, minutes: 265, streak: 7, reactions: { clap: 6, fire: 9, flex: 3, lol: 1 } },
  { id: 'u3', name: 'Carla', team: 'Pronunciation Pros', xp: 3980, minutes: 248, streak: 8, reactions: { clap: 4, fire: 7, flex: 2, lol: 5 } },
  { id: 'u4', name: 'Diego', team: 'Team Alpha', xp: 3460, minutes: 210, streak: 4, reactions: { clap: 3, fire: 3, flex: 2, lol: 0 } },
  { id: 'u5', name: 'Eva', team: 'Grammar Ninjas', xp: 3220, minutes: 190, streak: 5, reactions: { clap: 2, fire: 1, flex: 1, lol: 0 } },
];

export async function GET() {
  return NextResponse.json({ leaders });
}

