'use client';

import { FormEvent, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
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

      const requestedPath = searchParams.get('next');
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
    <main className="login-shell">
      <section className="login-card">
        <div className="login-brand">
          <span className="login-mark">I</span>
          <div><strong>INCLUir</strong><small>Gestão da Educação Especial</small></div>
        </div>
        <span className="eyebrow">AMBIENTE RESTRITO</span>
        <h1>Acesse sua plataforma</h1>
        <p className="login-description">Entre com seu e-mail e senha autorizados para continuar.</p>
        <form onSubmit={handleSubmit} className="login-form">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="password">Senha</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}
          <button type="submit" disabled={loading}>{loading ? 'Verificando...' : 'Entrar'}</button>
        </form>
        <p className="login-footnote">Acesso individual. Não compartilhe suas credenciais.</p>
      </section>
    </main>
  );
}
