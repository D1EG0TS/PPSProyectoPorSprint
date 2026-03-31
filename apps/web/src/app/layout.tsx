import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';
import { ThemeInitializer } from './theme-init';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ExProof - Sistema de Gestión Empresarial',
  description: 'Sistema de gestión para Tecnología Electromecánica y Exproof',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeInitializer />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
