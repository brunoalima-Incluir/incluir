'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

type DashboardStats = {
  students: number;
  eligible: number;
  underReview: number;
  anamneses: number;
  completedAnamneses: number;
};

const modules = [
  { icon: '◎', title: 'Estudantes', description: 'Cadastros, turmas, documentos e acompanhamento individual.', href: '/estudantes', label: 'Acessar estudantes' },
  { icon: '▤', title: 'Estudo de Caso', description: 'Organização de informações, barreiras, potencialidades e apoios.', href: '#em-breve', label: 'Em planejamento' },
  { icon: '✎', title: 'Anamnese', description: 'Registro de informações relevantes para o acompanhamento pedagógico.', href: '#anamnese', label: 'Acompanhar registros' },
  { icon: '▦', title: 'PAEE e PEI', description: 'Planejamento articulado e acompanhamento dos apoios pedagógicos.', href: '#em-breve', label: 'Em planejamento' },
  { icon: '↗', title: 'Ensino Colaborativo', description: 'Registros de observação, planejamento e ações conjuntas.', href: '#em-breve', label: 'Em planejamento' },
  { icon: '◷', title: 'Relatórios e PDFs', description: 'Documentos organizados para impressão, compartilhamento e arquivo.', href: '#documentos', label: 'Central de documentos' },
];

const emptyStats: DashboardStats = { students: 0, eligible: 0, underReview: 0, anamneses: 0, completedAnamneses: 0 };

