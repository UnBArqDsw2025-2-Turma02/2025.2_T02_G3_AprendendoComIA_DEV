'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy, Crown, Users, Swords, PartyPopper, Flame, HandClap, Muscle, Laugh,
  Rocket, Shield, Sparkles, Search, Plus, Send, Loader2
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

type LeaderUser = {
  id: string;
  name: string;
  team?: string;
  xp: number;         // total XP
  minutes: number;    // total study minutes
  streak: number;     // current daily streak (days)
  reactions: Record<string, number>; // emoji -> count
};

type Group = {
  id: string;
  name: string;
  members: number;
  open: boolean; // open to join
};

type Goal = {
  id: string;
  title: string;
  target: number;  // minutes, count, etc.
  unit: 'min'|'h'|'count'|'days';
  progress: number;
  desc?: string;
  icon?: 'Rocket'|'Flame'|'Shield'|'Sparkles';
};

const EMOJIS = [
  { key: 'clap', label: '👏', Icon: HandClap },
  { key: 'fire', label: '🔥', Icon: Flame },
  { key: 'flex', label: '💪', Icon: Muscle },
  { key: 'lol',  label: '😂', Icon: Laugh },
];

const LS = {
  goals: 'acm_goals_v1',
  groups: 'acm_groups_v1',
  me: 'acm_me_v1',
  leaders: 'acm_leaderboard_v1',
};

const defaultGoals: Goal[] = [
  { id: 'g1', title: 'Ficar ativo por 7 dias',      target: 7, unit: 'days',  progress: 2, desc: 'Entre todos os dias nesta semana.', icon: 'Shield' },
  { id: 'g2', title: '60 min no Tutor IA',          target: 60, unit: 'min',   progress: 15, desc: 'Tempo total em conversas.', icon: 'Rocket' },
  { id: 'g3', title: '2 horas em atividades',       target: 120, unit: 'min',  progress: 35, desc: 'Tarefas e exercícios.', icon: 'Flame' },
  { id: 'g4', title: '30 novas palavras',           target: 30, unit: 'count', progress: 8,  desc: 'Adicione ao seu vocabulário.', icon: 'Sparkles' },
  { id: 'g5', title: '5 quizzes concluídos',        target: 5,  unit: 'count', progress: 1,  desc: 'Aperfeiçoe a gramática.' },
];

const defaultGroups: Group[] = [
  { id: 't1', name: 'Team Alpha', members: 18, open: true },
  { id: 't2', name: 'Grammar Ninjas', members: 12, open: true },
  { id: 't3', name: 'Pronunciation Pros', members: 9, open: false },
];

const defaultLeaders: LeaderUser[] = [
  { id: 'u1', name: 'Alice', team: 'Team Alpha', xp: 4820, minutes: 310, streak: 9, reactions: { clap: 10, fire: 8, flex: 4, lol: 2 } },
  { id: 'u2', name: 'Bruno', team: 'Grammar Ninjas', xp: 4210, minutes: 265, streak: 7, reactions: { clap: 6, fire: 9, flex: 3, lol: 1 } },
  { id: 'u3', name: 'Carla', team: 'Pronunciation Pros', xp: 3980, minutes: 248, streak: 8, reactions: { clap: 4, fire: 7, flex: 2, lol: 5 } },
  { id: 'u4', name: 'Diego', team: 'Team Alpha', xp: 3460, minutes: 210, streak: 4, reactions: { clap: 3, fire: 3, flex: 2, lol: 0 } },
  { id: 'u5', name: 'Eva', team: 'Grammar Ninjas', xp: 3220, minutes: 190, streak: 5, reactions: { clap: 2, fire: 1, flex: 1, lol: 0 } },
  { id: 'u6', name: 'Felipe', team: 'Team Alpha', xp: 2810, minutes: 175, streak: 3, reactions: { clap: 1, fire: 2, flex: 0, lol: 0 } },
  { id: 'u7', name: 'Gi', team: 'Pronunciation Pros', xp: 2600, minutes: 160, streak: 2, reactions: { clap: 0, fire: 1, flex: 0, lol: 1 } },
  { id: 'u8', name: 'Hugo', team: 'Team Alpha', xp: 2440, minutes: 150, streak: 2, reactions: { clap: 0, fire: 0, flex: 1, lol: 0 } },
  { id: 'u9', name: 'Iara', team: 'Grammar Ninjas', xp: 2200, minutes: 130, streak: 1, reactions: { clap: 0, fire: 0, flex: 0, lol: 0 } },
  { id: 'u10', name: 'João', team: 'Pronunciation Pros', xp: 2050, minutes: 120, streak: 1, reactions: { clap: 0, fire: 0, flex: 0, lol: 0 } },
];

