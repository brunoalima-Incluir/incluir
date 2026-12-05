import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'INCLUir | Gestão da Educação Especial',
  description: 'Plataforma de organização e acompanhamento da Educação Especial.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
