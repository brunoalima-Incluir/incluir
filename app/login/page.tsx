'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

function LearningSpaceIllustration() {
  return (
    <svg className="learning-illustration" viewBox="0 0 700 440" role="img" aria-labelledby="learning-title">
      <title id="learning-title">Sala de recursos multifuncionais com crianças usando tablet, comunicação alternativa e recursos de acessibilidade</title>
      <defs>
        <linearGradient id="roomWall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f7f1e5"/><stop offset="1" stopColor="#dce9e4"/></linearGradient>
        <linearGradient id="tableTop" x1="0" x2="1"><stop offset="0" stopColor="#e8c77f"/><stop offset="1" stopColor="#c99c55"/></linearGradient>
      </defs>
      <rect x="20" y="16" width="660" height="395" rx="28" fill="#dce8e7" opacity=".22"/>
      <rect x="48" y="28" width="604" height="350" rx="22" fill="url(#roomWall)"/>
      <rect x="77" y="55" width="150" height="142" rx="10" fill="#b7d5d2"/>
      <rect x="87" y="65" width="130" height="122" rx="5" fill="#eaf5f0"/>
      <path d="M152 65v122M87 126h130" stroke="#9abbb8" strokeWidth="5"/>
      <path d="M100 176c20-39 39-45 55-18 15-25 34-29 51-1" fill="none" stroke="#83aa91" strokeWidth="6" strokeLinecap="round"/>
      <rect x="250" y="56" width="175" height="88" rx="12" fill="#fffaf0"/>
      <text x="337" y="91" textAnchor="middle" fill="#244766" fontSize="17" fontWeight="700">CADA JEITO</text>
      <text x="337" y="115" textAnchor="middle" fill="#244766" fontSize="17" fontWeight="700">DE APRENDER</text>
      <path d="M291 126h91" stroke="#e2b85e" strokeWidth="5" strokeLinecap="round"/>
      <rect x="458" y="54" width="155" height="145" rx="12" fill="#fffaf0"/>
      <rect x="474" y="70" width="122" height="24" rx="7" fill="#23496b"/>
      <text x="535" y="87" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">ACESSIBILIDADE</text>
      <rect x="476" y="106" width="26" height="26" rx="7" fill="#e7bd62"/><path d="M484 119h10m-5-5v10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
      <rect x="511" y="106" width="26" height="26" rx="7" fill="#79a99b"/><path d="M518 119l5 5 8-10" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      <rect x="546" y="106" width="26" height="26" rx="7" fill="#8da7c0"/><circle cx="559" cy="119" r="7" fill="none" stroke="#fff" strokeWidth="2"/>
      <text x="535" y="157" textAnchor="middle" fill="#587080" fontSize="11">Respeito • autonomia</text>
      <text x="535" y="174" textAnchor="middle" fill="#587080" fontSize="11">• participação</text>
      <path d="M92 298h516l-34 34H126z" fill="url(#tableTop)"/>
      <path d="M151 331v52m398-52v52" stroke="#b88948" strokeWidth="12" strokeLinecap="round"/>
      <rect x="264" y="247" width="150" height="92" rx="13" fill="#183d5a" transform="rotate(-5 264 247)"/>
      <rect x="275" y="257" width="128" height="70" rx="7" fill="#e9f3f4" transform="rotate(-5 275 257)"/>
      <g transform="rotate(-5 339 292)">
        <rect x="285" y="266" width="24" height="20" rx="5" fill="#e8bd62"/><circle cx="297" cy="276" r="5" fill="#fff"/>
        <rect x="315" y="266" width="24" height="20" rx="5" fill="#78a99b"/><path d="M321 276h12" stroke="#fff" strokeWidth="2"/>
        <rect x="345" y="266" width="24" height="20" rx="5" fill="#8ea7c0"/><path d="M352 272h10m-10 7h10" stroke="#fff" strokeWidth="2"/>
        <rect x="375" y="266" width="20" height="20" rx="5" fill="#d58c76"/><circle cx="385" cy="276" r="5" fill="#fff"/>
        <rect x="285" y="293" width="24" height="20" rx="5" fill="#8ea7c0"/><path d="M291 303h12" stroke="#fff" strokeWidth="2"/>
        <rect x="315" y="293" width="24" height="20" rx="5" fill="#e8bd62"/><circle cx="327" cy="303" r="5" fill="#fff"/>
        <rect x="345" y="293" width="24" height="20" rx="5" fill="#d58c76"/><path d="M351 303h12" stroke="#fff" strokeWidth="2"/>
        <rect x="375" y="293" width="20" height="20" rx="5" fill="#78a99b"/><path d="M380 303h10" stroke="#fff" strokeWidth="2"/>
      </g>
      <rect x="105" y="249" width="112" height="77" rx="12" fill="#1c496c" transform="rotate(5 105 249)"/>
      <rect x="115" y="258" width="92" height="57" rx="7" fill="#eaf3f5" transform="rotate(5 115 258)"/>
      <path d="M139 285h43m-22-13v26" stroke="#6b9f99" strokeWidth="5" strokeLinecap="round"/>
      <path d="M218 239c-7-38 8-67 41-75 30-7 53 13 55 45l-2 38z" fill="#5c392f"/>
      <circle cx="264" cy="211" r="31" fill="#bd805e"/>
      <path d="M236 203c8-34 53-42 66-8-16-8-32-8-47 0-6 4-12 7-19 8z" fill="#3b2b2a"/>
      <path d="M220 245c19-18 69-20 91 0l17 54H205z" fill="#e5bd65"/>
      <path d="M244 250l-19 48m61-47 21 46" stroke="#bd805e" strokeWidth="13" strokeLinecap="round"/>
      <path d="M430 229c-3-34 13-58 42-60 29-2 48 19 45 48l-5 30z" fill="#3a2b27"/>
      <circle cx="472" cy="213" r="29" fill="#e0ad8d"/>
      <path d="M444 207c7-31 48-39 62-8-17-7-37-7-62 8z" fill="#3a2b27"/>
      <path d="M423 249c20-19 76-19 97 3l16 48H407z" fill="#78a99b"/>
      <path d="M437 253l-15 40m67-38 20 38" stroke="#e0ad8d" strokeWidth="12" strokeLinecap="round"/>
      <circle cx="471" cy="213" r="2.5" fill="#263d50"/><circle cx="487" cy="213" r="2.5" fill="#263d50"/>
      <path d="M474 226q8 7 15 0" stroke="#9a5f54" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <path d="M235 219q27 17 54 0" stroke="#e8d4b0" strokeWidth="5" fill="none"/>
      <rect x="563" y="223" width="48" height="61" rx="8" fill="#e7bd62"/>
      <path d="M572 241h30m-30 11h23m-23 11h27" stroke="#fffaf0" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="92" cy="220" r="18" fill="#e7bd62" opacity=".9"/><path d="M83 220h18m-9-9v18" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>
      <path d="M605 36l8-8 8 8-8 8z" fill="#e7bd62"/>
    </svg>
  );
}
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setErrorMessage('Não foi possível entrar. Confira o e-mail e a senha.');
        return;
      }

      const requestedPath = new URLSearchParams(window.location.search).get('next');
      const safePath = requestedPath?.startsWith('/') && !requestedPath.startsWith('//')
        ? requestedPath
        : '/';
      router.replace(safePath);
      router.refresh();
    } catch {
      setErrorMessage('Não foi possível conectar ao serviço de acesso. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page login-page-v2">
      <header className="login-v2-header">
        <Link className="login-v2-brand" href="/" aria-label="INCLUir">
          <img src="/incluir-simbolo.svg" alt="" />
          <span><strong>INCLUir</strong><small>GESTÃO DA EDUCAÇÃO ESPECIAL</small></span>
        </Link>
        <div className="login-v2-header-note"><span className="login-v2-status-dot"/> AMBIENTE DE TRABALHO INCLUSIVO</div>
      </header>

      <section className="login-v2-stage">
        <div className="login-v2-orbit login-v2-orbit-one"/>
        <div className="login-v2-orbit login-v2-orbit-two"/>
        <div className="login-v2-copy">
          <span className="login-v2-eyebrow">EDUCAÇÃO ESPECIAL · AEE · ENSINO COLABORATIVO</span>
          <h1>Incluir é criar caminhos para <em>cada pessoa aprender.</em></h1>
          <p>Planejamento, acompanhamento e colaboração em um só lugar — para transformar práticas inclusivas em ações cotidianas.</p>
          <div className="login-v2-pill-row"><span>Escuta</span><i/><span>Acessibilidade</span><i/><span>Participação</span></div>
          <div className="login-v2-visual">
            <img src="/sala-recursos-incluir.avif" alt="Sala de recursos com estudantes utilizando comunicação alternativa e tecnologia assistiva."/>
            <span className="login-v2-visual-caption">Diferentes formas de aprender. O mesmo direito de participar.</span>
          </div>
        </div>

        <aside className="login-v2-card">
          <div className="login-v2-card-mark"><img src="/incluir-simbolo.svg" alt=""/></div>
          <span className="login-v2-card-kicker">ACESSO À PLATAFORMA</span>
          <h2>Bem-vindo(a) de volta.</h2>
          <p className="login-v2-card-intro">Entre com suas credenciais para continuar seu trabalho.</p>
          <form onSubmit={handleSubmit} className="login-form login-v2-form">
            <label htmlFor="email">E-mail institucional ou cadastrado</label>
            <input id="email" type="email" autoComplete="username" placeholder="nome@escola.com" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <div className="password-label"><label htmlFor="password">Senha</label></div>
            <input id="password" type="password" autoComplete="current-password" placeholder="Digite sua senha" required value={password} onChange={(event) => setPassword(event.target.value)} />
            {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}
            <button type="submit" disabled={loading}>{loading ? 'Validando acesso...' : <>Acessar meu ambiente <span aria-hidden="true">↗</span></>}</button>
          </form>
          <div className="login-v2-secure"><span>✓</span><p>Acesso restrito a profissionais autorizados. Seus registros permanecem protegidos.</p></div>
          <div className="login-v2-help">Precisa de ajuda? Procure o administrador da plataforma.</div>
        </aside>
      </section>
      <footer className="login-v2-footer"><span>INCLUir · Gestão da Educação Especial</span><span>ACOLHER · PLANEJAR · COLABORAR</span><span>© 2026</span></footer>
    </main>
  );
}
