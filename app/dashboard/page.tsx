'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  Card, CardContent, CardHeader, CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Brain, ClipboardList, MessagesSquare, Medal,
  Trophy, Flame, Clock, BookOpenCheck,
} from 'lucide-react';
import { toast } from 'sonner';

// ====== Tipos ======
type Me = {
  _id: string;
  name?: string;
  email?: string;
  cefrLevel?: 'A1'|'A2'|'B1'|'B2'|'C1';
  dailyGoalMinutes?: number;
  todayMinutes?: number;
  totalMinutes?: number;
  streakDays?: number;
  xp?: number;
};

type RankRow = { name: string; xp: number; totalMinutes: number };

// ====== Helpers ======
const fmt = (n: number) => n.toLocaleString('pt-BR');

function timeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

// ====== Página ======
export default function DashboardPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [rank, setRank] = useState<RankRow[]>([]);

  // carrega usuário
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (res.status === 401 || res.status === 403) {
          router.replace('/auth?from=/dashboard');
          return;
        }
        const data = await res.json();
        if (!active) return;
        setMe(data?.user ?? data ?? null);
      } catch {
        // fallback: continua com null -> redirect
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  // carrega ranking (opcional)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/gamification/top', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data?.top)) {
            setRank(
              data.top.slice(0, 5).map((u: any) => ({
                name: u?.name ?? u?.email?.split('@')[0] ?? 'User',
                xp: u?.xp ?? 0,
                totalMinutes: u?.totalMinutes ?? 0,
              })),
            );
            return;
          }
        }
      } catch {
        /* ignore */
      }
      // fallback (se API não existir)
      if (active) {
        setRank([
          { name: 'Emma', xp: 4200, totalMinutes: 1380 },
          { name: 'Liam', xp: 3870, totalMinutes: 1210 },
          { name: 'Noah', xp: 3550, totalMinutes: 1100 },
          { name: 'Olivia', xp: 3320, totalMinutes: 980 },
          { name: 'Ava', xp: 3050, totalMinutes: 930 },
        ]);
      }
    })();
    return () => { active = false; };
  }, []);

  // loading simples
  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="container mx-auto px-4 py-8">
          <div className="h-8 w-56 bg-white/70 rounded animate-pulse mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-40 bg-white/70 rounded animate-pulse" />
            <div className="h-40 bg-white/70 rounded animate-pulse" />
            <div className="h-40 bg-white/70 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!me) {
    router.replace('/auth?from=/dashboard');
    return null;
  }

  // dados derivados
  const name = me.name ?? me.email?.split('@')[0] ?? 'Student';
  const dailyGoal = me.dailyGoalMinutes ?? 15;
  const todayMinutes = me.todayMinutes ?? 0;
  const totalMinutes = me.totalMinutes ?? 0;
  const streakDays = me.streakDays ?? 0;
  const xp = me.xp ?? Math.floor(totalMinutes * 3.2);
  const pct = Math.max(0, Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoal)) * 100)));

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">
              Hello,{' '}
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                {name}
              </span>
              ! 👋
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Keep up your streak and hit today’s goal. Every minute counts.
            </p>
          </div>
          <QuickActions />
        </div>

        {/* Linha: Brain coach + módulos */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          <div className="lg:col-span-4">
            <MotivationalBrain name={name} progressPct={pct} minutesLeft={Math.max(0, dailyGoal - todayMinutes)} />
          </div>
          <div className="lg:col-span-8">
            <ModulesGrid />
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard icon={Trophy} label="XP total" value={fmt(xp)} accent="from-yellow-400 to-amber-500" />
          <StatCard icon={Flame} label="Streak" value={`${streakDays} day${streakDays === 1 ? '' : 's'}`} accent="from-red-400 to-pink-500" />
          <StatCard icon={Clock} label="Tempo total" value={`${totalMinutes} min`} accent="from-blue-400 to-indigo-500" />
          <StatCard icon={BookOpenCheck} label="Meta diária" value={`${dailyGoal} min`} accent="from-emerald-400 to-teal-500" />
        </div>

        {/* Progresso + Ranking */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
              <CardHeader><CardTitle>Continue from where you left off</CardTitle></CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { title: 'Tarefas', desc: 'Exercises & tests for today', href: '/tasks' },
                    { title: 'Chat with AI Tutor', desc: 'Practice conversation with feedback', href: '/chat' },
                    { title: 'Gamification', desc: 'Ranking, XP & teams', href: '/gamification' },
                  ].map((m) => (
                    <a key={m.title} href={m.href} className="group rounded-xl border p-4 hover:shadow-md transition-all bg-white">
                      <div className="font-semibold">{m.title}</div>
                      <p className="text-sm text-muted-foreground mt-1">{m.desc}</p>
                      <Separator className="my-3" />
                      <div className="text-sm text-blue-600 group-hover:underline">Open →</div>
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <GoalProgressCard todayMinutes={todayMinutes} dailyGoal={dailyGoal} />
            <LeaderboardPreview
              me={{ name, xp, totalMinutes }}
              top={rank}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =======================
   COMPONENTES INLINE
======================= */

// -- Quick actions (dialogs) --
function QuickActions() {
  return (
    <div className="flex gap-2">
      <AddFriend />
      <JoinCompetition />
    </div>
  );
}

function AddFriend() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(`Convite enviado para ${email}`);
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline">Adicionar amigo</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar amigo</DialogTitle>
          <DialogDescription>Envie um convite por email.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <Input type="email" placeholder="email@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Button type="submit" className="w-full">Enviar convite</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function JoinCompetition() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(`Entrou na competição ${code}`);
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button>Entrar em competição</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Entrar em competição</DialogTitle>
          <DialogDescription>Use um código de convite.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <Input placeholder="Código" value={code} onChange={(e) => setCode(e.target.value)} required />
          <Button type="submit" className="w-full">Participar</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// -- Mascote motivacional --
function MotivationalBrain({ name, progressPct, minutesLeft }:{
  name: string; progressPct: number; minutesLeft: number;
}) {
  const base = useMemo(() => [
    `${timeGreeting()}, ${name}! Let’s make English a daily habit.`,
    'Tiny steps, big wins. You’ve got this!',
    'Speak it out loud. Confidence grows with practice.',
    'Vocabulary is your toolkit — add a new word today.',
    'Mistakes are data. Learn, tweak, repeat.',
    'Consistency beats intensity. 10 minutes now?',
  ], [name]);

  const nearGoal = `Only ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'} to hit today’s goal! 🔥`;
  const hitGoal  = 'Goal reached! Celebrate with a short review. 🎉';
  const progressMsg = progressPct >= 100 ? hitGoal
    : progressPct >= 60 ? `Nice flow — you’re ${progressPct}% there. Keep going!`
    : progressPct > 0 ? `Great start — ${progressPct}% done. A little more effort!`
    : 'Let’s kick off your session with something light.';

  const playlist = [progressMsg, ...(progressPct < 100 && minutesLeft > 0 ? [nearGoal] : []), ...base];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % playlist.length), 8000);
    return () => clearInterval(id);
  }, [playlist.length]);

  return (
    <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm overflow-hidden">
      <CardContent className="p-4 flex items-center gap-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          className="relative"
        >
          <div className="absolute -inset-2 rounded-full bg-gradient-to-br from-blue-200 to-purple-200 blur-xl opacity-60" />
          <div className="relative h-14 w-14 rounded-full grid place-items-center bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 text-white shadow-md">
            <Brain className="h-7 w-7" />
          </div>
        </motion.div>

        <motion.div key={index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="relative flex-1">
          <div className="rounded-2xl border bg-white px-4 py-3 text-sm leading-relaxed shadow-sm">
            {playlist[index]}
          </div>
          <div className="absolute -left-2 top-5 h-0 w-0 border-y-8 border-y-transparent border-r-8 border-r-white" />
        </motion.div>
      </CardContent>
    </Card>
  );
}

