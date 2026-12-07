'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DocumentSigners from '@/components/DocumentSigners';
import InstitutionalPrintHeader from '@/components/InstitutionalPrintHeader';

type Student = { id: string; full_name: string; grade: string | null; registration_code: string | null; class_id: string | null };
type SchoolBrand = { name: string; code: string | null; address: string | null; phone: string | null; email: string | null; logoUrl: string | null };
type FormData = {
  interview_date: string;
  participants: string;
  family_context: string;
  development_history: string;
  health_information: string;
  communication_interaction: string;
  autonomy_daily_living: string;
  interests_preferences: string;
  school_history: string;
  family_expectations: string;
  other_information: string;
};
const emptyForm: FormData = {
  interview_date: '', participants: '', family_context: '', development_history: '',
  health_information: '', communication_interaction: '', autonomy_daily_living: '',
  interests_preferences: '', school_history: '', family_expectations: '', other_information: '',
};
const sections: { title: string; description: string; fields: { key: keyof FormData; label: string; placeholder: string; type?: 'select'; options?: string[] }[] }[] = [
  { title: '1. Contexto familiar e responsáveis', description: 'Registre somente as informações compartilhadas pela família ou responsáveis.', fields: [
    { key: 'participants', label: 'Participantes da entrevista', placeholder: 'Quem participou da conversa e qual o vínculo com o estudante?' },
    { key: 'family_context', label: 'Contexto familiar e rede de apoio', placeholder: 'Informações que a família considera importantes sobre a rotina, os responsáveis e a rede de apoio.' },
  ]},
  { title: '2. História do desenvolvimento', description: 'Registre relatos relevantes, sem fazer interpretações clínicas ou diagnósticos.', fields: [
    { key: 'development_history', label: 'Informações sobre o desenvolvimento', placeholder: 'Relatos da família sobre o desenvolvimento e experiências significativas, conforme informado.' },
    { key: 'health_information', label: 'Informações de saúde relevantes ao contexto escolar (opcional)', placeholder: 'Registre apenas o que a família desejar compartilhar e que tenha relação com os apoios na escola.' },
  ]},
  { title: '3. Comunicação, interação e autonomia', description: 'Considere os contextos e as formas de participação do estudante.', fields: [
    { key: 'communication_interaction', label: 'Comunicação e interação', placeholder: 'Selecione a forma predominante.', type: 'select', options: ['Comunicação oral','Gestos e expressões corporais','Expressões faciais e apontar','Comunicação alternativa e aumentativa (CAA)','Combina diferentes formas de comunicação','Comunicação ainda não identificada','Outra forma / requer observação'] },
    { key: 'autonomy_daily_living', label: 'Autonomia e vida diária', placeholder: 'Selecione a condição relatada pela família.', type: 'select', options: ['Realiza atividades cotidianas com autonomia','Realiza com apoio pontual','Necessita de apoio frequente','Necessita de apoio contínuo','Autonomia varia conforme a atividade','Ainda não há informações suficientes'] },
  ]},
  { title: '4. Interesses, rotina e trajetória escolar', description: 'Valorize preferências, potencialidades e experiências.', fields: [
    { key: 'interests_preferences', label: 'Interesses, preferências e atividades significativas', placeholder: 'Brincadeiras, assuntos, recursos, atividades e temas de interesse.' },
    { key: 'school_history', label: 'Trajetória e rotina escolar', placeholder: 'Experiências escolares anteriores, rotina, transições e situações relatadas pela família.' },
  ]},
  { title: '5. Expectativas e informações complementares', description: 'Registre as expectativas da família e os pontos que precisam ser acompanhados.', fields: [
    { key: 'family_expectations', label: 'Expectativas da família', placeholder: 'O que a família espera da escola e quais avanços considera importantes?' },
    { key: 'other_information', label: 'Outras informações relevantes', placeholder: 'Registre outros aspectos compartilhados que possam contribuir para o planejamento dos apoios.' },
  ]},
];

