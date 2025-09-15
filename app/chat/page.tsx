'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Brain, Send, Plus, Search, Trash2, Edit3, Volume2, Mic, PanelLeft,
  Settings2, Loader2, Sparkles, MessageSquare, ChevronDown, Check, Copy
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
};

type Session = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
};

type TutorResponse = {
  reply?: string;
  content?: string; // fallback shape
  sessionId?: string;
};

const genId = () => Math.random().toString(36).slice(2, 10);

// ======= Acessibilidade prefs (guardadas em localStorage) =======
type Prefs = {
  highContrast: boolean;
  largeFont: boolean;
  librasAssist: boolean;
  voiceRate: number; // 0.5..1.5
};
const defaultPrefs: Prefs = { highContrast: false, largeFont: false, librasAssist: false, voiceRate: 1.0 };

// ======= Mock IA (se /api/tutor indisponível) =======
function localMockReply(prompt: string): string {
  // Regras simples p/ parecer tutor:
  const tips: string[] = [];
  let text = prompt;

  // capitalizar "i "
  text = text.replace(/\bi\b/g, 'I');
  // corrigir go passado básico
  if (/yesterday/i.test(prompt) && /\bgo\b/i.test(prompt)) {
    tips.push("Use past simple with 'yesterday': 'went' (not 'go').");
  }
  // pontuação final
  if (!/[.!?]"?$/.test(text.trim())) {
    text = text.trim() + '.';
  }

  const reply =
    `Nice message! Here are a few tips:\n` +
    (tips.length ? tips.map(t => `• ${t}`).join('\n') : '• Try to add details and examples to make it richer.') +
    `\n\nSuggested rephrase:\n“${text}”`;

  return reply;
}

// ======= Persistência local (fallback) =======
const LS_KEY = 'acm_chat_sessions_v1';

function loadLocalSessions(): Session[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr;
  } catch { return []; }
}
function saveLocalSessions(sessions: Session[]) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(sessions)); } catch {}
}