// -- Grid de módulos com tilt/hover --
function ModulesGrid() {
  const modules = [
    {
      title: 'Tarefas',
      desc: 'Exercises, drills and tests',
      href: '/tasks',
      Icon: ClipboardList,
      gradient: 'from-blue-500 via-indigo-500 to-purple-500',
    },
    {
      title: 'Chat com Tutor IA',
      desc: 'ChatGPT-style practice with feedback',
      href: '/chat',
      Icon: MessagesSquare,
      gradient: 'from-emerald-500 via-teal-500 to-cyan-500',
    },
    {
      title: 'Gamificação',
      desc: 'Ranking, XP, teams & competitions',
      href: '/gamification',
      Icon: Medal,
      gradient: 'from-amber-500 via-orange-500 to-rose-500',
    },
  ] as const;

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {modules.map((m) => <Tile key={m.title} m={m} />)}
    </div>
  );
}

function Tile({ m }:{
  m: { title: string; desc: string; href: string; Icon: any; gradient: string }
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-40, 40], [8, -8]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(x, [-40, 40], [-8, 8]), { stiffness: 200, damping: 20 });

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    x.set(e.clientX - (rect.left + rect.width / 2));
    y.set(e.clientY - (rect.top + rect.height / 2));
  }
  function onLeave() { x.set(0); y.set(0); }

  return (
    <a href={m.href} className="block">
      <motion.div
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d', perspective: 900 }}
        className="group relative rounded-2xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-xl"
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background: 'linear-gradient(135deg, rgba(99,102,241,.25), rgba(168,85,247,.25))', filter: 'blur(12px)' }}
        />
        <div className="relative z-10">
          <div className={`h-12 w-12 rounded-xl grid place-items-center text-white bg-gradient-to-br ${m.gradient} shadow-md group-hover:scale-105 transition-transform`}>
            <m.Icon className="h-6 w-6" />
          </div>
          <div className="mt-3 font-semibold">{m.title}</div>
          <p className="text-sm text-muted-foreground">{m.desc}</p>
          <Separator className="my-3" />
          <div className="text-sm text-blue-600 group-hover:underline">Open →</div>
        </div>
      </motion.div>
    </a>
  );
}

