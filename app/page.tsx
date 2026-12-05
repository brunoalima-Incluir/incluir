'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

const modules = [
  { icon: '◎', title: 'Estudantes', description: 'Cadastros, turmas e acompanhamento individual.', status: 'Estrutura inicial' },
  { icon: '↗', title: 'Ensino Colaborativo', description: 'Planejamentos, orientações, observações e ações conjuntas.', status: 'Estrutura inicial' },
  { icon: '▤', title: 'Estudos de Caso', description: 'Etapas, registros, responsáveis e pendências.', status: 'Estrutura inicial' },
  { icon: '✎', title: 'PAEE', description: 'Elaboração, revisão e acompanhamento dos planos.', status: 'Estrutura inicial' },
  { icon: '▦', title: 'PEI', description: 'Acompanhamento pedagógico por estudante e componente.', status: 'Estrutura inicial' },
  { icon: '◷', title: 'Relatórios', description: 'Registros semanais, históricos e ações realizadas.', status: 'Estrutura inicial' },
];

export default function Home() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  async function handleSignOut() {
    setIsSigningOut(true);
    setSignOutError('');
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSignOutError('Não foi possível encerrar a sessão. Tente novamente.');
      setIsSigningOut(false);
      return;
    }
    router.replace('/login');
    router.refresh();
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark" aria-hidden="true" /><div><strong>INCLUir</strong><small>Gestão da Educação Especial</small></div></div>
        <div className="nav-label">AMBIENTE DE TRABALHO</div>
        <Link className="nav-item active" href="/">⌂ <span>Visão geral</span></Link>
        <Link className="nav-item" href="/estudantes">◎ <span>Estudantes</span></Link>
        <a className="nav-item" href="#modulos">▦ <span>Módulos</span></a>
        <a className="nav-item" href="#registros">▤ <span>Registros</span></a>
        <a className="nav-item" href="#configuracoes">⚙ <span>Configurações</span></a>
        <div className="sidebar-note"><span className="note-dot"/> Ambiente de desenvolvimento<br/><small>Utilize somente dados fictícios.</small></div>
      </aside>
      <section className="content" id="inicio">
        <header className="topbar">
          <div><span className="eyebrow">ESPAÇO DO PROFESSOR ESPECIALIZADO</span><h1>Visão geral</h1></div>
          <div className="profile">
            <span className="avatar">BL</span>
            <span><strong>Professor Especializado</strong><small>Perfil de acesso inicial</small></span>
            <button className="logout-button" type="button" onClick={handleSignOut} disabled={isSigningOut}>
              {isSigningOut ? 'Saindo…' : 'Sair'} <span aria-hidden="true">↗</span>
            </button>
          </div>
        </header>
        {signOutError && <p className="logout-error" role="alert">{signOutError}</p>}
        <section className="welcome"><div><span className="eyebrow light">PLATAFORMA DE APOIO PEDAGÓGICO</span><h2>Organizar para incluir.<br/>Acompanhar para transformar.</h2><p>Um espaço integrado para registrar, acompanhar e dar visibilidade às ações da Educação Especial.</p></div><div className="welcome-symbol">I</div></section>
        <div className="section-heading" id="modulos"><div><span className="eyebrow">ACESSO RÁPIDO</span><h2>Módulos da plataforma</h2></div><span className="count">06 áreas planejadas</span></div>
        <div className="module-grid">{modules.map((item) => <article className="module-card" key={item.title}><div className="module-icon">{item.icon}</div><div className="module-copy"><h3>{item.title}</h3><p>{item.description}</p></div><div className="module-foot"><span className="status-dot"/>{item.status}<span className="arrow">↗</span></div></article>)}</div>
        <section className="notice" id="registros"><div className="notice-icon">i</div><div><strong>Ambiente em construção</strong><p>Esta é a primeira estrutura visual do INCLUir. Os módulos, cadastros e fluxos serão implementados por etapas. Nenhum dado real de estudante deve ser inserido nesta fase.</p></div></section>
        <footer>INCLUir · Gestão da Educação Especial <span>Desenvolvimento inicial · 2026</span></footer>
      </section>
    </main>
  );
}