export default function AnamnesisPage() {
  const params = useParams<{ id: string }>();
  const [importId,setImportId] = useState<string|null>(null);
  const studentId = params.id;
  const [student, setStudent] = useState<Student | null>(null);
  const [schoolBrand, setSchoolBrand] = useState<SchoolBrand | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [selectedSigners, setSelectedSigners] = useState<{id:string;full_name:string;role:string|null}[]>([]);
  const [status, setStatus] = useState<'em_preenchimento' | 'concluida'>('em_preenchimento');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { data: studentData, error: studentError } = await supabase
      .from('students').select('id, full_name, grade, registration_code, class_id').eq('id', studentId).maybeSingle();
    if (studentError || !studentData) {
      setStudent(null);
      setError('Não foi possível localizar este estudante ou você não tem permissão para acessá-lo.');
      setLoading(false);
      return;
    }
    setStudent(studentData as Student);
    const [classResult, schoolsResult] = await Promise.all([
      studentData.class_id ? supabase.from('classes').select('school_id').eq('id', studentData.class_id).maybeSingle() : Promise.resolve({data:null,error:null}),
      supabase.from('schools').select('id,name,code,address,phone,email,logo_path').order('created_at', {ascending:true})
    ]);
    const schoolRows = schoolsResult.data ?? [];
    const linkedSchoolId = classResult.data?.school_id;
    const school = linkedSchoolId ? schoolRows.find(item => item.id === linkedSchoolId) : schoolRows.length === 1 ? schoolRows[0] : null;
    if (school) {
      let logoUrl: string | null = null;
      if (school.logo_path) {
        const { data: signedLogo } = await supabase.storage.from('student-files').createSignedUrl(school.logo_path, 3600);
        logoUrl = signedLogo?.signedUrl ?? null;
      }
      setSchoolBrand({ name: school.name, code: school.code, address: school.address, phone: school.phone, email: school.email, logoUrl });
    } else setSchoolBrand(null);
    const { data: record, error: recordError } = await supabase
      .from('anamnesis_records').select('*').eq('student_id', studentId).maybeSingle();
    const nextForm = { ...emptyForm };
    if (recordError) {
      setError('Não foi possível carregar a anamnese.');
    } else if (record) {
      setRecordId(record.id);
      (Object.keys(nextForm) as (keyof FormData)[]).forEach((key) => {
        nextForm[key] = record[key] ?? '';
      });
      setStatus(record.status);
    }
    if(importId){
      const {data:importRow}=await supabase.from('document_imports').select('target_instrument,suggested_fields').eq('id',importId).eq('student_id',studentId).maybeSingle();
      if(importRow?.target_instrument==='anamnese'){
        const suggestions=importRow.suggested_fields as {fields?:{key:string;value:string}[]};
        (suggestions.fields??[]).forEach(item=>{
          if(Object.prototype.hasOwnProperty.call(nextForm,item.key) && !nextForm[item.key as keyof FormData]?.trim()){
            nextForm[item.key as keyof FormData]=item.value;
          }
        });
        setMessage('Sugestões da IA carregadas nos campos vazios. Revise cada informação antes de salvar.');
      }
    }
    setForm(nextForm);
    setLoading(false);
  }, [studentId,importId]);

  useEffect(() => { setImportId(new URLSearchParams(window.location.search).get('importId')); }, []);
  useEffect(() => { void loadData(); }, [loadData]);

  function updateField(key: keyof FormData, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveRecord(nextStatus: 'em_preenchimento' | 'concluida') {
    setSaving(true);
    setError('');
    setMessage('');
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user || !student) {
      setError('Sua sessão não foi identificada. Entre novamente para salvar.');
      setSaving(false);
      return;
    }
    const { data: savedRecord, error: saveError } = await supabase.from('anamnesis_records').upsert({
      owner_id: authData.user.id,
      student_id: student.id,
      ...form,
      interview_date: form.interview_date || null,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'student_id' }).select('id').single();
    if (saveError) {
      setError('Não foi possível salvar a anamnese. Confira os dados e tente novamente.');
      setSaving(false);
      return;
    }
    setRecordId(savedRecord.id);
    if(importId){await supabase.from('document_imports').update({status:'aplicado',applied_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',importId);}
    setStatus(nextStatus);
    setMessage(nextStatus === 'concluida' ? 'Anamnese marcada como concluída.' : 'Rascunho salvo com sucesso.');
    setSaving(false);
  }

  function handlePrint() {
    if (!schoolBrand?.logoUrl) { setError('Para emitir a Anamnese com o padrão institucional, carregue o logotipo em Configurações → Dados Institucionais.'); return; }
    setError('');
    window.print();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveRecord('em_preenchimento');
  }

  return (
    <main className="students-page">
      <header className="students-topbar">
        <Link href={`/estudantes/${studentId}`} className="students-back">← Cadastro do estudante</Link>
        <span className="students-brand"><span className="students-brand-symbol" /> INCLUir</span>
      </header>
      {loading ? <section className="students-list-panel"><div className="students-empty">Carregando anamnese…</div></section> : student ? <>
        <section className="students-heading">
          <div><span className="students-eyebrow">ACOMPANHAMENTO INDIVIDUAL</span><h1>Anamnese</h1><p>{student.full_name} · {student.grade || 'Ano/série não informado'} · RA: {student.registration_code || 'Não informado'}</p></div>
          <div className="anamnesis-heading-actions"><span className={`student-status ${status === 'concluida' ? 'student-status-elegivel' : 'student-status-em_investigacao'}`}>{status === 'concluida' ? 'Concluída' : 'Em preenchimento'}</span><button className="students-secondary-button print-action" type="button" onClick={handlePrint}>Gerar PDF / Imprimir</button></div>
        </section>
        <div className="anamnesis-intro"><strong>Registro de informações compartilhadas pela família</strong><p>A anamnese reúne relatos e informações para compreender o contexto do estudante e planejar apoios. Não é instrumento de diagnóstico. Preencha apenas o que foi informado; deixe em branco o que não foi perguntado ou não se aplica.</p></div>
        <article className="print-document" aria-label="Documento para impressão">
          <InstitutionalPrintHeader school={schoolBrand}/>
          <section className="print-student-identification">
            <h2>Identificação do estudante</h2>
            <p><strong>Estudante:</strong> {student.full_name}</p>
            <p><strong>Ano / Série:</strong> {student.grade || 'Não informado'} <strong>RA:</strong> {student.registration_code || 'Não informado'}</p>
            <p><strong>Data da entrevista:</strong> {form.interview_date ? new Date(`${form.interview_date}T12:00:00`).toLocaleDateString('pt-BR') : 'Não informada'}</p>
            <p><strong>Situação do registro:</strong> {status === 'concluida' ? 'Concluída' : 'Em preenchimento'}</p>
          </section>
          {sections.map((section) => {
            const filledFields = section.fields.filter((field) => form[field.key].trim());
            if (!filledFields.length) return null;
            return <section className="print-anamnesis-section" key={section.title}>
              <h2>{section.title}</h2>
              {filledFields.map((field) => <div className="print-anamnesis-field" key={field.key}><h3>{field.label}</h3><p>{form[field.key]}</p></div>)}
            </section>;
          })}
          <p className="print-document-note">Documento de registro pedagógico. As informações apresentadas correspondem aos relatos registrados, sem finalidade diagnóstica.</p>
          <section className="print-signatures"><h2>Responsáveis e assinaturas</h2><div className="print-signature-grid">{selectedSigners.length ? selectedSigners.map(person=><div className="print-signature" key={person.id}><span className="print-signature-line"/><strong>{person.full_name}</strong><small>{person.role||'Profissional responsável'}</small></div>) : <p>Responsáveis não selecionados.</p>}</div></section>
          <footer className="print-document-footer"><span>INCLUir · Gestão da Educação Especial</span><span>Emitido em {new Date().toLocaleDateString('pt-BR')}</span></footer>
        </article>
        <form className="anamnesis-form" onSubmit={handleSubmit}>
          <section className="anamnesis-meta">
            <label className="student-field">Data da entrevista<input type="date" value={form.interview_date} onChange={(event) => updateField('interview_date', event.target.value)} /></label>
          </section>
          <DocumentSigners documentId={recordId} documentType="anamnese" onChange={setSelectedSigners}/>
          {sections.map((section) => <section className="anamnesis-section" key={section.title}>
            <div className="anamnesis-section-heading"><h2>{section.title}</h2><p>{section.description}</p></div>
            <div className="anamnesis-fields">{section.fields.map((field) => <label className="student-field" key={field.key}>{field.label}{field.type === 'select' ? <select value={form[field.key]} onChange={(event) => updateField(field.key, event.target.value)}><option value="">Selecione uma opção</option>{(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}</select> : <textarea rows={4} value={form[field.key]} onChange={(event) => updateField(field.key, event.target.value)} placeholder={field.placeholder} />}</label>)}</div>
          </section>)}
          <div className="anamnesis-actions"><button className="students-secondary-button" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar rascunho'}</button><button className="students-primary-button" type="button" disabled={saving} onClick={() => void saveRecord('concluida')}>{saving ? 'Salvando…' : 'Marcar como concluída'}</button></div>
        </form>
      </> : <section className="students-list-panel"><div className="students-empty"><strong>Estudante não encontrado</strong><Link href="/estudantes" className="students-back">Voltar à lista</Link></div></section>}
      {error && <p className="students-alert students-alert-error" role="alert">{error}</p>}
      {message && <p className="students-alert students-alert-success" role="status">{message}</p>}
      <p className="students-safety-note"><strong>Confidencialidade:</strong> registre somente informações necessárias ao planejamento educacional, respeitando a finalidade pedagógica e o acesso restrito ao cadastro.</p>
      <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Desenvolvimento em etapas · 2026</span></footer>
    </main>
  );
}
