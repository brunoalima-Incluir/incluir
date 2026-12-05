'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

function LearningSpaceIllustration() {
  return (
    <svg className="learning-illustration" viewBox="0 0 620 430" role="img" aria-labelledby="learning-title">
      <title id="learning-title">Ilustração de um espaço acolhedor de aprendizagem, com livros, materiais pedagógicos e formas coloridas</title>
      <defs>
        <linearGradient id="desk" x1="0" x2="1"><stop offset="0" stopColor="#e8c878"/><stop offset="1" stopColor="#d8ad55"/></linearGradient>
      </defs>
      <circle cx="310" cy="210" r="184" fill="#294b68" opacity=".55"/>
      <circle cx="310" cy="210" r="145" fill="#315775" opacity=".55"/>
      <path d="M104 332h414" stroke="#91a9b9" strokeWidth="3" strokeLinecap="round" opacity=".5"/>
      <rect x="145" y="95" width="128" height="174" rx="12" fill="#f3eee4"/>
      <path d="M161 119h96M161 132h72" stroke="#c7d3d7" strokeWidth="5" strokeLinecap="round"/>
      <rect x="161" y="151" width="25" height="91" rx="5" fill="#d8ad55"/>
      <rect x="191" y="166" width="24" height="76" rx="5" fill="#6da49a"/>
      <rect x="220" y="143" width="37" height="99" rx="5" fill="#7f98b2"/>
      <path d="M160 269h100" stroke="#d9e0e3" strokeWidth="5" strokeLinecap="round"/>
      <rect x="348" y="106" width="116" height="128" rx="12" fill="#f8f4eb"/>
      <rect x="365" y="125" width="82" height="13" rx="6" fill="#d8ad55"/>
      <rect x="365" y="150" width="58" height="13" rx="6" fill="#6da49a"/>
      <rect x="365" y="175" width="72" height="13" rx="6" fill="#8ea4bc"/>
      <path d="M400 235v27m-20 0h40" stroke="#d9e0e3" strokeWidth="6" strokeLinecap="round"/>
      <path d="M202 311h220l-24 25H226z" fill="url(#desk)"/>
      <path d="M235 336v44m155-44v44" stroke="#d8ad55" strokeWidth="9" strokeLinecap="round"/>
      <path d="M272 295c23-19 50-19 73 0v38c-23-18-50-18-73 0z" fill="#fffaf0"/>
      <path d="M345 295c23-19 50-19 73 0v38c-23-18-50-18-73 0z" fill="#e8e2d6"/>
      <path d="M345 295v38" stroke="#b5a994" strokeWidth="2"/>
      <path d="M293 308h35m-35 9h27m43-9h35m-35 9h27" stroke="#b6c5c4" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="310" cy="76" r="22" fill="#e5bd64"/>
      <path d="M310 98v35" stroke="#e5bd64" strokeWidth="5" strokeLinecap="round"/>
      <path d="M296 130h28" stroke="#e5bd64" strokeWidth="5" strokeLinecap="round"/>
      <rect x="93" y="285" width="52" height="47" rx="10" fill="#6da49a"/>
      <circle cx="119" cy="308" r="10" fill="#dcece5"/>
      <path d="M487 278c-19-30-17-57 5-82 20 27 21 54-5 82z" fill="#82aa91"/>
      <path d="M488 283c-2-30 7-48 22-58" stroke="#d4e0cf" strokeWidth="3" fill="none"/>
      <path d="M466 284h52l-7 43h-38z" fill="#d9ad72"/>
      <circle cx="500" cy="112" r="11" fill="#6da49a"/>
      <path d="M500 123v30m-12-16h24" stroke="#6da49a" strokeWidth="4" strokeLinecap="round"/>
      <path d="M118 91l12-12 12 12-12 12z" fill="#d9ad55"/>
      <circle cx="520" cy="190" r="8" fill="#e5bd64"/>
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
    <main className="login-page">
      <section className="login-story" aria-label="Apresentação do INCLUir">
        <div className="login-story-inner">
          <Link className="login-brand" href="/" aria-label="INCLUir - página inicial">
            <span className="brand-symbol" aria-hidden="true" />
            <span><strong>INCLUir</strong><small>GESTÃO DA EDUCAÇÃO ESPECIAL</small></span>
          </Link>
          <div className="story-copy">
            <span className="story-kicker"><i /> EDUCAÇÃO ESPECIAL EM REDE</span>
            <h1>Todo estudante tem um jeito único de <em>aprender.</em></h1>
            <p>Um espaço para planejar, registrar e acompanhar práticas que reconhecem potencialidades e constroem caminhos para a aprendizagem.</p>
          </div>
          <LearningSpaceIllustration />
          <div className="story-values">
            <span>Acolher</span><b>•</b><span>Reconhecer</span><b>•</b><span>Desenvolver</span>
          </div>
          <span className="story-foot">UM OLHAR ATENTO. MUITAS POSSIBILIDADES.</span>
        </div>
      </section>

      <section className="login-access">
        <div className="access-topline"><span>ÁREA DO PROFISSIONAL</span><span className="access-lock">● ACESSO PROTEGIDO</span></div>
        <div className="access-content">
          <div className="access-heading">
            <span className="access-overline">BEM-VINDO(A) AO INCLUir</span>
            <h2>Que bom ter você por aqui.</h2>
            <p>Entre para acessar seu ambiente de trabalho.</p>
          </div>
          <form onSubmit={handleSubmit} className="login-form">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" autoComplete="username" placeholder="seuemail@escola.com" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <div className="password-label"><label htmlFor="password">Senha</label></div>
            <input id="password" type="password" autoComplete="current-password" placeholder="Digite sua senha" required value={password} onChange={(event) => setPassword(event.target.value)} />
            {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}
            <button type="submit" disabled={loading}>{loading ? 'Verificando acesso...' : <>Entrar na plataforma <span aria-hidden="true">→</span></>}</button>
          </form>
          <div className="access-assistance"><span className="assistance-icon">i</span><p>Este ambiente é destinado a profissionais autorizados. Em caso de dificuldade de acesso, procure o administrador da plataforma.</p></div>
        </div>
        <footer className="access-footer"><span>INCLUir · Gestão da Educação Especial</span><span>© 2026</span></footer>
      </section>
    </main>
  );
}
