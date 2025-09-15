'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Brain, ClipboardList, CheckCircle2, AlertTriangle, Sparkles, RefreshCcw } from 'lucide-react';

type CEFR = 'A1'|'A2'|'B1'|'B2'|'C1';

type Correction = { from: string; to: string; explanation: string };
type GradeResponse = {
  corrected: string;
  score: number; // 0..100
  corrections: Correction[];
  tips: string[];
};

type QuizQ = {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export default function TasksPage() {
  const [level, setLevel] = useState<CEFR>('A2');
  const [topic, setTopic] = useState<string>('Describe your routine on weekdays.');
  const topicsByLevel: Record<CEFR, string[]> = {
    A1: [
      'Introduce yourself to a new classmate.',
      'Describe your family in 3–5 sentences.',
      'Talk about your favorite food.',
    ],
    A2: [
      'Describe your routine on weekdays.',
      'Talk about a trip you took recently.',
      'Explain your hobbies and why you like them.',
    ],
    B1: [
      'Describe a challenge you overcame and what you learned.',
      'Compare two cities you know and give pros/cons.',
      'Explain how you stay motivated to study.',
    ],
    B2: [
      'Discuss the impact of technology on education.',
      'Argue for or against remote work and explain your view.',
      'Explain how you would prepare for a job interview.',
    ],
    C1: [
      'Debate the trade-offs of social media for society.',
      'Critically analyze an article you read recently.',
      'Discuss strategies for mastering complex skills.',
    ],
  };

  // texto do aluno
  const [text, setText] = useState('');
  const [grading, setGrading] = useState(false);
  const [result, setResult] = useState<GradeResponse | null>(null);

  // quiz
  const [quiz, setQuiz] = useState<QuizQ[]>([]);
  const [answers, setAnswers] = useState<Record<string, number | undefined>>({});
  const [showQuizResult, setShowQuizResult] = useState(false);

  // carrega quiz
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const r = await fetch('/api/tasks/quiz', { credentials: 'include' });
        if (!r.ok) throw new Error('quiz error');
        const data = await r.json();
        if (active && Array.isArray(data?.questions)) {
          setQuiz(data.questions);
        }
      } catch {
        // fallback em caso de erro já tratado pela rota
      }
    })();
    return () => { active = false; };
  }, []);

  function randomizeTopic(lv: CEFR) {
    const arr = topicsByLevel[lv];
    const idx = Math.floor(Math.random() * arr.length);
    setTopic(arr[idx]);
  }

  async function onCorrect() {
    if (!text.trim()) return;
    setGrading(true);
    setResult(null);
    try {
      const r = await fetch('/api/tasks/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ text, level }),
      });
      const data = await r.json();
      setResult(data as GradeResponse);
    } catch {
      setResult({
        corrected: text,
        score: 60,
        corrections: [],
        tips: ['Try again later.'],
      });
    } finally {
      setGrading(false);
    }
  }

  const scoreColor = useMemo(() => {
    const s = result?.score ?? 0;
    if (s >= 85) return 'text-emerald-600';
    if (s >= 70) return 'text-blue-600';
    if (s >= 50) return 'text-amber-600';
    return 'text-rose-600';
  }, [result?.score]);

  const wordDiff = useMemo(() => {
    // destaque simples por palavra: marca palavras diferentes
    if (!result) return null;
    const orig = text.split(/\s+/);
    const corr = result.corrected.split(/\s+/);
    const max = Math.max(orig.length, corr.length);
    const nodes: React.ReactNode[] = [];
    for (let i = 0; i < max; i++) {
      const o = orig[i] ?? '';
      const c = corr[i] ?? '';
      if (o === c) {
        nodes.push(<span key={`w${i}`} className="px-0.5">{c}</span>);
      } else {
        if (o) {
          nodes.push(
            <span key={`o${i}`} className="px-0.5 bg-rose-100 text-rose-700 line-through rounded">
              {o}
            </span>
          );
        }
        if (c) {
          nodes.push(
            <span key={`c${i}`} className="px-0.5 bg-emerald-100 text-emerald-700 font-medium rounded">
              {c}
            </span>
          );
        }
      }
      nodes.push(<span key={`sp${i}`}> </span>);
    }
    return nodes;
  }, [text, result]);

  function submitQuiz() {
    setShowQuizResult(true);
  }

  const quizScore = useMemo(() => {
    if (!showQuizResult) return 0;
    let s = 0;
    for (const q of quiz) {
      if (answers[q.id] === q.answerIndex) s += 1;
    }
    return s;
  }, [showQuizResult, answers, quiz]);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        {/* HEADER */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 grid place-items-center rounded-full bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 text-white shadow">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Tarefas do dia</h1>
              <p className="text-sm text-muted-foreground">Write, get instant feedback, and practice more.</p>
            </div>
          </div>
          <Badge variant="secondary" className="text-[12px]">Level: {level}</Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Writing Task */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-8 space-y-6"
          >
            <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-blue-600" />
                  Writing task
                </CardTitle>
                <div className="flex items-center gap-2">
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as CEFR)}
                    className="h-9 rounded-md border px-2 text-sm"
                  >
                    {(['A1','A2','B1','B2','C1'] as CEFR[]).map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <Button variant="outline" size="sm" onClick={() => randomizeTopic(level)}>
                    <RefreshCcw className="h-4 w-4 mr-1" /> Novo tema
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 rounded border bg-gradient-to-r from-blue-50 to-purple-50 text-sm">
                  <div className="font-medium">Tema:</div>
                  <div className="text-gray-700">{topic}</div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Seu texto</label>
                  <textarea
                    className="w-full h-44 rounded-md border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
                    placeholder="Escreva aqui em inglês..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{text.trim().split(/\s+/).filter(Boolean).length} words</span>
                    <span>{text.length} chars</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={onCorrect} disabled={grading || !text.trim()}>
                    {grading ? 'Analisando...' : 'Corrigir agora'}
                  </Button>
                  <Button variant="outline" onClick={() => { setText(''); setResult(null); }}>
                    Limpar
                  </Button>
                </div>

                {result && (
                  <>
                    <Separator className="my-2" />
                    <div className="grid md:grid-cols-2 gap-4">
                      <Card className="border bg-white">
                        <CardHeader>
                          <CardTitle className="text-base">Correções & versão sugerida</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="text-sm leading-7">{wordDiff}</div>

                          {result.corrections.length > 0 ? (
                            <div className="space-y-2">
                              <div className="text-sm font-medium">Explicações</div>
                              <ul className="text-sm list-disc pl-5 space-y-1">
                                {result.corrections.map((c, idx) => (
                                  <li key={idx}>
                                    <span className="text-rose-700 line-through">{c.from}</span>{' '}
                                    → <span className="text-emerald-700 font-medium">{c.to}</span>{' '}
                                    — <span className="text-gray-700">{c.explanation}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : (
                            <div className="text-sm text-muted-foreground">No explicit corrections found.</div>
                          )}
                        </CardContent>
                      </Card>

                      <Card className="border bg-white">
                        <CardHeader>
                          <CardTitle className="text-base">Resumo & dicas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className={`text-2xl font-bold ${scoreColor}`}>
                            {result.score}% score
                          </div>
                          <div className="w-full bg-gray-200 h-2 rounded">
                            <div
                              className="h-2 rounded bg-gradient-to-r from-emerald-400 via-blue-500 to-indigo-500"
                              style={{ width: `${Math.max(0, Math.min(100, result.score))}%` }}
                            />
                          </div>
                          <div className="space-y-2">
                            {result.tips.map((t, i) => (
                              <div key={i} className="text-sm flex gap-2">
                                <Sparkles className="h-4 w-4 mt-0.5 text-indigo-600" />
                                <span>{t}</span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Extra: Vocab quick-add */}
            <Card className="border-0 shadow bg-white/70 backdrop-blur-sm">
              <CardHeader><CardTitle>Adicionar vocabulário (rápido)</CardTitle></CardHeader>
              <CardContent className="flex gap-2">
                <Input placeholder="Nova palavra/frase (inglês)" />
                <Button variant="outline">Salvar</Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* RIGHT: Quick Quiz */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="lg:col-span-4 space-y-6"
          >
            <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Quick Quiz
                </CardTitle>
                <Badge variant="secondary">{quiz.length} questões</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                {quiz.map((q, qi) => (
                  <div key={q.id} className="rounded border bg-white p-3">
                    <div className="font-medium text-sm mb-2">{qi + 1}. {q.prompt}</div>
                    <div className="grid gap-2">
                      {q.options.map((opt, idx) => {
                        const picked = answers[q.id] === idx;
                        const correct = showQuizResult && idx === q.answerIndex;
                        const wrong = showQuizResult && picked && idx !== q.answerIndex;
                        return (
                          <button
                            key={idx}
                            onClick={() => setAnswers(a => ({ ...a, [q.id]: idx }))}
                            className={`text-left rounded border px-3 py-2 text-sm transition-colors
                              ${picked ? 'border-indigo-500' : 'border-gray-200 hover:border-gray-300'}
                              ${correct ? 'bg-emerald-50 border-emerald-400' : ''}
                              ${wrong ? 'bg-rose-50 border-rose-400' : ''}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {showQuizResult && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        {answers[q.id] === q.answerIndex ? '✓ Correct.' : '✗ Incorrect.'} {q.explanation}
                      </div>
                    )}
                  </div>
                ))}

                {!showQuizResult ? (
                  <Button className="w-full" onClick={submitQuiz} disabled={quiz.length === 0}>
                    Conferir respostas
                  </Button>
                ) : (
                  <div className="text-center">
                    <div className="text-sm">
                      Score: <span className="font-semibold">{quizScore}/{quiz.length}</span>
                    </div>
                    <Button variant="outline" className="mt-2" onClick={() => { setShowQuizResult(false); setAnswers({}); }}>
                      Refazer quiz
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border bg-white/70">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  Dica do dia
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-gray-700">
                Speak out loud while reading your text — it helps you catch awkward phrasing and practice pronunciation.
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

