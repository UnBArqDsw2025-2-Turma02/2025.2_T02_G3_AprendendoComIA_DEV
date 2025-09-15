'use client';
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, MessageCircle, BookOpen, Headphones, Zap, Volume2, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

export default function DemoPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ email: '', name: '', password: '', cefrLevel: 'A2' });

  const api = async (path: string, data: any) => {
    const r = await fetch(`/api/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    if (!r.ok) throw new Error('Auth error');
    return r.json();
  };

  const onLogin = async (e: React.FormEvent) => { e.preventDefault(); setIsLoading(true); try { await api('auth/login', loginForm); } finally { setIsLoading(false); } };
  const onRegister = async (e: React.FormEvent) => { e.preventDefault(); setIsLoading(true); try { await api('auth/register', registerForm); } finally { setIsLoading(false); } };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-4 py-3">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-600" />
            <span className="font-medium">Demo - AprendendoComIA</span>
          </div>
          <div />
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>🎯 Demonstração Interativa</CardTitle>
              <CardDescription>Veja como funciona uma aula de inglês com IA em tempo real</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Simulated chat */}
                <div className="bg-gray-100 rounded-lg p-4 space-y-3">
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white rounded-lg p-3 max-w-xs">I go to school yesterday and meet my friends</div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-white rounded-lg p-3 max-w-xs border">
                      <p className="mb-3">Great! You're practicing past tense. Let me help you improve this sentence.</p>
                      <div className="p-3 bg-yellow-50 rounded border-l-4 border-yellow-400 text-sm">
                        <h4 className="font-medium mb-2">Correções:</h4>
                        <div className="mb-2">
                          <span className="bg-red-100 text-red-700 px-1 rounded line-through">I go</span>{' '}
                          → <span className="bg-green-100 text-green-700 px-1 rounded font-medium">I went</span>
                          <p className="text-xs mt-1 text-gray-600">Use past tense 'went' for yesterday</p>
                        </div>
                        <div className="mb-2">
                          <span className="bg-red-100 text-red-700 px-1 rounded line-through">meet</span>{' '}
                          → <span className="bg-green-100 text-green-700 px-1 rounded font-medium">met</span>
                          <p className="text-xs mt-1 text-gray-600">Past tense of 'meet' is 'met'</p>
                        </div>
                      </div>
                      <div className="mt-3 p-3 bg-blue-50 rounded">
                        <h4 className="font-medium text-sm mb-2">Exercício Rápido:</h4>
                        <p className="text-sm mb-2">Complete: "Yesterday I ___ to the store"</p>
                        <div className="grid grid-cols-2 gap-1">
                          <Button variant="outline" size="sm" className="text-xs">go</Button>
                          <Button variant="outline" size="sm" className="text-xs bg-green-100">went ✓</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mt-8">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">✍️ Correção de Escrita</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm">
                      <div className="bg-gray-50 p-3 rounded mb-3">
                        <p className="text-gray-600">Texto original:</p>
                        <p>"I have a difficult with english grammar"</p>
                      </div>
                      <div className="bg-green-50 p-3 rounded">
                        <p className="text-gray-600">Versão corrigida:</p>
                        <p>"I have <span className="bg-green-200">difficulty</span> with <span className="bg-green-200">English</span> grammar"</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">🎤 Análise de Pronúncia</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm">
                      <div className="space-y-2">
                        <p><strong>Frase:</strong> "The weather is beautiful"</p>
                        <p><strong>Sua pronúncia:</strong> "De weder is butiful"</p>
                        <div className="bg-blue-50 p-3 rounded">
                          <p className="font-medium">Dica:</p>
                          <p>Para 'th' em 'the', coloque a ponta da língua entre os dentes</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="text-lg">🎯 Flashcard SRS</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                      <h3 className="text-2xl font-bold mb-2">beautiful</h3>
                      <Badge variant="secondary">A2</Badge>
                      <p className="text-gray-600 mt-4">bonito/bonita</p>
                      <p className="text-sm italic mt-2">"The sunset is beautiful"</p>
                      <div className="flex justify-center gap-2 mt-4">
                        <Button variant="outline" size="sm">Errei</Button>
                        <Button variant="outline" size="sm">Difícil</Button>
                        <Button variant="outline" size="sm">Bom</Button>
                        <Button size="sm">Fácil</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
            <CardFooter>
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="w-full bg-gradient-to-r from-blue-600 to-purple-600">Criar Conta e Começar Agora! 🚀</Button>
                </DialogTrigger>
                <DialogContent>
                  <Tabs defaultValue="register">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="register">Registrar</TabsTrigger>
                      <TabsTrigger value="login">Login</TabsTrigger>
                    </TabsList>
                    <TabsContent value="register">
                      <form onSubmit={onRegister} className="space-y-4">
                        <DialogHeader>
                          <DialogTitle>Criar conta</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label>Nome</Label>
                            <Input value={registerForm.name} onChange={(e) => setRegisterForm((p) => ({ ...p, name: e.target.value }))} required />
                          </div>
                          <div>
                            <Label>Email</Label>
                            <Input type="email" value={registerForm.email} onChange={(e) => setRegisterForm((p) => ({ ...p, email: e.target.value }))} required />
                          </div>
                          <div>
                            <Label>Senha</Label>
                            <Input type="password" value={registerForm.password} onChange={(e) => setRegisterForm((p) => ({ ...p, password: e.target.value }))} required />
                          </div>
                          <div>
                            <Label>Nível de Inglês</Label>
                            <Select value={registerForm.cefrLevel} onValueChange={(v) => setRegisterForm((p) => ({ ...p, cefrLevel: v }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="A1">A1 - Iniciante</SelectItem>
                                <SelectItem value="A2">A2 - Básico</SelectItem>
                                <SelectItem value="B1">B1 - Intermediário</SelectItem>
                                <SelectItem value="B2">B2 - Intermediário Alto</SelectItem>
                                <SelectItem value="C1">C1 - Avançado</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <Button type="submit" className="w-full" disabled={isLoading}>{isLoading ? 'Criando...' : 'Criar Conta'}</Button>
                        </div>
                      </form>
                    </TabsContent>
                    <TabsContent value="login">
                      <form onSubmit={onLogin} className="space-y-4">
                        <DialogHeader>
                          <DialogTitle>Entrar</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label>Email</Label>
                            <Input type="email" value={loginForm.email} onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))} required />
                          </div>
                          <div>
                            <Label>Senha</Label>
                            <Input type="password" value={loginForm.password} onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))} required />
                          </div>
                          <Button type="submit" className="w-full" disabled={isLoading}>{isLoading ? 'Entrando...' : 'Entrar'}</Button>
                        </div>
                      </form>
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>
            </CardFooter>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}


