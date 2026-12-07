'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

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
      const safePath = requestedPath?.startsWith('/') && !requestedPath.startsWith('//') ? requestedPath : '/';
      router.replace(safePath);
      router.refresh();
    } catch {
      setErrorMessage('Não foi possível conectar ao serviço de acesso. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page login-page-v3">
      <header className="login-v3-header">
        <div className="login-v3-government">
          <span className="login-v3-sp-mark" aria-hidden="true">SP</span>
          <span><strong>GOVERNO DO ESTADO DE SÃO PAULO</strong><small>Secretaria da Educação</small></span>
        </div>
        <div className="login-v3-school"><small>URE Campinas Leste</small><strong>E.E. Prof. Newton Silva Telles</strong></div>
      </header>

      <section className="login-v3-main">
        <div className="login-v3-hero">
          <div className="login-v3-brand">
            <img src="/incluir-simbolo.svg" alt="" />
            <div><strong>INCLUir</strong><small>Gestão da Educação Especial</small></div>
          </div>
          <p className="login-v3-tagline">Planejar • Acompanhar • Incluir</p>
          <div className="login-v3-room">
            <img src="/sala-recursos-incluir.avif" alt="Sala de recursos com estudantes utilizando recursos de acessibilidade e tecnologia assistiva." />
          </div>
          <div className="login-v3-slogan">Educação Especial:<br />um direito de todos!</div>
        </div>

        <aside className="login-v3-panel">
          <div className="login-v3-welcome">Juntos por uma<br />escola mais inclusiva!</div>
          <div className="login-v3-card">
            <div className="login-v3-puzzle" aria-hidden="true"><span>✚</span><span>✚</span><span>✚</span><span>✚</span></div>
            <div className="login-v3-card-brand">INCLUir</div>
            <h1>Plataforma de Gestão da<br />Educação Especial</h1>
            <div className="login-v3-rule" />
            <form onSubmit={handleSubmit} className="login-form login-v3-form">
              <label className="login-v3-input"><span aria-hidden="true">●</span><input id="email" type="email" autoComplete="username" placeholder="Usuário" aria-label="Usuário" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
              <label className="login-v3-input"><span aria-hidden="true">▣</span><input id="password" type="password" autoComplete="current-password" placeholder="Senha" aria-label="Senha" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}
              <button type="submit" disabled={loading}>{loading ? 'Validando acesso...' : <>↪ &nbsp; Acessar</>}</button>
            </form>
            <div className="login-v3-accessibility" aria-label="Acessibilidade"><span>♿</span><span>◖</span><span>◉</span><span>♿</span><span>✚</span></div>
            <p className="login-v3-footer-message">Inclusão se constrói com parceria!</p>
          </div>
        </aside>
      </section>
    </main>
  );
}
