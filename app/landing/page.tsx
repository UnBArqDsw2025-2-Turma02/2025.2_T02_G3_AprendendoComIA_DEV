'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Brain, MessageCircle, BookOpen, Headphones, Zap, PlayCircle } from 'lucide-react';

type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export default function MarketingLandingPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ email: '', name: '', password: '', cefrLevel: 'A2' as CEFR });
  const searchParams = useSearchParams();
  const from = searchParams.get('from') ?? '/dashboard';

  const apiCall = async (endpoint: string, data: any) => {
    const res = await fetch(`/api/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('HTTP error');
    return res.json();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await apiCall('auth/login', loginForm);
      // redireciona e troca o link do localhost
      window.location.replace(`${window.location.origin}${from}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await apiCall('auth/register', registerForm);
      // já logado após registro -> vai pro destino
      window.location.replace(`${window.location.origin}${from}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        <motion.header initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="text-center mb-16">
          <motion.div className="flex items-center justify-center gap-3 mb-6" initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ delay: 0.2, duration: 0.5 }}>
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}>
              <Brain className="h-10 w-10 text-blue-600" />
            </motion.div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">AprendendoComIA</h1>
          </motion.div>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }} className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Aprenda inglês com <span className="font-semibold text-blue-600">IA personalizada</span>. Conversação inteligente, correção em tempo real, pronúncia perfeita e vocabulário eficiente.
          </motion.p>

          {/* CTAs: Começar & Ver Demo */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.6 }} className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Dialog>
              <DialogTrigger asChild>
                <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                  Começar Agora 🚀
                </Button>
              </DialogTrigger>
              <DialogContent>
                <Tabs defaultValue="register">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="register">Registrar</TabsTrigger>
                    <TabsTrigger value="login">Login</TabsTrigger>
                  </TabsList>

                  <TabsContent value="register">
                    <form onSubmit={handleRegister} className="space-y-4">
                      <DialogHeader>
                        <DialogTitle>Criar conta no AprendendoComIA</DialogTitle>
                        <DialogDescription>Comece sua jornada de aprendizado de inglês</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Nome completo</Label>
                          <Input value={registerForm.name} onChange={(e) => setRegisterForm(prev => ({...prev, name: e.target.value}))} placeholder="Seu nome" required />
                        </div>
                        <div>
                          <Label>Email</Label>
                          <Input type="email" value={registerForm.email} onChange={(e) => setRegisterForm(prev => ({...prev, email: e.target.value}))} placeholder="seu@email.com" required />
                        </div>
                        <div>
                          <Label>Senha</Label>
                          <Input type="password" value={registerForm.password} onChange={(e) => setRegisterForm(prev => ({...prev, password: e.target.value}))} placeholder="Mínimo 8 caracteres" minLength={8} required />
                        </div>
                        <div>
                          <Label>Seu nível de inglês atual</Label>
                          <Select value={registerForm.cefrLevel} onValueChange={(value) => setRegisterForm(prev => ({...prev, cefrLevel: value as CEFR}))}>
                            <SelectTrigger><SelectValue placeholder="Selecione seu nível" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="A1">A1 - Iniciante (Básico)</SelectItem>
                              <SelectItem value="A2">A2 - Elementar</SelectItem>
                              <SelectItem value="B1">B1 - Intermediário</SelectItem>
                              <SelectItem value="B2">B2 - Intermediário Alto</SelectItem>
                              <SelectItem value="C1">C1 - Avançado</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button type="submit" className="w-full" disabled={isLoading}>{isLoading ? 'Criando conta...' : 'Criar Conta Gratuita'}</Button>
                      </div>
                    </form>
                  </TabsContent>

                  <TabsContent value="login">
                    <form onSubmit={handleLogin} className="space-y-4">
                      <DialogHeader>
                        <DialogTitle>Entrar no AprendendoComIA</DialogTitle>
                        <DialogDescription>Continue de onde parou</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Email</Label>
                          <Input type="email" value={loginForm.email} onChange={(e) => setLoginForm(prev => ({...prev, email: e.target.value}))} placeholder="seu@email.com" required />
                        </div>
                        <div>
                          <Label>Senha</Label>
                          <Input type="password" value={loginForm.password} onChange={(e) => setLoginForm(prev => ({...prev, password: e.target.value}))} placeholder="Sua senha" required />
                        </div>
                        <Button type="submit" className="w-full" disabled={isLoading}>{isLoading ? 'Entrando...' : 'Entrar'}</Button>
                      </div>
                    </form>
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>

            {/* Botão que leva para a DEMO */}
            <Link href="/demo" prefetch className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="px-8 py-3 rounded-full font-semibold shadow-sm hover:shadow-md transition-all duration-300 flex items-center gap-2"
              >
                <PlayCircle className="h-5 w-5" />
                Ver Demo (sem cadastro)
              </Button>
            </Link>
          </motion.div>
        </motion.header>

        <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.8 }} className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">Como funciona o AprendendoComIA?</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
            {[
              { icon: MessageCircle, title: 'Conversação Guiada', description: 'Chat inteligente com correções em tempo real e exercícios personalizados', color: 'blue' },
              { icon: BookOpen, title: 'Correção de Escrita', description: 'Análise gramatical detalhada com sugestões e explicações claras', color: 'green' },
              { icon: Headphones, title: 'Prática de Pronúncia', description: 'Gravação e análise da sua pronúncia com dicas específicas', color: 'purple' },
              { icon: Zap, title: 'Vocabulário SRS', description: 'Sistema de revisão espaçada para memorização eficiente', color: 'orange' },
            ].map((feature, index) => (
              <motion.div key={feature.title} initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.0 + index * 0.1, duration: 0.6 }} whileHover={{ y: -10, scale: 1.02 }} className="group">
                <Card className="h-full border-0 shadow-lg hover:shadow-2xl transition-all duration-300 bg-white/70 backdrop-blur-sm">
                  <CardHeader className="text-center">
                    <motion.div whileHover={{ rotate: 360 }} transition={{ duration: 0.6 }} className={`${feature.color === 'blue' ? 'bg-blue-100' : feature.color === 'green' ? 'bg-green-100' : feature.color === 'purple' ? 'bg-purple-100' : 'bg-orange-100'} inline-flex h-12 w-12 items-center justify-center rounded-lg mx-auto mb-4`}>
                      <feature.icon className={`${feature.color === 'blue' ? 'text-blue-600' : feature.color === 'green' ? 'text-green-600' : feature.color === 'purple' ? 'text-purple-600' : 'text-orange-600'} h-6 w-6`} />
                    </motion.div>
                    <CardTitle className="text-lg font-semibold">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-center leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
}

