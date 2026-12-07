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
  aeeSessions: number;
  collaborations: number;
  observations: number;
  resources: number;
  pendingRequests: number;
  caseStudies: number;
  completedCaseStudies: number;
  paeeRecords: number;
  completedPaee: number;
  peiRecords: number;
  completedPei: number;
};

const modules = [
  { icon: '◎', title: 'Estudantes', description: 'Cadastros, prontuários, documentos e acompanhamento individual.', href: '/estudantes', label: 'Acessar estudantes' },
  { icon: '▤', title: 'Estudo de Caso, PAEE e PEI', description: 'Instrumentos pedagógicos vinculados ao prontuário do estudante.', href: '/estudantes', label: 'Abrir prontuários' },
  { icon: '◷', title: 'AEE – Sala de Recursos', description: 'Atendimentos, frequência, objetivos, estratégias e evidências.', href: '/modulos/aee', label: 'Registrar atendimento' },
  { icon: '↗', title: 'Ensino Colaborativo', description: 'Planejamento conjunto, orientações e ações compartilhadas.', href: '/modulos/ensino-colaborativo', label: 'Registrar colaboração' },
  { icon: '⌕', title: 'Observação e Barreiras', description: 'Situações observadas, barreiras e possibilidades de apoio.', href: '/modulos/observacoes', label: 'Nova observação' },
  { icon: '▧', title: 'Biblioteca de Recursos', description: 'Atividades, jogos, recursos visuais e acessibilizações.', href: '/modulos/biblioteca', label: 'Acessar biblioteca' },
  { icon: '▦', title: 'Agenda e Atendimentos', description: 'Organização da rotina, reuniões e compromissos.', href: '/modulos/agenda', label: 'Abrir agenda' },
  { icon: '▤', title: 'Relatórios Semanais', description: 'Ações realizadas, pendências e encaminhamentos.', href: '/modulos/relatorios', label: 'Criar relatório' },
  { icon: '▣', title: 'Solicitações', description: 'Pedidos de apoio, encaminhamentos e devolutivas.', href: '/modulos/solicitacoes', label: 'Acompanhar solicitações' },
  { icon: '▧', title: 'Documentos e PDFs', description: 'Arquivos dos estudantes e emissão de documentos A4.', href: '/documentos', label: 'Abrir central' },
  { icon: '✦', title: 'INCLUir Inteligência', description: 'Importação de PDFs, leitura assistida por IA e sugestões para os instrumentos pedagógicos.', href: '/inteligencia', label: 'Analisar documentos' },
];

