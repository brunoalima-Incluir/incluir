'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type ClassOption = { id: string; name: string; grade: string | null };
type Student = {
  id: string;
  class_id: string | null;
  full_name: string;
  registration_code: string | null;
  grade: string | null;
  eligibility_status: 'elegivel' | 'em_investigacao' | 'nao_informado';
  support_level: string | null;
  active: boolean;
};

const statusLabels: Record<Student['eligibility_status'], string> = {
  elegivel: 'Elegível',
  em_investigacao: 'Em investigação',
  nao_informado: 'Não informado',
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fullName, setFullName] = useState('');
  const [registrationCode, setRegistrationCode] = useState('');
  const [classId, setClassId] = useState('');
  const [grade, setGrade] = useState('');
  const [eligibilityStatus, setEligibilityStatus] = useState<Student['eligibility_status']>('em_investigacao');
  const [supportLevel, setSupportLevel] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const [studentResult, classResult] = await Promise.all([
      supabase.from('students').select('id, class_id, full_name, registration_code, grade, eligibility_status, support_level, active').eq('active', true).order('full_name', { ascending: true }),
      supabase.from('classes').select('id, name, grade').order('name'),
    ]);
    const { data, error: queryError } = studentResult;
    setClasses((classResult.data ?? []) as ClassOption[]);

    if (queryError) {
      setError('Não foi possível carregar os estudantes. Verifique sua conexão e tente novamente.');
      setStudents([]);
    } else {
      const studentRows = (data ?? []) as Student[];
      setStudents(studentRows);
      const { data: photoRecords } = await supabase.from('student_documents').select('student_id,file_path,created_at').eq('category','foto').order('created_at',{ascending:false});
      const nextPhotos: Record<string,string> = {};
      for (const photo of photoRecords ?? []) {
        if (nextPhotos[photo.student_id]) continue;
        const { data: signed } = await supabase.storage.from('student-files').createSignedUrl(photo.file_path, 3600);
        if (signed?.signedUrl) nextPhotos[photo.student_id] = signed.signedUrl;
      }
      setPhotoUrls(nextPhotos);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR');
    if (!term) return students;
    return students.filter((student) =>
      [student.full_name, student.registration_code ?? '', student.grade ?? '']
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(term),
    );
  }, [search, students]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (fullName.trim().length < 3) {
      setError('Informe o nome completo do estudante.');
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error: insertError } = await supabase.from('students').insert({
      full_name: fullName.trim(),
      registration_code: registrationCode.trim() || null,
      class_id: classId || null,
      grade: grade.trim() || null,
      eligibility_status: eligibilityStatus,
      support_level: supportLevel.trim() || null,
    });

    if (insertError) {
      setError('Não foi possível salvar o cadastro. Confira os dados e tente novamente.');
      setSaving(false);
      return;
    }

    setFullName('');
    setRegistrationCode('');
    setClassId('');
    setGrade('');
    setEligibilityStatus('em_investigacao');
    setSupportLevel('');
    setShowForm(false);
    setSuccess('Cadastro salvo com sucesso.');
    setSaving(false);
    await loadStudents();
  }

  return (
    <main className="students-page">
      <header className="students-topbar">
        <Link href="/" className="students-back">← Visão geral</Link>
        <span className="students-brand"><span className="students-brand-symbol" /> INCLUir</span>
      </header>

      <section className="students-heading">
        <div>
          <span className="students-eyebrow">GESTÃO DA EDUCAÇÃO ESPECIAL</span>
          <h1>Estudantes</h1>
          <p>Organize os cadastros e acompanhe as informações essenciais de cada estudante.</p>
        </div>
        <button className="students-primary-button" type="button" onClick={() => { setShowForm((value) => !value); setError(''); setSuccess(''); }}>
          {showForm ? 'Fechar formulário' : '+ Novo estudante'}
        </button>
      </section>

      <section className="students-summary">
        <div><span className="students-summary-label">Cadastros ativos</span><strong>{students.length}</strong></div>
        <div><span className="students-summary-label">Elegíveis</span><strong>{students.filter((student) => student.eligibility_status === 'elegivel').length}</strong></div>
        <div><span className="students-summary-label">Em investigação</span><strong>{students.filter((student) => student.eligibility_status === 'em_investigacao').length}</strong></div>
      </section>
      <section className="carometro-panel">
        <div className="students-list-heading"><div><span className="students-eyebrow">VISÃO RÁPIDA</span><h2>Carômetro dos estudantes</h2><p>Foto, identificação e situação de acompanhamento.</p></div></div>
        {students.length===0?<p className="carometro-empty">Os estudantes cadastrados aparecerão aqui.</p>:<div className="carometro-grid">{filteredStudents.map(student=><Link className="carometro-card" href={`/estudantes/${student.id}`} key={student.id}>{photoUrls[student.id]?<img src={photoUrls[student.id]} alt={`Foto de ${student.full_name}`}/>:<span className="carometro-avatar">{student.full_name.split(' ').filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</span>}<strong>{student.full_name}</strong><small>RA: {student.registration_code||'Não informado'}</small><small>{student.grade||'Ano/série não informado'}{classes.find(item=>item.id===student.class_id)?.name?' · '+classes.find(item=>item.id===student.class_id)?.name:''}</small><span className={`student-status student-status-${student.eligibility_status}`}>{statusLabels[student.eligibility_status]}</span></Link>)}</div>}
      </section>

      {showForm && (
        <form className="student-form" onSubmit={handleSubmit}>
          <div className="student-form-heading">
            <div><span className="students-eyebrow">NOVO REGISTRO</span><h2>Dados do estudante</h2></div>
            <span className="student-form-note">Campos com * são obrigatórios.</span>
          </div>
          <div className="student-form-grid">
            <label className="student-field student-field-wide">Nome completo *<input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Nome completo do estudante" required /></label>
            <label className="student-field">RA / Registro<input value={registrationCode} onChange={(event) => setRegistrationCode(event.target.value)} placeholder="Número de registro" /></label>
            <label className="student-field">Turma<select value={classId} onChange={(event) => setClassId(event.target.value)}><option value="">Não vinculada</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}{item.grade ? " · " + item.grade : ""}</option>)}</select></label>
            <label className="student-field">Ano / Série<input value={grade} onChange={(event) => setGrade(event.target.value)} placeholder="Ex.: 2º ano A" /></label>
            <label className="student-field">Situação de elegibilidade<select value={eligibilityStatus} onChange={(event) => setEligibilityStatus(event.target.value as Student['eligibility_status'])}><option value="em_investigacao">Em investigação</option><option value="elegivel">Elegível</option><option value="nao_informado">Não informado</option></select></label>
            <label className="student-field">Nível de apoio<input value={supportLevel} onChange={(event) => setSupportLevel(event.target.value)} placeholder="Ex.: Nível 1, 2 ou 3" /></label>
          </div>
          <div className="student-form-actions"><button className="students-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancelar</button><button className="students-primary-button" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar cadastro'}</button></div>
        </form>
      )}

      {error && <p className="students-alert students-alert-error" role="alert">{error}</p>}
      {success && <p className="students-alert students-alert-success" role="status">{success}</p>}

      <section className="students-list-panel">
        <div className="students-list-heading">
          <div><h2>Lista de estudantes</h2><p>{filteredStudents.length} registro(s) encontrado(s)</p></div>
          <input className="students-search" aria-label="Buscar estudante" placeholder="Buscar por nome, RA ou turma…" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {loading ? <div className="students-empty">Carregando cadastros…</div> : filteredStudents.length === 0 ? (
          <div className="students-empty"><span className="students-empty-icon">◎</span><strong>{search ? 'Nenhum resultado encontrado' : 'Ainda não há estudantes cadastrados'}</strong><p>{search ? 'Tente buscar por outro nome, RA ou turma.' : 'Comece criando um cadastro de demonstração com dados fictícios.'}</p></div>
        ) : (
          <div className="students-table-wrap">
            <table className="students-table">
              <thead><tr><th>Estudante</th><th>RA / Registro</th><th>Ano / Série</th><th>Turma</th><th>Elegibilidade</th><th>Nível de apoio</th></tr></thead>
              <tbody>{filteredStudents.map((student) => <tr key={student.id}><td><Link className="student-name-link" href={`/estudantes/${student.id}`}><strong>{student.full_name}</strong><span>Ver cadastro →</span></Link></td><td>{student.registration_code || '—'}</td><td>{student.grade || '—'}</td><td>{classes.find((item) => item.id === student.class_id)?.name || '—'}</td><td><span className={`student-status student-status-${student.eligibility_status}`}>{statusLabels[student.eligibility_status]}</span></td><td>{student.support_level || '—'}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      <p className="students-safety-note"><strong>Ambiente de desenvolvimento:</strong> utilize somente dados fictícios enquanto concluímos a configuração de segurança, documentos e permissões.</p>
      <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Desenvolvimento em etapas · 2026</span></footer>
    </main>
  );
}