export default function Home() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [stats, setStats] = useState<DashboardStats>(emptyStats);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoadingStats(true);
    setStatsError('');
    const supabase = createClient();
    const [studentsResult, eligibleResult, reviewResult, anamnesisResult, completedResult] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true),
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true).eq('eligibility_status', 'elegivel'),
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true).eq('eligibility_status', 'em_investigacao'),
      supabase.from('anamnesis_records').select('id', { count: 'exact', head: true }),
      supabase.from('anamnesis_records').select('id', { count: 'exact', head: true }).eq('status', 'concluida'),
    ]);

    const firstError = studentsResult.error || eligibleResult.error || reviewResult.error || anamnesisResult.error || completedResult.error;
    if (firstError) {
      setStatsError('Não foi possível carregar todos os indicadores. Confira as permissões e tente atualizar.');
    } else {
      setStats({
        students: studentsResult.count ?? 0,
        eligible: eligibleResult.count ?? 0,
        underReview: reviewResult.count ?? 0,
        anamneses: anamnesisResult.count ?? 0,
        completedAnamneses: completedResult.count ?? 0,
      });
    }
    setLoadingStats(false);
  }, []);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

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
        <Link className="nav-item active" href="/">⌂ <span>Dashboard</span></Link>
        <Link className="nav-item" href="/estudantes">◎ <span>Estudantes</span></Link>
        <a className="nav-item" href="#modulos">▦ <span>Módulos</span></a>
        <a className="nav-item" href="#indicadores">▤ <span>Indicadores</span></a>
        <a className="nav-item" href="#documentos">▧ <span>Documentos e PDFs</span></a>
        <div className="sidebar-note"><span className="note-dot"/> Ambiente de desenvolvimento<br/><small>Utilize somente dados fictícios.</small></div>
      </aside>
      <section className="content" id="inicio">
        <header className="topbar">
          <div><span className="eyebrow">ESPAÇO DO PROFESSOR ESPECIALIZADO</span><h1>Dashboard</h1></div>
          <div className="profile">
            <span className="avatar">BL</span>
            <span><strong>Professor Especializado</strong><small>Painel de acompanhamento</small></span>
            <button className="logout-button" type="button" onClick={handleSignOut} disabled={isSigningOut}>
              {isSigningOut ? 'Saindo…' : 'Sair'} <span aria-hidden="true">↗</span>
            </button>
          </div>
        </header>
        {signOutError && <p className="logout-error" role="alert">{signOutError}</p>}
        <section className="welcome"><div><span className="eyebrow light">PLATAFORMA DE APOIO PEDAGÓGICO</span><h2>Organizar para incluir.<br/>Acompanhar para transformar.</h2><p>Uma visão integrada dos estudantes, dos registros pedagógicos e das ações da Educação Especial.</p><div className="dashboard-welcome-actions"><Link href="/estudantes" className="dashboard-primary-link">Acessar estudantes <span>→</span></Link><a href="#modulos" className="dashboard-secondary-link">Ver módulos</a></div></div><div className="welcome-symbol" aria-hidden="true">I</div></section>

        <section className="dashboard-section" id="indicadores">
          <div className="dashboard-section-heading"><div><span className="eyebrow">ACOMPANHAMENTO</span><h2>Indicadores gerais</h2><p>Dados atualizados a partir dos registros da sua conta.</p></div><button className="dashboard-refresh" type="button" onClick={() => void loadDashboard()} disabled={loadingStats}>{loadingStats ? 'Atualizando…' : '↻ Atualizar'}</button></div>
          {statsError && <p className="dashboard-error" role="alert">{statsError}</p>}
          <div className="dashboard-stats-grid">
            <article className="dashboard-stat"><span className="dashboard-stat-icon">◎</span><span className="dashboard-stat-label">Estudantes ativos</span><strong>{loadingStats ? '—' : stats.students}</strong><small>Cadastros ativos</small></article>
            <article className="dashboard-stat"><span className="dashboard-stat-icon">✓</span><span className="dashboard-stat-label">Elegíveis</span><strong>{loadingStats ? '—' : stats.eligible}</strong><small>Com elegibilidade registrada</small></article>
            <article className="dashboard-stat"><span className="dashboard-stat-icon">◷</span><span className="dashboard-stat-label">Em investigação</span><strong>{loadingStats ? '—' : stats.underReview}</strong><small>Necessitam acompanhamento</small></article>
            <article className="dashboard-stat"><span className="dashboard-stat-icon">▤</span><span className="dashboard-stat-label">Anamneses concluídas</span><strong>{loadingStats ? '—' : stats.completedAnamneses}<small className="dashboard-stat-total"> / {loadingStats ? '—' : stats.anamneses} registros</small></strong><small>Registros finalizados</small></article>
          </div>
        </section>

        <div className="section-heading" id="modulos"><div><span className="eyebrow">ACESSO RÁPIDO</span><h2>Módulos da plataforma</h2></div><span className="count">Ambiente em implantação</span></div>
        <div className="module-grid">{modules.map((item) => <article className="module-card" key={item.title}><div className="module-icon">{item.icon}</div><div className="module-copy"><h3>{item.title}</h3><p>{item.description}</p></div><div className="module-foot"><Link href={item.href}>{item.label} <span className="arrow">↗</span></Link></div></article>)}</div>

        <section className="dashboard-document-panel" id="documentos"><div className="dashboard-document-icon">PDF</div><div><span className="eyebrow">DOCUMENTOS INSTITUCIONAIS</span><h2>Geração e impressão em PDF</h2><p>Os documentos do estudante, planos e relatórios terão opção de gerar PDF em formato A4, com cabeçalho institucional, identificação, data e paginação. A emissão ficará disponível no próprio documento e em uma central de relatórios.</p><span className="dashboard-planned-label">Funcionalidade prevista para a próxima etapa</span></div></section>

        <section className="dashboard-note" id="em-breve"><strong>Desenvolvimento por etapas</strong><p>Os indicadores exibem somente dados realmente registrados. Os módulos ainda em planejamento serão habilitados conforme seus formulários, regras de acesso e fluxos forem implementados.</p></section>
        <footer>INCLUir · Gestão da Educação Especial <span>Desenvolvimento em etapas · 2026</span></footer>
      </section>
    </main>
  );
}