const emptyStats: DashboardStats = { students: 0, eligible: 0, underReview: 0, anamneses: 0, completedAnamneses: 0, aeeSessions: 0, collaborations: 0, observations: 0, resources: 0, pendingRequests: 0, caseStudies: 0, completedCaseStudies: 0, paeeRecords: 0, completedPaee: 0, peiRecords: 0, completedPei: 0 };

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
    const [studentsResult, eligibleResult, reviewResult, anamnesisResult, completedResult, aeeResult, collaborationResult, observationResult, resourceResult, requestResult, caseResult, completedCaseResult, paeeResult, completedPaeeResult, peiResult, completedPeiResult] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true),
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true).eq('eligibility_status', 'elegivel'),
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true).eq('eligibility_status', 'em_investigacao'),
      supabase.from('anamnesis_records').select('id', { count: 'exact', head: true }),
      supabase.from('anamnesis_records').select('id', { count: 'exact', head: true }).eq('status', 'concluida'),
      supabase.from('aee_sessions').select('id', { count: 'exact', head: true }),
      supabase.from('collaborations').select('id', { count: 'exact', head: true }),
      supabase.from('observation_records').select('id', { count: 'exact', head: true }),
      supabase.from('resource_library').select('id', { count: 'exact', head: true }),
      supabase.from('requests').select('id', { count: 'exact', head: true }).in('status', ['aberta','em_andamento','aguardando_retorno']),
      supabase.from('case_studies').select('id', { count: 'exact', head: true }),
      supabase.from('case_studies').select('id', { count: 'exact', head: true }).eq('status', 'concluido'),
      supabase.from('paee_records').select('id', { count: 'exact', head: true }),
      supabase.from('paee_records').select('id', { count: 'exact', head: true }).eq('status', 'concluido'),
      supabase.from('pei_records').select('id', { count: 'exact', head: true }),
      supabase.from('pei_records').select('id', { count: 'exact', head: true }).in('status', ['concluido', 'revisado']),
    ]);

    const firstError = studentsResult.error || eligibleResult.error || reviewResult.error || anamnesisResult.error || completedResult.error || aeeResult.error || collaborationResult.error || observationResult.error || resourceResult.error || requestResult.error || caseResult.error || completedCaseResult.error || paeeResult.error || completedPaeeResult.error || peiResult.error || completedPeiResult.error;
    if (firstError) {
      setStatsError('Não foi possível carregar todos os indicadores. Confira as permissões e tente atualizar.');
    } else {
      setStats({
        students: studentsResult.count ?? 0,
        eligible: eligibleResult.count ?? 0,
        underReview: reviewResult.count ?? 0,
        anamneses: anamnesisResult.count ?? 0,
        completedAnamneses: completedResult.count ?? 0,
        aeeSessions: aeeResult.count ?? 0,
        collaborations: collaborationResult.count ?? 0,
        observations: observationResult.count ?? 0,
        resources: resourceResult.count ?? 0,
        pendingRequests: requestResult.count ?? 0,
        caseStudies: caseResult.count ?? 0,
        completedCaseStudies: completedCaseResult.count ?? 0,
        paeeRecords: paeeResult.count ?? 0,
        completedPaee: completedPaeeResult.count ?? 0,
        peiRecords: peiResult.count ?? 0,
        completedPei: completedPeiResult.count ?? 0,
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
        <Link className="nav-item" href="/modulos/aee">◷ <span>AEE</span></Link>
        <Link className="nav-item" href="/modulos/ensino-colaborativo">↗ <span>Ensino Colaborativo</span></Link>
        <Link className="nav-item" href="/modulos/biblioteca">▧ <span>Biblioteca</span></Link>
        <Link className="nav-item" href="/modulos/agenda">◷ <span>Agenda</span></Link>
        <Link className="nav-item" href="/documentos">▣ <span>Documentos</span></Link>
        <Link className="nav-item" href="/inteligencia">✦ <span>INCLUir Inteligência</span></Link>
        <Link className="nav-item" href="/configuracoes">⚙ <span>Configurações</span></Link>
        <a className="nav-item" href="#indicadores">▤ <span>Indicadores</span></a>
        <a className="nav-item" href="#fluxo-documental">✓ <span>Fluxo documental</span></a>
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
            <article className="dashboard-stat"><span className="dashboard-stat-icon">◷</span><span className="dashboard-stat-label">Atendimentos AEE</span><strong>{loadingStats ? '—' : stats.aeeSessions}</strong><small>Registros de atendimento</small></article>
            <article className="dashboard-stat"><span className="dashboard-stat-icon">↗</span><span className="dashboard-stat-label">Ações colaborativas</span><strong>{loadingStats ? '—' : stats.collaborations}</strong><small>Planejamento e articulação</small></article>
            <article className="dashboard-stat"><span className="dashboard-stat-icon">⌕</span><span className="dashboard-stat-label">Observações</span><strong>{loadingStats ? '—' : stats.observations}</strong><small>Registros de barreiras e apoios</small></article>
            <article className="dashboard-stat"><span className="dashboard-stat-icon">▧</span><span className="dashboard-stat-label">Recursos na biblioteca</span><strong>{loadingStats ? '—' : stats.resources}</strong><small>Materiais cadastrados</small></article>
            <article className="dashboard-stat"><span className="dashboard-stat-icon">!</span><span className="dashboard-stat-label">Solicitações pendentes</span><strong>{loadingStats ? '—' : stats.pendingRequests}</strong><small>Em aberto ou em andamento</small></article>
          </div>
          <div className="dashboard-overview-grid">
            <article className="dashboard-overview-card">
              <div className="dashboard-overview-heading"><div><span className="eyebrow">DOCUMENTAÇÃO</span><h3>Anamneses concluídas</h3></div><strong>{loadingStats || stats.anamneses === 0 ? '—' : Math.round((stats.completedAnamneses / stats.anamneses) * 100) + '%'}</strong></div>
              <div className="dashboard-progress-track"><span style={{ width: loadingStats || stats.anamneses === 0 ? '0%' : Math.min(100, (stats.completedAnamneses / stats.anamneses) * 100) + '%' }} /></div>
              <p>{loadingStats ? 'Carregando registros…' : stats.anamneses === 0 ? 'Ainda não há anamneses registradas.' : stats.completedAnamneses + ' de ' + stats.anamneses + ' registros concluídos.'}</p>
              <Link href="/estudantes">Acompanhar prontuários <span>→</span></Link>
            </article>
            <article className="dashboard-overview-card">
              <div className="dashboard-overview-heading"><div><span className="eyebrow">ACOMPANHAMENTO</span><h3>Elegibilidade registrada</h3></div><strong>{loadingStats ? '—' : stats.eligible + stats.underReview}</strong></div>
              <div className="dashboard-status-split"><span style={{ width: loadingStats || stats.eligible + stats.underReview === 0 ? '0%' : (stats.eligible / (stats.eligible + stats.underReview)) * 100 + '%' }} /></div>
              <div className="dashboard-legend"><span><i className="legend-eligible" /> {loadingStats ? '—' : stats.eligible} elegíveis</span><span><i className="legend-review" /> {loadingStats ? '—' : stats.underReview} em investigação</span></div>
              <Link href="/estudantes">Ver estudantes <span>→</span></Link>
            </article>
            <article className="dashboard-overview-card dashboard-quick-actions">
              <div><span className="eyebrow">REGISTRO RÁPIDO</span><h3>O que deseja registrar?</h3></div>
              <Link href="/estudantes">＋ Cadastrar estudante</Link>
              <Link href="/estudantes#pendencias">✓ Pendências por estudante</Link>
              <Link href="/modulos/aee">＋ Atendimento AEE</Link>
              <Link href="/modulos/ensino-colaborativo">＋ Ação colaborativa</Link>
              <Link href="/modulos/observacoes">＋ Observação de barreira</Link>
            </article>
          </div>
        </section>

        <section className="dashboard-section" id="fluxo-documental">
          <div className="dashboard-section-heading"><div><span className="eyebrow">FLUXO DE ACOMPANHAMENTO</span><h2>Estudo de Caso, PAEE e PEI</h2><p>Visão de registros concluídos e itens que ainda precisam de continuidade.</p></div></div>
          <div className="dashboard-workflow-grid">
            <article className="dashboard-workflow-card"><div className="dashboard-workflow-top"><div><span className="eyebrow">ETAPA 1</span><h3>Estudo de Caso</h3></div><span className="dashboard-workflow-number">{loadingStats ? '—' : Math.max(0, stats.caseStudies - stats.completedCaseStudies)}</span></div><p>Registros em aberto</p><div className="dashboard-progress-track"><span className="workflow-case" style={{width: loadingStats || stats.caseStudies === 0 ? '0%' : Math.min(100, stats.completedCaseStudies / stats.caseStudies * 100) + '%'}} /></div><small>{loadingStats ? 'Carregando…' : stats.completedCaseStudies + ' de ' + stats.caseStudies + ' concluídos'}</small><Link href="/estudantes#pendencias">Acompanhar por estudante →</Link></article>
            <article className="dashboard-workflow-card"><div className="dashboard-workflow-top"><div><span className="eyebrow">ETAPA 2</span><h3>PAEE</h3></div><span className="dashboard-workflow-number">{loadingStats ? '—' : Math.max(0, stats.paeeRecords - stats.completedPaee)}</span></div><p>Registros não concluídos</p><div className="dashboard-progress-track"><span className="workflow-paee" style={{width: loadingStats || stats.paeeRecords === 0 ? '0%' : Math.min(100, stats.completedPaee / stats.paeeRecords * 100) + '%'}} /></div><small>{loadingStats ? 'Carregando…' : stats.completedPaee + ' de ' + stats.paeeRecords + ' concluídos'}</small><Link href="/estudantes#pendencias">Acompanhar por estudante →</Link></article>
            <article className="dashboard-workflow-card"><div className="dashboard-workflow-top"><div><span className="eyebrow">ETAPA 3</span><h3>PEI</h3></div><span className="dashboard-workflow-number">{loadingStats ? '—' : Math.max(0, stats.peiRecords - stats.completedPei)}</span></div><p>Pendentes ou em elaboração</p><div className="dashboard-progress-track"><span className="workflow-pei" style={{width: loadingStats || stats.peiRecords === 0 ? '0%' : Math.min(100, stats.completedPei / stats.peiRecords * 100) + '%'}} /></div><small>{loadingStats ? 'Carregando…' : stats.completedPei + ' de ' + stats.peiRecords + ' concluídos ou revisados'}</small><Link href="/estudantes#pendencias">Acompanhar por estudante →</Link></article>
          </div>
        </section>

        <div className="section-heading" id="modulos"><div><span className="eyebrow">ACESSO RÁPIDO</span><h2>Módulos da plataforma</h2></div><span className="count">Ambiente em implantação</span></div>
        <div className="module-grid">{modules.map((item) => <article className="module-card" key={item.title}><div className="module-icon">{item.icon}</div><div className="module-copy"><h3>{item.title}</h3><p>{item.description}</p></div><div className="module-foot"><Link href={item.href}>{item.label} <span className="arrow">↗</span></Link></div></article>)}</div>

        <section className="dashboard-document-panel" id="documentos"><div className="dashboard-document-icon">PDF</div><div><span className="eyebrow">DOCUMENTOS INSTITUCIONAIS</span><h2>Central de documentos e PDFs</h2><p>Acesse os arquivos vinculados aos prontuários e emita documentos pedagógicos em formato A4. Os formulários de Anamnese, Estudo de Caso, PAEE e PEI possuem opção de impressão e salvamento em PDF.</p><Link href="/documentos" className="dashboard-primary-link">Acessar central de documentos →</Link></div></section>

        <section className="dashboard-note" id="em-breve"><strong>Uso responsável dos registros</strong><p>Os indicadores exibem somente dados registrados. As informações são privadas por conta e devem ser objetivas, necessárias ao planejamento educacional e baseadas em observações ou relatos efetivamente compartilhados.</p></section>
        <footer>INCLUir · Gestão da Educação Especial <span>Desenvolvimento em etapas · 2026</span></footer>
      </section>
    </main>
  );
}
