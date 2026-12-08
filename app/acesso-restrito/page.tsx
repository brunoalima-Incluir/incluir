'use client';

import { createClient } from '@/lib/supabase/client';

export default function RestrictedAccessPage() {
  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.replace('/login');
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f3f6f8', color: '#183247', fontFamily: 'Arial, sans-serif' }}>
      <section style={{ width: 'min(100%, 520px)', padding: 36, borderRadius: 20, background: '#fff', boxShadow: '0 12px 40px rgba(24,50,71,.10)', textAlign: 'center' }}>
        <div style={{ fontSize: 42, marginBottom: 12 }} aria-hidden="true">🔒</div>
        <p style={{ margin: '0 0 8px', fontWeight: 700, letterSpacing: 2, color: '#54758a' }}>INCLUir</p>
        <h1 style={{ margin: '0 0 12px', fontSize: 26 }}>Acesso restrito</h1>
        <p style={{ margin: '0 0 24px', lineHeight: 1.6, color: '#526575' }}>
          Neste momento, a plataforma está configurada para uso individual. Esta conta não está autorizada a acessar os registros.
        </p>
        <button onClick={signOut} style={{ border: 0, borderRadius: 10, padding: '12px 20px', background: '#173f59', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
          Sair desta conta
        </button>
      </section>
    </main>
  );
}