// -- KPI card --
function StatCard({
  icon: Icon, label, value, accent,
}: { icon: any; label: string; value: string | number; accent: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Card className="border-0 shadow-md bg-white/70 backdrop-blur-sm">
        <CardContent className="p-4 flex items-center gap-3">
          <div className={`h-10 w-10 rounded-lg grid place-items-center text-white bg-gradient-to-br ${accent}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="text-lg font-semibold">{value}</div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// -- Progresso diário (anel) --
function GoalProgressCard({ todayMinutes, dailyGoal }:{ todayMinutes: number; dailyGoal: number }) {
  const pct = Math.max(0, Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoal)) * 100)));
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const dash = (pct / 100) * circ;

  return (
    <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm overflow-hidden">
      <CardHeader><CardTitle>Progresso de hoje</CardTitle></CardHeader>
      <CardContent className="flex items-center gap-6">
        <div className="relative h-32 w-32">
          <svg viewBox="0 0 120 120" className="h-32 w-32">
            <circle cx="60" cy="60" r={radius} stroke="#E5E7EB" strokeWidth="12" fill="none" />
            <motion.circle
              cx="60" cy="60" r={radius}
              stroke="url(#grad)"
              strokeLinecap="round"
              strokeWidth="12" fill="none"
              strokeDasharray={`${dash} ${circ - dash}`}
              initial={{ strokeDasharray: `0 ${circ}` }}
              animate={{ strokeDasharray: `${dash} ${circ - dash}` }}
              transition={{ duration: 0.8 }}
            />
            <defs>
              <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="50%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#6366F1" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              <div className="text-2xl font-bold">{pct}%</div>
              <div className="text-xs text-muted-foreground">of today’s goal</div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Daily goal</div>
          <div className="text-lg font-semibold">{dailyGoal} min</div>

          <div className="text-sm text-muted-foreground mt-3">You studied</div>
          <div className="text-lg font-semibold">{todayMinutes} min today</div>

          <div className="text-xs text-muted-foreground mt-2">
            {todayMinutes >= dailyGoal ? 'Goal achieved! 🔥' : `Missing ${Math.max(0, dailyGoal - todayMinutes)} min`}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// -- Ranking preview --
function LeaderboardPreview({ me, top }:{ me: RankRow; top: RankRow[] }) {
  return (
    <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          Ranking (Top 5)
        </CardTitle>
        <a href="/gamification" className="text-sm text-blue-600 hover:underline">ver completo →</a>
      </CardHeader>
      <CardContent className="space-y-2">
        {top.slice(0, 5).map((r, i) => (
          <motion.div key={r.name + i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="flex items-center justify-between rounded-lg border bg-white px-3 py-2">
            <div className="flex items-center gap-3">
              <div className="h-7 w-7 grid place-items-center rounded-md bg-gray-100 font-semibold">{i + 1}º</div>
              <div className="font-medium">{r.name}</div>
            </div>
            <div className="text-sm text-muted-foreground">{fmt(r.xp)} XP • {r.totalMinutes} min</div>
          </motion.div>
        ))}

        <div className="text-xs text-muted-foreground mt-3">
          Sua posição é estimada conforme XP total.
        </div>
      </CardContent>
    </Card>
  );
}