const defaultMe: LeaderUser = {
  id: 'me',
  name: 'Você',
  team: 'Team Alpha',
  xp: 2785,
  minutes: 168,
  streak: 3,
  reactions: { clap: 2, fire: 2, flex: 1, lol: 0 },
};

function percent(p: number, t: number) { return Math.min(100, Math.round((p / Math.max(1, t)) * 100)); }

export default function GamificationPage() {
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [me, setMe] = useState<LeaderUser>(defaultMe);
  const [loading, setLoading] = useState(true);

  // UI states
  const [groupSearch, setGroupSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // ======= carregar dados (API -> localStorage -> defaults) =======
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [lb, gs, gl, mine] = await Promise.all([
          fetch('/api/gamification/leaderboard', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
          fetch('/api/gamification/groups', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
          fetch('/api/gamification/goals', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
          Promise.resolve(null),
        ]);

        if (!active) return;

        if (lb?.leaders) setLeaders(lb.leaders); else {
          const ls = loadLS<LeaderUser[]>(LS.leaders) ?? defaultLeaders;
          setLeaders(ls);
        }
        if (gs?.groups) setGroups(gs.groups); else {
          const ls = loadLS<Group[]>(LS.groups) ?? defaultGroups;
          setGroups(ls);
        }
        if (gl?.goals) setGoals(gl.goals); else {
          const ls = loadLS<Goal[]>(LS.goals) ?? defaultGoals;
          setGoals(ls);
        }

        const meLS = loadLS<LeaderUser>(LS.me) ?? defaultMe;
        setMe(meLS);

        setLoading(false);
      } catch {
        if (!active) return;
        setLeaders(loadLS<LeaderUser[]>(LS.leaders) ?? defaultLeaders);
        setGroups(loadLS<Group[]>(LS.groups) ?? defaultGroups);
        setGoals(loadLS<Goal[]>(LS.goals) ?? defaultGoals);
        setMe(loadLS<LeaderUser>(LS.me) ?? defaultMe);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  // salvar LS quando algo muda (fallback)
  useEffect(() => { saveLS(LS.leaders, leaders); }, [leaders]);
  useEffect(() => { saveLS(LS.groups, groups); }, [groups]);
  useEffect(() => { saveLS(LS.goals, goals); }, [goals]);
  useEffect(() => { saveLS(LS.me, me); }, [me]);

  // rank do usuário
  const myRank = useMemo(() => {
    const sorted = [...leaders].sort((a,b) => b.xp - a.xp);
    const idx = sorted.findIndex(u => u.id === me.id);
    return idx >= 0 ? idx + 1 : null;
  }, [leaders, me.id]);

  // filtrar grupos
  const visibleGroups = useMemo(() => {
    if (!groupSearch.trim()) return groups;
    const q = groupSearch.toLowerCase();
    return groups.filter(g => g.name.toLowerCase().includes(q));
  }, [groups, groupSearch]);

  // enviar reação (API -> optimistic UI)
  async function reactTo(userId: string, key: string) {
    setLeaders(prev => prev.map(u => u.id === userId ? {
      ...u, reactions: { ...u.reactions, [key]: (u.reactions[key] || 0) + 1 }
    } : u));

    try {
      const r = await fetch('/api/gamification/react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId, emoji: key }),
      });
      if (!r.ok) throw new Error('fail');
      toast.success('Reação enviada!');
    } catch {
      toast.info('Reação salva localmente (modo demo).');
    }
  }

  // entrar em grupo
  async function joinGroup(id: string) {
    const g = groups.find(x => x.id === id); if (!g) return;
    if (!g.open) { toast.error('Este grupo está fechado.'); return; }

    setMe(m => ({ ...m, team: g.name }));
    setGroups(prev => prev.map(gr => gr.id === id ? { ...gr, members: gr.members + 1 } : gr));

    try {
      await fetch('/api/gamification/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'join', groupId: id }),
      });
    } catch {/* no-op */}
    toast.success(`Você entrou no grupo ${g.name}!`);
  }

  // criar grupo
  async function createGroup() {
    const nm = newGroupName.trim();
    if (nm.length < 3) { toast.error('Nome muito curto.'); return; }
    const created: Group = { id: Math.random().toString(36).slice(2,9), name: nm, members: 1, open: true };
    setGroups(g => [created, ...g]);
    setMe(m => ({ ...m, team: nm }));
    setCreateOpen(false);
    setNewGroupName('');

    try {
      await fetch('/api/gamification/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'create', name: nm }),
      });
    } catch {/* no-op */}
    toast.success(`Grupo ${nm} criado!`);
  }

  // progresso das metas
  function bumpGoal(id: string, delta = 1) {
    setGoals(gs => gs.map(g => g.id === id ? { ...g, progress: Math.min(g.target, g.progress + delta) } : g));
  }

  // “zoeira light” do top 1
  const top1 = useMemo(() => [...leaders].sort((a,b)=>b.xp-a.xp)[0], [leaders]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] grid place-items-center">
        <div className="flex items-center gap-2 text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando gamificação...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-3 md:px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 grid place-items-center rounded-full bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 text-white shadow">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Gamificação</h1>
              <p className="text-sm text-muted-foreground">Compita, colabore e suba no ranking.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="secondary">Seu time: {me.team || 'sem grupo'}</Badge>
            {myRank && <Badge variant="secondary">Sua posição: #{myRank}</Badge>}
          </div>
        </div>

        <div className="grid grid-cols-12 gap-4 md:gap-6">
          {/* Leaderboard */}
          <div className="col-span-12 lg:col-span-7 space-y-4">
            <Card className="border-0 shadow bg-white/70 backdrop-blur-sm">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-yellow-500" />
                  Leaderboard (semanal)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TopThreeBanner leaders={leaders} />
                <Separator className="my-4" />
                <LeaderboardTable leaders={leaders} meId={me.id} onReact={reactTo} />
              </CardContent>
            </Card>

            {/* Banter do top1 */}
            {top1 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="relative"
              >
                <Card className="border-0 shadow bg-white">
                  <CardContent className="py-4 px-4 md:px-6">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 grid place-items-center rounded-full bg-yellow-100 text-yellow-700">
                        <Crown className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm">
                          <span className="font-semibold">{top1.name}</span> diz:
                          <span className="ml-2 italic text-gray-700">
                            “See you on the podium! Keep pushing 💪”
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-1">
                          (Mensagem amistosa gerada automaticamente para motivar — sem bullying ✅)
                        </div>
                      </div>
                      <PartyPopper className="h-5 w-5 text-indigo-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>

          {/* Grupos & Metas */}
          <div className="col-span-12 lg:col-span-5 space-y-4">
            {/* Grupos */}
            <Card className="border-0 shadow bg-white/70 backdrop-blur-sm">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-indigo-600" />
                  Grupos & Ligas
                </CardTitle>
                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Criar grupo</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Novo grupo</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                      <Input
                        placeholder="Nome do grupo"
                        value={newGroupName}
                        onChange={(e)=>setNewGroupName(e.target.value)}
                      />
                      <Button onClick={createGroup}>Criar</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                  <Input placeholder="Buscar grupo" className="pl-8" value={groupSearch} onChange={(e)=>setGroupSearch(e.target.value)} />
                </div>
                <div className="space-y-2 max-h-[280px] overflow-auto pr-1">
                  {visibleGroups.map(g => (
                    <div key={g.id} className="rounded border bg-white p-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium">{g.name}</div>
                        <div className="text-xs text-muted-foreground">{g.members} membros · {g.open ? 'Aberto' : 'Fechado'}</div>
                      </div>
                      {me.team === g.name ? (
                        <Badge variant="secondary">Seu grupo</Badge>
                      ) : (
                        <Button size="sm" variant="outline" onClick={()=>joinGroup(g.id)} disabled={!g.open}>
                          Entrar
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Metas / Missões */}
            <Card className="border-0 shadow bg-white/70 backdrop-blur-sm">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Swords className="h-5 w-5 text-rose-600" />
                  Metas da semana
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {goals.map(g => (
                  <div key={g.id} className="rounded border bg-white p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold flex items-center gap-2">
                          {g.icon === 'Rocket' && <Rocket className="h-4 w-4 text-indigo-600" />}
                          {g.icon === 'Flame' && <Flame className="h-4 w-4 text-rose-600" />}
                          {g.icon === 'Shield' && <Shield className="h-4 w-4 text-amber-600" />}
                          {g.icon === 'Sparkles' && <Sparkles className="h-4 w-4 text-purple-600" />}
                          {g.title}
                        </div>
                        {g.desc && <div className="text-xs text-muted-foreground">{g.desc}</div>}
                      </div>
                      <div className="text-xs font-medium">{g.progress}/{g.target} {g.unit}</div>
                    </div>
                    <div className="mt-2 w-full bg-gray-200 h-2 rounded">
                      <div
                        className="h-2 rounded bg-gradient-to-r from-emerald-400 via-blue-500 to-indigo-500"
                        style={{ width: `${percent(g.progress, g.target)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" onClick={()=>bumpGoal(g.id, g.unit==='min' ? 5 : 1)}>+ Progredir</Button>
                      <Button size="sm" variant="outline" onClick={()=>bumpGoal(g.id, Math.max(0, g.target - g.progress))}>Concluir</Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============ Subcomponentes ============ */

function TopThreeBanner({ leaders }: { leaders: LeaderUser[] }) {
  const top = [...leaders].sort((a,b)=>b.xp-a.xp).slice(0,3);
  if (top.length === 0) return null;

  return (
    <div className="grid grid-cols-3 gap-2 md:gap-4">
      {top.map((u, idx) => (
        <motion.div
          key={u.id}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: idx * 0.05 }}
          className={`rounded-lg border p-3 text-center ${idx===0 ? 'bg-yellow-50 border-yellow-200' : 'bg-white'}`}
        >
          <div className="flex items-center justify-center gap-1 mb-1">
            {idx === 0 ? <Crown className="h-4 w-4 text-yellow-500" /> : <Trophy className="h-4 w-4 text-indigo-600" />}
            <div className="text-xs text-muted-foreground">#{idx+1}</div>
          </div>
          <div className="font-semibold">{u.name}</div>
          <div className="text-xs text-muted-foreground">{u.team || '—'}</div>
          <div className="mt-1 text-sm">{u.xp} XP</div>
        </motion.div>
      ))}
    </div>
  );
}

function LeaderboardTable({ leaders, meId, onReact }:{
  leaders: LeaderUser[]; meId: string; onReact: (userId: string, key: string) => void;
}) {
  const sorted = [...leaders].sort((a,b)=>b.xp-a.xp);

  return (
    <div className="overflow-auto rounded border bg-white">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="text-left px-3 py-2">#</th>
            <th className="text-left px-3 py-2">Usuário</th>
            <th className="text-left px-3 py-2">Time</th>
            <th className="text-right px-3 py-2">XP</th>
            <th className="text-right px-3 py-2">Min</th>
            <th className="text-right px-3 py-2">Streak</th>
            <th className="text-left px-3 py-2">Reações</th>
            <th className="px-3 py-2">Enviar</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((u, idx) => {
            const isMe = u.id === meId;
            return (
              <tr key={u.id} className={`${isMe ? 'bg-indigo-50' : ''} border-t`}>
                <td className="px-3 py-2">#{idx+1}</td>
                <td className="px-3 py-2 font-medium">{u.name} {idx===0 && <span className="ml-1">👑</span>}</td>
                <td className="px-3 py-2">{u.team || '—'}</td>
                <td className="px-3 py-2 text-right">{u.xp}</td>
                <td className="px-3 py-2 text-right">{u.minutes}</td>
                <td className="px-3 py-2 text-right">{u.streak}d</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    {EMOJIS.map(({key, label}) => (
                      <span key={key} className="text-lg" title={key}>{label} <span className="text-xs text-gray-500">{u.reactions[key] || 0}</span></span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1">
                    {EMOJIS.map(({key, label}) => (
                      <button
                        key={key}
                        className="px-2 py-1 rounded border hover:bg-gray-50"
                        onClick={()=>onReact(u.id, key)}
                        disabled={isMe}
                        title={`Enviar ${label}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ===== LS helpers ===== */
function loadLS<T>(k: string): T | null {
  try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) as T : null; } catch { return null; }
}
function saveLS(k: string, v: any) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
}

