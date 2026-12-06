'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Staff = { id: string; full_name: string; role: string | null };
type Props = { documentId: string | null; documentType: string; onChange?: (people: Staff[]) => void; draft?: boolean };

export default function DocumentSigners({ documentId, documentType, onChange, draft = false }: Props) {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const supabase = useMemo(() => createClient(), []);

  const load = useCallback(async () => {
    setLoading(true);
    const [staffResult, signerResult] = await Promise.all([
      supabase.from('staff').select('id,full_name,role').eq('active', true).order('full_name'),
      documentId && !draft
        ? supabase.from('document_signers').select('staff_id,sort_order').eq('document_type', documentType).eq('document_id', documentId).order('sort_order')
        : Promise.resolve({ data: [], error: null })
    ]);
    if (staffResult.error || signerResult.error) setError('Não foi possível carregar os responsáveis.');
    const people = (staffResult.data ?? []) as Staff[];
    const ids = (signerResult.data ?? []).map((row: {staff_id:string}) => row.staff_id);
    setStaff(people);
    setSelected(ids);
    onChange?.(ids.map(id => people.find(person => person.id === id)).filter((person): person is Staff => Boolean(person)));
    setLoading(false);
  }, [documentId, documentType, onChange, supabase, draft]);

  useEffect(() => { void load(); }, [load]);

  function toggle(id: string) {
    setSelected(current => {
      const next = current.includes(id) ? current.filter(item => item !== id) : [...current, id];
      if (draft) onChange?.(next.map(item => staff.find(person => person.id === item)).filter((person): person is Staff => Boolean(person)));
      return next;
    });
  }

  async function save() {
    if (draft) { onChange?.(selected.map(id => staff.find(person => person.id === id)).filter((person): person is Staff => Boolean(person))); return; }
    if (!documentId) { setError('Salve o documento antes de definir os responsáveis.'); return; }
    setSaving(true); setError('');
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setError('Sua sessão expirou. Entre novamente.'); setSaving(false); return; }
    const { error: deleteError } = await supabase.from('document_signers').delete().eq('document_type', documentType).eq('document_id', documentId);
    if (deleteError) { setError('Não foi possível atualizar os responsáveis.'); setSaving(false); return; }
    if (selected.length) {
      const rows = selected.map((staff_id, sort_order) => ({ owner_id: auth.user!.id, document_type: documentType, document_id: documentId, staff_id, sort_order }));
      const { error: insertError } = await supabase.from('document_signers').insert(rows);
      if (insertError) { setError('Não foi possível salvar a seleção de responsáveis.'); setSaving(false); return; }
    }
    onChange?.(selected.map(id => staff.find(person => person.id === id)).filter((person): person is Staff => Boolean(person)));
    setSaving(false);
  }

  return <section className="document-signers">
    <div className="document-signers-heading"><div><span className="students-eyebrow">RESPONSABILIDADE DOCUMENTAL</span><h2>Quem assina este documento?</h2><p>Selecione os profissionais e a ordem em que aparecerão no campo de assinaturas do PDF.</p></div></div>
    {!documentId && !draft && <p className="document-signers-hint">Salve o documento primeiro para vincular os responsáveis.</p>}
    {loading ? <p>Carregando profissionais…</p> : staff.length ? <div className="document-signers-list">{staff.map(person => <label key={person.id} className="document-signer-option"><input type="checkbox" checked={selected.includes(person.id)} onChange={() => toggle(person.id)} disabled={!documentId && !draft} /><span><strong>{person.full_name}</strong><small>{person.role || 'Função não informada'}</small></span></label>)}</div> : <p>Nenhum profissional ativo cadastrado. Inclua a equipe em Configurações.</p>}
    <div className="document-signers-actions"><span>{selected.length} responsável(is) selecionado(s)</span>{!draft && <button type="button" className="students-secondary-button" onClick={save} disabled={saving || loading || !documentId}>{saving ? 'Salvando…' : 'Salvar responsáveis'}</button>}{draft && <span>Seleção aplicada a esta emissão.</span>}</div>
    {error && <p className="students-alert students-alert-error" role="alert">{error}</p>}
  </section>;
}
