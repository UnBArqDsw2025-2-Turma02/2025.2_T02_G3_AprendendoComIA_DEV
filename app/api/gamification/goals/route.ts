import { NextResponse } from 'next/server';

const goals = [
  { id: 'g1', title: 'Ficar ativo por 7 dias', target: 7, unit: 'days',  progress: 2,  desc: 'Entre todos os dias nesta semana.', icon: 'Shield' },
  { id: 'g2', title: '60 min no Tutor IA',     target: 60, unit: 'min',   progress: 15, desc: 'Tempo total em conversas.', icon: 'Rocket' },
  { id: 'g3', title: '2 horas em atividades',  target: 120, unit: 'min',  progress: 35, desc: 'Tarefas e exercícios.', icon: 'Flame' },
  { id: 'g4', title: '30 novas palavras',      target: 30, unit: 'count', progress: 8,  desc: 'Adicione ao seu vocabulário.', icon: 'Sparkles' },
  { id: 'g5', title: '5 quizzes concluídos',   target: 5,  unit: 'count', progress: 1,  desc: 'Aperfeiçoe a gramática.' },
];

export async function GET() {
  return NextResponse.json({ goals });
}


