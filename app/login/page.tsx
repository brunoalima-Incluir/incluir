'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setErrorMessage('Não foi possível entrar. Confira o usuário e a senha.');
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
    <main className="login-reference">
      <header className="login-reference-header">
        <div className="login-reference-government">
          <img className="login-reference-crest-image" src="https://www.apta.sp.gov.br/docman/identidade-visual/1885-brasao-governo-do-estado-de-sao-paulo/file" alt="Brasão de Armas oficial do Estado de São Paulo" />
          <div><strong>GOVERNO DO ESTADO<br/>DE SÃO PAULO</strong><span>Secretaria da Educação</span></div>
        </div>
        <div className="login-reference-school">
          <strong>URE Campinas Leste</strong>
          <b>E.E. Prof. Newton Silva Telles</b>
          <span><i>☎</i> (19) 3756-7281 <em/> <i>✉</i> e42614@educacao.sp.gov.br</span>
          <span><i>●</i> Rua José Paulino, 120 – Jardim Nova Europa – Campinas/SP</span>
        </div>
      </header>

      <section className="login-reference-stage">
        <div className="login-reference-hero">
          <div className="login-reference-brand">
            <div className="login-reference-wordmark">INCLU<span className="login-reference-puzzle"><i/><i/><i/><i/></span>ir</div>
            <strong>Gestão da Educação Especial</strong>
            <p>Planejar • Acompanhar • Incluir</p>
          </div>
          <div className="login-reference-room-label">SALA DE<br/>RECURSOS<br/>MULTIFUNCIONAL <span>♥</span></div>
          <div className="login-reference-callout">Juntos por uma<br/>escola mais inclusiva!</div>
          <div className="login-reference-slogan">Educação Especial:<br/>um direito de todos!</div>
        </div>

        <aside className="login-reference-panel">
          <div className="login-reference-card">
            <div className="login-reference-puzzle-large"><i/><i/><i/><i/></div>
            <div className="login-reference-card-brand">INCLUir</div>
            <h1>Plataforma de Gestão da<br/>Educação Especial</h1>
            <div className="login-reference-divider"/>
            <form onSubmit={handleSubmit} className="login-reference-form">
              <label className="login-reference-field"><span aria-hidden="true">♟</span><input aria-label="Usuário" type="email" autoComplete="username" placeholder="Usuário" required value={email} onChange={event => setEmail(event.target.value)}/></label>
              <label className="login-reference-field"><span aria-hidden="true">▣</span><input aria-label="Senha" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Senha" required value={password} onChange={event => setPassword(event.target.value)}/><button className="login-reference-eye" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? '◉' : '◉̸'}</button></label>
              {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}
              <button className="login-reference-submit" type="submit" disabled={loading}>{loading ? 'Validando acesso...' : '⇥  Acessar'}</button>
            </form>
            <div className="login-reference-forgot">❔ Esqueceu sua senha?</div>
            <div className="login-reference-accessibility" aria-label="Recursos de acessibilidade"><span>♿</span><span>◖</span><span>◉</span><span>♟</span><span>✚</span></div>
            <p className="login-reference-footer">Inclusão se constrói com parceria!</p>
          </div>
        </aside>
      </section>
    </main>
  );
}