// ======= Página principal =======
export default function ChatPage() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<Prefs>(() => {
    if (typeof window === 'undefined') return defaultPrefs;
    try { return { ...defaultPrefs, ...(JSON.parse(localStorage.getItem('acm_prefs') || '{}')) }; } catch { return defaultPrefs; }
  });
  useEffect(() => { localStorage.setItem('acm_prefs', JSON.stringify(prefs)); }, [prefs]);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState(false);

  // sessão ativa
  const [currentId, setCurrentId] = useState<string | null>(null);
  const current = useMemo(() => sessions.find(s => s.id === currentId) || null, [sessions, currentId]);

  // input do chat
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // ===== Carregar sessões (API -> fallback local) =====
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // tenta API
        const r = await fetch('/api/chat/sessions', { credentials: 'include' });
        if (r.ok) {
          const data = await r.json();
          if (!Array.isArray(data)) throw new Error('shape');
          if (active) {
            setSessions(data);
            setCurrentId(data[0]?.id ?? null);
            setLoadingSessions(false);
            return;
          }
        }
      } catch {/* ignore */}
      // fallback local
      if (!active) return;
      const local = loadLocalSessions();
      if (local.length === 0) {
        const first: Session = {
          id: genId(),
          title: 'New chat',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [
            { id: genId(), role: 'assistant', content: welcomeMsg(), createdAt: Date.now() }
          ],
        };
        setSessions([first]);
        setCurrentId(first.id);
        saveLocalSessions([first]);
      } else {
        setSessions(local);
        setCurrentId(local[0]?.id ?? null);
      }
      setLoadingSessions(false);
    })();
    return () => { active = false; };
  }, []);

  // Auto-scroll ao final quando chega mensagem nova
  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [current?.messages.length, sending]);

  // ===== Utils =====
  function welcomeMsg() {
    return `Hello! I'm your AI Tutor 🤖
Tell me your goal (travel, interview, exam…) and your CEFR level (A1–C1). 
Tip: You can also click the microphone to dictate.`;
  }

  function filteredSessions() {
    if (!query.trim()) return sessions;
    const q = query.toLowerCase();
    return sessions.filter(s =>
      s.title.toLowerCase().includes(q) ||
      s.messages.some(m => m.content.toLowerCase().includes(q))
    );
  }

  function updateSession(patch: Partial<Session>) {
    if (!current) return;
    const next = sessions.map(s => s.id === current.id ? { ...s, ...patch } : s);
    setSessions(next);
    // tenta enviar para API; se falhar, salva local
    trySyncSessions(next);
  }

  async function trySyncSessions(next: Session[]) {
    // tenta PUT na API (best-effort); se falhar, cai localStorage
    try {
      const r = await fetch('/api/chat/sessions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(next),
      });
      if (!r.ok) throw new Error('sync fail');
    } catch {
      saveLocalSessions(next);
    }
  }

  function newChat() {
    const s: Session = {
      id: genId(),
      title: 'New chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [{ id: genId(), role: 'assistant', content: welcomeMsg(), createdAt: Date.now() }],
    };
    const next = [s, ...sessions];
    setSessions(next);
    setCurrentId(s.id);
    trySyncSessions(next);
  }

  function deleteChat(id: string) {
    const next = sessions.filter(s => s.id !== id);
    setSessions(next);
    if (currentId === id) setCurrentId(next[0]?.id ?? null);
    trySyncSessions(next);
  }

  function renameChat(id: string, title: string) {
    const next = sessions.map(s => s.id === id ? { ...s, title, updatedAt: Date.now() } : s);
    setSessions(next);
    trySyncSessions(next);
  }

  // ===== Enviar mensagem =====
  async function onSend() {
    const text = input.trim();
    if (!text || !current) return;

    setSending(true);
    setInput('');

    // adiciona mensagem do usuário
    const userMsg: Message = { id: genId(), role: 'user', content: text, createdAt: Date.now() };
    let next = sessions.map(s => s.id === current.id
      ? { ...s, messages: [...s.messages, userMsg], updatedAt: Date.now() }
      : s
    );
    setSessions(next);

    // tenta /api/tutor
    let replyText: string | undefined;
    try {
      const r = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          message: text,
          sessionId: current.id,
          settings: { levelHint: 'A2-B1' }
        }),
      });
      if (r.ok) {
        const data: TutorResponse = await r.json();
        replyText = (data.reply || data.content)?.toString();
      }
    } catch { /* ignore */ }

    // fallback local
    if (!replyText) replyText = localMockReply(text);

    const aiMsg: Message = { id: genId(), role: 'assistant', content: replyText, createdAt: Date.now() };
    next = sessions.map(s => s.id === current.id
      ? { ...s, messages: [...s.messages, aiMsg], updatedAt: Date.now() }
      : s
    );
    setSessions(next);
    trySyncSessions(next);
    setSending(false);

    // auto-rename: primeira msg do usuário define título
    if (current.title === 'New chat') {
      renameChat(current.id, text.slice(0, 36) + (text.length > 36 ? '…' : ''));
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') onSend();
  }

  // ===== Libras Helper =====
  const lastAssistant = current?.messages.slice().reverse().find(m => m.role === 'assistant')?.content ?? '';
  const librasChunks = useMemo(() => {
    if (!lastAssistant) return [];
    // “tradução” simplificada: dividir em frases curtas
    return lastAssistant
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean)
      .map((s, i) => ({ id: i, text: s.trim() }));
  }, [lastAssistant]);

  // ===== Fala (TTS) =====
  function speak(text: string) {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = prefs.voiceRate;
      speechSynthesis.cancel(); // interrompe o que estiver tocando
      speechSynthesis.speak(u);
    } catch { toast.error('Speech not supported in this browser.'); }
  }

  // ===== STT (voz para texto) opcional =====
  function startDictation() {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { toast.error('Reconhecimento de voz não suportado.'); return; }
    // @ts-ignore
    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev: any) => {
      const txt = ev.results?.[0]?.[0]?.transcript;
      if (txt) setInput(prev => (prev ? prev + ' ' : '') + txt);
    };
    rec.onerror = () => toast.error('Não foi possível iniciar o microfone.');
    rec.start();
  }

  // ===== Estilos de acessibilidade =====
  const rootClasses = [
    'min-h-[calc(100vh-64px)]',
    'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50',
    prefs.largeFont ? 'text-[17px] md:text-[18px]' : '',
    prefs.highContrast ? 'contrast-125 saturate-125' : '',
  ].join(' ');

  return (
    <div className={rootClasses}>
      <div className="container mx-auto px-2 md:px-4 py-4">
        <div className="grid grid-cols-12 gap-3 md:gap-5">
          {/* ========== SIDEBAR ========== */}
          <div className={`col-span-12 md:col-span-3 transition-all ${collapsed ? 'hidden md:block md:w-0' : ''}`}>
            <Card className="border-0 shadow bg-white/70 backdrop-blur-sm">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <div className="h-9 w-9 grid place-items-center rounded-full bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 text-white shadow">
                    <Brain className="h-5 w-5" />
                  </div>
                  Chats recentes
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" onClick={() => setCollapsed(true)} className="md:hidden">
                    <PanelLeft className="h-4 w-4" />
                  </Button>
                  <SettingsDialog prefs={prefs} setPrefs={setPrefs} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Button onClick={newChat} className="flex-1">
                    <Plus className="h-4 w-4 mr-1" /> Novo chat
                  </Button>
                </div>

                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                  <Input placeholder="Buscar conversa" className="pl-8" value={query} onChange={(e) => setQuery(e.target.value)} />
                </div>

                <Separator />

                {loadingSessions ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Carregando...
                  </div>
                ) : filteredSessions().length === 0 ? (
                  <div className="text-sm text-muted-foreground">Nenhuma conversa encontrada.</div>
                ) : (
                  <div className="space-y-2 max-h-[55vh] overflow-auto pr-1">
                    {filteredSessions().map((s) => {
                      const active = s.id === currentId;
                      return (
                        <div key={s.id}
                          className={`group rounded border p-2 cursor-pointer text-sm bg-white hover:shadow ${active ? 'border-indigo-500' : 'border-gray-200'}`}
                          onClick={() => { setCurrentId(s.id); setCollapsed(false); }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="font-medium truncate">{s.title || 'Untitled'}</div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                className="p-1 rounded hover:bg-gray-100"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const t = prompt('Renomear chat', s.title);
                                  if (t !== null) renameChat(s.id, t || 'Untitled');
                                }}
                                aria-label="Renomear"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                className="p-1 rounded hover:bg-gray-100 text-rose-600"
                                onClick={(e) => { e.stopPropagation(); deleteChat(s.id); }}
                                aria-label="Excluir"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(s.updatedAt).toLocaleString()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ========== CHAT ========== */}
          <div className={`col-span-12 md:col-span-9`}>
            <Card className="border-0 shadow bg-white/70 backdrop-blur-sm">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="md:hidden" onClick={() => setCollapsed(false)}>
                    <PanelLeft className="h-4 w-4" />
                  </Button>
                  <MessageSquare className="h-5 w-5 text-indigo-600" />
                  Chat com Tutor IA
                  <Badge variant="secondary" className="ml-2">Beta</Badge>
                </CardTitle>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => speak('Let’s practice. Tell me about your day in English!')}>
                    <Volume2 className="h-4 w-4 mr-1" /> Dizer dica
                  </Button>
                  <SettingsDialog prefs={prefs} setPrefs={setPrefs} small />
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {/* Lista de mensagens */}
                <div ref={listRef} className="h-[62vh] md:h-[64vh] overflow-auto px-3 md:px-5 py-4 space-y-3">
                  {!current ? (
                    <div className="text-center text-sm text-muted-foreground py-12">Selecione um chat à esquerda ou crie um novo.</div>
                  ) : current.messages.length === 0 ? (
                    <EmptyState />
                  ) : (
                    current.messages.map((m) => (
                      <ChatBubble key={m.id} msg={m} prefs={prefs} onSpeak={() => speak(m.content)} />
                    ))
                  )}
                  {sending && <TypingBubble />}
                </div>

                <Separator />

                {/* Composer */}
                <div className="p-3 md:p-4">
                  <div className="flex items-end gap-2">
                    <button
                      className="p-2 rounded md:hidden border hover:bg-gray-50"
                      title="Mostrar conversas"
                      onClick={() => setCollapsed(false)}
                    >
                      <PanelLeft className="h-4 w-4" />
                    </button>

                    <textarea
                      className="flex-1 min-h-[56px] max-h-[180px] rounded-md border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
                      placeholder="Escreva em inglês… (Ctrl/Cmd + Enter para enviar)"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={onKeyDown}
                    />
                    <div className="flex flex-col gap-2">
                      <Button variant="outline" size="icon" onClick={startDictation} title="Ditado por voz">
                        <Mic className="h-4 w-4" />
                      </Button>
                      <Button onClick={onSend} disabled={!input.trim() || sending} title="Enviar">
                        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <div>Tip: Keep answers short and clear. Ask for examples if needed.</div>
                    <div>Pressione <kbd className="px-1 py-0.5 border rounded bg-gray-50">Ctrl</kbd> + <kbd className="px-1 py-0.5 border rounded bg-gray-50">Enter</kbd> para enviar</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Painel LIBRAS (quando ativo) */}
        {prefs.librasAssist && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-4 right-4 w-[320px] max-w-[90vw] z-40"
          >
            <Card className="border-0 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  Assistente de LIBRAS (beta)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {librasChunks.length === 0 ? (
                  <div className="text-sm text-muted-foreground">As respostas do tutor aparecerão aqui segmentadas para facilitar sua interpretação em LIBRAS.</div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-auto pr-1">
                    {librasChunks.map((c) => (
                      <div key={c.id} className="rounded border bg-white p-2">
                        <div className="text-sm">{c.text}</div>
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          Sugestão: foque nas palavras-chave e expressões. (Recurso ilustrativo)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="text-[11px] text-muted-foreground">
                  Observação: este recurso é ilustrativo e não substitui intérprete profissional.
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}

/* ================== Subcomponentes ================== */

function EmptyState() {
  return (
    <div className="mx-auto max-w-lg text-center text-sm text-muted-foreground py-12">
      <div className="mb-3">
        <div className="h-12 w-12 mx-auto rounded-full grid place-items-center bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 text-white shadow">
          <Brain className="h-6 w-6" />
        </div>
      </div>
      <div className="font-medium text-gray-800 mb-1">Welcome!</div>
      <div>Tell me your goal and level (A1–C1). I can correct, simplify and provide examples.</div>
    </div>
  );
}

function ChatBubble({ msg, prefs, onSpeak }: { msg: Message; prefs: Prefs; onSpeak: () => void }) {
  const mine = msg.role === 'user';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[88%] md:max-w-[70%] rounded-lg border p-3 shadow-sm ${mine ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white'}`}>
        <div className="text-xs mb-1 opacity-80">{mine ? 'You' : 'Tutor'}</div>
        <div className="whitespace-pre-wrap leading-relaxed">
          {msg.content}
        </div>
        <div className="mt-2 flex items-center gap-1 opacity-80">
          {!mine && (
            <>
              <BubbleAction title="Ouvir" onClick={onSpeak}>
                <Volume2 className="h-3.5 w-3.5" />
              </BubbleAction>
              <BubbleAction title="Copiar" onClick={() => { navigator.clipboard.writeText(msg.content); toast.success('Copiado'); }}>
                <Copy className="h-3.5 w-3.5" />
              </BubbleAction>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function BubbleAction({ title, onClick, children }:{ title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      className="text-[11px] px-2 py-1 rounded hover:bg-black/5 flex items-center gap-1"
      title={title}
      onClick={onClick}
    >
      {children}<span>{title}</span>
    </button>
  );
}

function SettingsDialog({ prefs, setPrefs, small }:{
  prefs: Prefs; setPrefs: (p: Prefs) => void; small?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tmp, setTmp] = useState<Prefs>(prefs);
  useEffect(() => setTmp(prefs), [prefs, open]);

  function apply() { setPrefs(tmp); setOpen(false); }

  const TriggerBtn = (
    <Button variant={small ? 'outline' : 'default'} size={small ? 'sm' : 'default'} onClick={() => setOpen(true)}>
      <Settings2 className="h-4 w-4 mr-1" />
      Configurações
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{TriggerBtn}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Acessibilidade & Preferências</DialogTitle>
          <DialogDescription>Ajuste a experiência conforme sua necessidade.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <LabeledToggle
            checked={tmp.highContrast}
            onChange={(v) => setTmp({ ...tmp, highContrast: v })}
            label="Alto contraste"
            help="Aumenta contraste e saturação das cores."
          />
          <LabeledToggle
            checked={tmp.largeFont}
            onChange={(v) => setTmp({ ...tmp, largeFont: v })}
            label="Fonte grande"
            help="Amplia levemente o tamanho da fonte."
          />
          <LabeledToggle
            checked={tmp.librasAssist}
            onChange={(v) => setTmp({ ...tmp, librasAssist: v })}
            label="Assistente de LIBRAS (beta)"
            help="Mostra painel com frases segmentadas para facilitar interpretação em LIBRAS."
          />

          <div className="space-y-1">
            <div className="text-sm font-medium">Velocidade de voz (TTS)</div>
            <div className="text-xs text-muted-foreground">Afeta o botão “Dizer dica” e a leitura das respostas.</div>
            <div className="flex items-center gap-2 mt-1">
              <Button variant="outline" size="sm" onClick={() => setTmp({ ...tmp, voiceRate: Math.max(0.5, (tmp.voiceRate || 1) - 0.1) })}>-</Button>
              <div className="text-sm w-16 text-center">{(tmp.voiceRate || 1).toFixed(1)}x</div>
              <Button variant="outline" size="sm" onClick={() => setTmp({ ...tmp, voiceRate: Math.min(1.5, (tmp.voiceRate || 1) + 0.1) })}>+</Button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={apply}><Check className="h-4 w-4 mr-1" /> Aplicar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LabeledToggle({ checked, onChange, label, help }:{
  checked: boolean; onChange: (v: boolean) => void; label: string; help?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded border p-3 bg-white">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {help && <div className="text-xs text-muted-foreground">{help}</div>}
      </div>
      <button
        className={`h-6 w-10 rounded-full relative transition-colors ${checked ? 'bg-indigo-600' : 'bg-gray-300'}`}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
      >
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </button>
    </div>
  );
}

 
