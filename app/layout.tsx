import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import React from 'react';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: `${process.env.PROJECT_NAME || 'AprendendoComIA'} - Tutor de Inglês por IA`,
  description: 'Aprenda inglês com IA personalizada. Conversação, correção de escrita, pronúncia e vocabulário.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}


