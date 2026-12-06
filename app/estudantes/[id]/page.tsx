'use client';

import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DocumentSigners from '@/components/DocumentSigners';

type Student = { id: string; full_name: string; registration_code: string | null; grade: string | null; eligibility_status: string; diagnostic_hypothesis: string | null; support_level: string | null; class_id?: string | null };
type School = { id:string; name:string; code:string|null; address:string|null; phone:string|null; email:string|null; logo_path:string|null };
type DocumentRecord = { id: string; file_path: string; file_name: string; mime_type: string; file_size: number; category: string; created_at: string };
type TimelineRecord = { id: string; status?: string | null; interview_date?: string | null; created_at?: string | null; completed_at?: string | null; started_at?: string | null; stage?: string | null; version_label?: string | null; subject?: string | null; school_year?: string | null; term?: string | null; session_date?: string | null; attendance_status?: string | null; focus_area?: string | null; occurred_at?: string | null; activity_type?: string | null; description?: string | null; observed_at?: string | null; context?: string | null; reporting_period?: string | null; referral_date?: string | null; destination?: string | null };
type TimelineQueryResult = { data: TimelineRecord[] | null; error: { message: string } | null };
type TimelineDefinition = { index: number; type: string; href: string; date: (record: TimelineRecord) => string | null | undefined; title: (record: TimelineRecord) => string; detail: (record: TimelineRecord) => string; status: (record: TimelineRecord) => string };
const categories = [
  { value: 'foto', label: 'Foto do estudante' },
  { value: 'laudo', label: 'Laudo / documento de elegibilidade' },
  { value: 'relatorio', label: 'Relatório' },
  { value: 'boletim', label: 'Boletim' },
  { value: 'outro', label: 'Outro documento' },
];
const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

function makeDemoPdf(title: string, lines: string[]) {
  const clean = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '');
  const escape = (value: string) => clean(value).replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)');
  const textLines = [title, 'INCLUir - DOCUMENTO FICTICIO PARA DEMONSTRACAO', 'SEM VALIDADE CLINICA, ESCOLAR OU LEGAL', '', ...lines];
  const stream = textLines.slice(0, 38).map((line, index) => `BT /F1 ${index === 0 ? 16 : 10} Tf 50 ${790 - index * 19} Td (${escape(line)}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => { offsets.push(new TextEncoder().encode(pdf).length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

async function makeDemoAvatar() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" rx="48" fill="#e8f0ee"/><circle cx="320" cy="250" r="128" fill="#f2c9a5"/><path d="M192 248c0-112 56-170 132-170 86 0 139 65 124 177-31-39-77-60-129-60-45 0-89 19-127 53z" fill="#344b50"/><path d="M105 640c18-158 99-232 215-232s197 74 215 232" fill="#1e5960"/><circle cx="275" cy="260" r="10" fill="#263238"/><circle cx="365" cy="260" r="10" fill="#263238"/><path d="M286 318q34 25 68 0" fill="none" stroke="#9b5d50" stroke-width="9" stroke-linecap="round"/><text x="320" y="590" text-anchor="middle" font-family="Arial" font-size="24" fill="#fff">AVATAR FICTICIO</text></svg>`;
  const image = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    image.src = url;
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('Falha ao gerar avatar')); });
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 640;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas indisponivel');
    context.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Falha ao gerar PNG')), 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}

export default function StudentDetailsPage() {
  const params = useParams<{ id: string }>();
  const studentId = params.id;
  const [student, setStudent] = useState<Student | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState('outro');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [timeline, setTimeline] = useState<{id:string;type:string;date:string;title:string;detail:string;status:string;href:string}[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(true);
  const [timelineWarning, setTimelineWarning] = useState('');
  const [selectedSigners,setSelectedSigners] = useState<{id:string;full_name:string;role:string|null}[]>([]);

  const loadTimeline = useCallback(async () => {
    setTimelineLoading(true);
    setTimelineWarning('');
    const supabase = createClient();
    const results = await Promise.all([
      supabase.from('anamnesis_records').select('id,status,interview_date,created_at').eq('student_id', studentId),
      supabase.from('case_studies').select('id,status,stage,started_at,completed_at,created_at').eq('student_id', studentId),
      supabase.from('paee_records').select('id,status,version_label,created_at').eq('student_id', studentId),
      supabase.from('pei_records').select('id,status,subject,school_year,term,created_at').eq('student_id', studentId),
      supabase.from('aee_sessions').select('id,session_date,attendance_status,focus_area,created_at').eq('student_id', studentId),
      supabase.from('collaborations').select('id,occurred_at,activity_type,subject,description,created_at').eq('student_id', studentId),
      supabase.from('observation_records').select('id,observed_at,context,created_at').eq('student_id', studentId),
      supabase.from('circumstantial_reports').select('id,status,reporting_period,created_at').eq('student_id', studentId),
      supabase.from('referral_records').select('id,status,referral_date,destination,created_at').eq('student_id', studentId),
    ]);
    const definitions: TimelineDefinition[] = [
      {index:0,type:'Anamnese',href:'anamnese',date:(r)=>r.interview_date||r.created_at,title:()=> 'Registro de anamnese',detail:()=> 'Informações compartilhadas pela família',status:(r)=>r.status||'Registrada'},
      {index:1,type:'Estudo de Caso',href:'estudo-de-caso',date:(r)=>r.completed_at||r.started_at||r.created_at,title:(r)=>r.stage||'Estudo de Caso',detail:()=> 'Análise de barreiras, potencialidades e apoios',status:(r)=>r.status||'Registrado'},
      {index:2,type:'PAEE',href:'paee',date:(r)=>r.created_at,title:(r)=>r.version_label||'Plano de Atendimento Educacional Especializado',detail:()=> 'Planejamento do atendimento especializado',status:(r)=>r.status||'Registrado'},
      {index:3,type:'PEI',href:'pei',date:(r)=>r.created_at,title:(r)=>r.subject? `PEI · ${r.subject}`:'Plano Educacional Individualizado',detail:(r)=>[r.school_year,r.term].filter(Boolean).join(' · ')||'Planejamento curricular',status:(r)=>r.status||'Registrado'},
      {index:4,type:'AEE',href:'../../aee',date:(r)=>r.session_date||r.created_at,title:(r)=>r.focus_area||'Atendimento Educacional Especializado',detail:()=> 'Registro de sessão de AEE',status:(r)=>r.attendance_status||'Realizado'},
      {index:5,type:'Ensino Colaborativo',href:'../../colaborativo',date:(r)=>r.occurred_at||r.created_at,title:(r)=>r.activity_type||r.subject||'Registro de colaboração',detail:(r)=>r.description||r.subject||'Atuação colaborativa',status:()=> 'Registrado'},
      {index:6,type:'Observação',href:'../../observacoes',date:(r)=>r.observed_at||r.created_at,title:(r)=>r.context||'Observação pedagógica',detail:()=> 'Registro de observação',status:()=> 'Registrada'},
      {index:7,type:'Relatório Circunstanciado',href:'relatorio-circunstanciado',date:(r)=>r.created_at,title:(r)=>r.reporting_period||'Relatório Circunstanciado',detail:()=> 'Registro de acompanhamento pedagógico',status:(r)=>r.status||'Registrado'},
      {index:8,type:'Encaminhamento',href:'encaminhamento',date:(r)=>r.referral_date||r.created_at,title:(r)=>r.destination||'Encaminhamento',detail:()=> 'Articulação e providências solicitadas',status:(r)=>r.status||'Registrado'},
    ];
    const events: {id:string;type:string;date:string;title:string;detail:string;status:string;href:string}[] = [];
    let failed = false;
    (results as unknown as TimelineQueryResult[]).forEach((result, index) => {
      if (result.error) { failed = true; return; }
      const def = definitions[index];
      (result.data ?? []).forEach((record) => {
        const date = def.date(record);
        if (!date) return;
        events.push({id:record.id,type:def.type,date,title:def.title(record),detail:def.detail(record),status:def.status(record),href:`/estudantes/${studentId}/${def.href}`});
      });
    });
    events.sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime());
    setTimeline(events);
    if (failed) setTimelineWarning('Alguns registros não puderam ser consultados. A linha do tempo pode estar incompleta.');
    setTimelineLoading(false);
  }, [studentId]);

  useEffect(() => { void loadTimeline(); }, [loadTimeline]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const [studentResult, documentsResult] = await Promise.all([
      supabase.from('students').select('id, full_name, registration_code, grade, eligibility_status, diagnostic_hypothesis, support_level, class_id').eq('id', studentId).single(),
      supabase.from('student_documents').select('id, file_path, file_name, mime_type, file_size, category, created_at').eq('student_id', studentId).order('created_at', { ascending: false }),
    ]);
    if (studentResult.error || !studentResult.data) {
      setError('Não foi possível localizar este cadastro ou você não tem permissão para acessá-lo.');
      setStudent(null);
    } else {
      const currentStudent = studentResult.data as Student;
      setStudent(currentStudent);
      const [classResult, schoolsResult] = await Promise.all([
        currentStudent.class_id ? supabase.from('classes').select('school_id').eq('id', currentStudent.class_id).maybeSingle() : Promise.resolve({data:null,error:null}),
        supabase.from('schools').select('id,name,code,address,phone,email,logo_path').order('created_at', {ascending:true}),
      ]);
      const linkedSchoolId = classResult.data?.school_id;
      const schoolRows = (schoolsResult.data ?? []) as School[];
      const selectedSchool = linkedSchoolId
        ? schoolRows.find(item => item.id === linkedSchoolId) ?? null
        : schoolRows.length === 1 ? schoolRows[0] : null;
      setSchool(selectedSchool);
      if (selectedSchool?.logo_path) {
        const {data: logoData} = await supabase.storage.from('student-files').createSignedUrl(selectedSchool.logo_path, 3600);
        setSchoolLogoUrl(logoData?.signedUrl ?? '');
      } else {
        setSchoolLogoUrl('');
      }
    }
    if (documentsResult.error) {
      setError('Não foi possível carregar a lista de documentos.');
      setDocuments([]);
    } else {
      setDocuments((documentsResult.data ?? []) as DocumentRecord[]);
    }
    setLoading(false);
  }, [studentId]);

  useEffect(() => { void loadData(); }, [loadData]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setMessage('');
    if (!allowedTypes.includes(file.type)) {
      setError('Formato não permitido. Envie PDF, JPG, PNG, WEBP, DOCX ou XLSX.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('O arquivo ultrapassa o limite de 10 MB.');
      return;
    }

    setUploading(true);
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setError('Sua sessão não foi identificada. Entre novamente na plataforma.');
      setUploading(false);
      return;
    }
    const cleanName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-90);
    const path = `${authData.user.id}/${studentId}/${crypto.randomUUID()}-${cleanName}`;
    const { error: uploadError } = await supabase.storage.from('student-files').upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      setError('Não foi possível enviar o arquivo. Confira sua conexão e tente novamente.');
      setUploading(false);
      return;
    }
    const { error: recordError } = await supabase.from('student_documents').insert({
      student_id: studentId,
      file_path: path,
      file_name: file.name,
      mime_type: file.type,
      file_size: file.size,
      category,
    });
    if (recordError) {
      await supabase.storage.from('student-files').remove([path]);
      setError('O arquivo foi enviado, mas não foi possível registrar seus dados. O arquivo temporário foi removido.');
      setUploading(false);
      return;
    }
    setMessage('Documento enviado e registrado com segurança.');
    setUploading(false);
    await loadData();
  }


  async function addDemoAttachments() {
    setError('');
    setMessage('');
    setUploading(true);
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setError('Sua sessão não foi identificada. Entre novamente na plataforma.');
      setUploading(false);
      return;
    }
    const files = [
      { name: 'Caio_Henrique_Avatar_Ficticio.png', category: 'foto', blob: await makeDemoAvatar(), type: 'image/png' },
      { name: 'Laudo_Demonstrativo_Ficticio_Sem_Validade.pdf', category: 'laudo', type: 'application/pdf', blob: makeDemoPdf('RELATO INTERDISCIPLINAR DEMONSTRATIVO', [
        'Estudante: Caio Henrique Nogueira (PERSONAGEM FICTICIO)',
        'Registro: DEMO-2026-001 | Data: 06/12/2026',
        '',
        'Este arquivo e um exemplo didatico de preenchimento.',
        'Nao foi emitido por profissional de saude e nao representa',
        'avaliacao, diagnostico, laudo medico ou documento oficial.',
        '',
        'Situacao ficticia para teste: estudante utiliza comunicacao',
        'oral e apoio visual; demonstra interesse por mapas e animais.',
        'Sugestoes ilustrativas: previsibilidade, instrucoes curtas,',
        'recursos visuais e observacao pedagogica colaborativa.',
        '',
        'AVISO: NAO UTILIZAR PARA FINS CLINICOS OU ADMINISTRATIVOS.'
      ]) },
      { name: 'Boletim_Demonstrativo_Ficticio_4ano.pdf', category: 'boletim', type: 'application/pdf', blob: makeDemoPdf('BOLETIM ESCOLAR DEMONSTRATIVO', [
        'Estudante: Caio Henrique Nogueira (PERSONAGEM FICTICIO)',
        'Turma: 4o ano B | Ano letivo: 2026',
        '',
        'Componente curricular       Resultado ilustrativo',
        'Lingua Portuguesa           Em desenvolvimento',
        'Matematica                  Em desenvolvimento',
        'Ciencias                    Participacao satisfatoria',
        'Historia                    Participacao satisfatoria',
        'Geografia                   Participacao satisfatoria',
        'Arte                        Participacao satisfatoria',
        'Educacao Fisica             Participacao satisfatoria',
        '',
        'Resultados inventados exclusivamente para testar anexos.',
        'Nao corresponde a notas ou avaliacao de estudante real.'
      ]) }
    ];
    let completed = 0;
    for (const file of files) {
      const path = `${authData.user.id}/${studentId}/demo-${crypto.randomUUID()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from('student-files').upload(path, file.blob, { contentType: file.type, upsert: false });
      if (uploadError) {
        setError(`Falha ao enviar ${file.name}. Os arquivos enviados anteriormente podem permanecer anexados.`);
        setUploading(false);
        await loadData();
        return;
      }
      const { error: recordError } = await supabase.from('student_documents').insert({
        student_id: studentId, file_path: path, file_name: file.name, mime_type: file.type,
        file_size: file.blob.size, category: file.category,
      });
      if (recordError) {
        await supabase.storage.from('student-files').remove([path]);
        setError(`O arquivo ${file.name} foi enviado, mas não foi possível registrar o anexo.`);
        setUploading(false);
        await loadData();
        return;
      }
      completed += 1;
    }
    setMessage(`${completed} anexos fictícios adicionados: avatar ilustrado, relato demonstrativo e boletim de exemplo.`);
    setUploading(false);
    await loadData();
  }

  function exportStudentRecord() {
    if (timelineLoading) {
      setError('Aguarde o carregamento do histórico antes de gerar o PDF.');
      return;
    }
    if (!schoolLogoUrl) {
      setError('Para emitir o prontuário com o padrão institucional, carregue o logotipo em Configurações → Dados Institucionais.');
      return;
    }
    setError('');
    window.print();
  }

  async function openDocument(path: string) {
    const supabase = createClient();
    const { data, error: signedError } = await supabase.storage.from('student-files').createSignedUrl(path, 60);
    if (signedError || !data?.signedUrl) {
      setError('Não foi possível abrir este documento.');
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }

  async function deleteDocument(document: DocumentRecord) {
    if (!window.confirm(`Excluir o arquivo "${document.file_name}"?`)) return;
    setError('');
    setMessage('');
    const supabase = createClient();
    const { error: removeError } = await supabase.storage.from('student-files').remove([document.file_path]);
    if (removeError) {
      setError('Não foi possível excluir o arquivo.');
      return;
    }
    const { error: rowError } = await supabase.from('student_documents').delete().eq('id', document.id);
    if (rowError) {
      setError('O arquivo foi removido do armazenamento, mas o registro não pôde ser excluído. Solicite uma revisão.');
      return;
    }
    setMessage('Documento excluído.');
    await loadData();
  }

  return (
    <main className="students-page">
      <header className="students-topbar"><Link href="/estudantes" className="students-back">← Voltar para estudantes</Link><span className="students-brand"><span className="students-brand-symbol" /> INCLUir</span></header>
      {loading ? <section className="students-list-panel"><div className="students-empty">Carregando cadastro…</div></section> : student ? <>
        <section className="students-heading"><div><span className="students-eyebrow">CADASTRO INDIVIDUAL</span><h1>{student.full_name}</h1><p>{student.grade || 'Ano/série não informado'} · RA: {student.registration_code || 'Não informado'}</p><p><strong>HD / condição informada:</strong> {student.diagnostic_hypothesis || 'Não informada'}</p><Link href={`/estudantes/${studentId}/prontuario`} className="students-primary-button">Abrir Prontuário Digital AEE completo →</Link></div><span className={`student-status student-status-${student.eligibility_status}`}>{student.eligibility_status === 'elegivel' ? 'Elegível' : student.eligibility_status === 'em_investigacao' ? 'Em investigação' : 'Não informado'}</span></section>
        <section className="students-list-panel">
          <div className="students-list-heading"><div><h2>Documentos e arquivos</h2><p>Fotos, laudos, relatórios e outros documentos do estudante.</p></div><span className="student-form-note">Armazenamento privado · até 10 MB por arquivo</span></div>
          <div className="student-upload-row"><button type="button" className="students-primary-button" disabled={uploading} onClick={() => void addDemoAttachments()}>{uploading ? "Preparando anexos…" : "＋ Adicionar anexos fictícios"}</button><label className="student-field">Categoria do arquivo<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className="students-primary-button student-upload-button">{uploading ? 'Enviando…' : '+ Anexar arquivo'}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx" disabled={uploading} onChange={handleUpload} /></label></div>
          <p className="student-upload-hint">Formatos aceitos: PDF, JPG, PNG, WEBP, DOCX e XLSX. Os arquivos ficam privados e só podem ser acessados pela conta proprietária.</p>
          {error && <p className="students-alert students-alert-error" role="alert">{error}</p>}
          {message && <p className="students-alert students-alert-success" role="status">{message}</p>}
          {documents.length === 0 ? <div className="students-empty"><strong>Nenhum documento anexado</strong><p>Os arquivos adicionados aparecerão nesta lista.</p></div> : <div className="student-documents-list">{documents.map((document) => <div className="student-document-row" key={document.id}><div className="student-document-icon">{document.category === 'foto' ? '▧' : '▤'}</div><div className="student-document-info"><strong>{document.file_name}</strong><span>{categories.find((item) => item.value === document.category)?.label || 'Documento'} · {formatSize(Number(document.file_size))}</span></div><button className="student-document-action" type="button" onClick={() => void openDocument(document.file_path)}>Abrir</button><button className="student-document-delete" type="button" onClick={() => void deleteDocument(document)}>Excluir</button></div>)}</div>}
        </section>
        <section className="student-next-module">
          <div><span className="students-eyebrow">PRONTUÁRIO PEDAGÓGICO</span><h2>Anamnese</h2><p>Registre as informações compartilhadas pela família para apoiar o planejamento pedagógico.</p></div>
          <Link href={`/estudantes/${studentId}/anamnese`} className="students-primary-button">Acessar anamnese →</Link>
        </section>
        <section className="student-instruments-panel">
          <div className="students-list-heading"><div><span className="students-eyebrow">PLANEJAMENTO E ACOMPANHAMENTO</span><h2>Instrumentos pedagógicos</h2><p>Os documentos ficam vinculados ao prontuário deste estudante.</p></div></div>
          <div className="student-instruments-grid">
            <Link href={`/estudantes/${studentId}/estudo-de-caso`}><strong>Estudo de Caso</strong><span>Potencialidades, barreiras e apoios →</span></Link>
            <Link href={`/estudantes/${studentId}/paee`}><strong>PAEE</strong><span>Objetivos e atendimento especializado →</span></Link>
            <Link href={`/estudantes/${studentId}/pei`}><strong>PEI</strong><span>Planejamento curricular colaborativo →</span></Link>
            <Link href={`/estudantes/${studentId}/relatorio-circunstanciado`}><strong>Relatório Circunstanciado</strong><span>Acompanhamento pedagógico e evidências →</span></Link>
            <Link href={`/estudantes/${studentId}/encaminhamento`}><strong>Encaminhamento</strong><span>Articulações e providências solicitadas →</span></Link>
          </div>
        </section>
        <section className="student-timeline-panel">
          <div className="student-report-toolbar"><div><span className="students-eyebrow">DOCUMENTO INSTITUCIONAL</span><p>Exportação do prontuário com identificação da unidade escolar.</p></div><button type="button" className="students-primary-button" onClick={exportStudentRecord}>Gerar PDF do prontuário</button></div>
          <div className="no-print"><DocumentSigners documentId={student.id} documentType="student-timeline" onChange={setSelectedSigners}/></div>
          <div className="student-report-print">
            <header className="student-report-header">
              {schoolLogoUrl ? <img src={schoolLogoUrl} alt="Logotipo institucional" /> : <div className="student-report-logo-placeholder">LOGOTIPO<br/>DA ESCOLA</div>}
              <div className="student-report-school">
                <strong>{school?.name || 'Unidade escolar não identificada'}</strong>
                {school?.code && <span>Código: {school.code}</span>}
                {school?.address && <span>{school.address}</span>}
                {(school?.phone || school?.email) && <span>{[school.phone,school.email].filter(Boolean).join(' · ')}</span>}
                <b>PRONTUÁRIO PEDAGÓGICO · EDUCAÇÃO ESPECIAL</b>
              </div>
            </header>
            <div className="student-report-title"><h2>Relatório cronológico do prontuário</h2><p>Documento emitido em {new Date().toLocaleDateString('pt-BR')}</p></div>
            <div className="student-report-student"><strong>Estudante: {student.full_name}</strong><span>RA: {student.registration_code || 'Não informado'}</span><span>Ano/série: {student.grade || 'Não informado'}</span></div>
            <section className="student-report-signatures"><h2>Responsáveis e assinaturas</h2><div>{selectedSigners.length ? selectedSigners.map(person=><div key={person.id}><span/><strong>{person.full_name}</strong><small>{person.role || 'Função não informada'}</small></div>) : <p>Responsáveis não selecionados.</p>}</div></section>
          </div>
          <div className="students-list-heading"><div><span className="students-eyebrow">HISTÓRICO DO ACOMPANHAMENTO</span><h2>Linha do tempo do prontuário</h2><p>Registros pedagógicos organizados do mais recente para o mais antigo.</p></div><span className="student-form-note">{timeline.length} {timeline.length === 1 ? 'registro' : 'registros'}</span></div>
          {timelineWarning && <p className="students-alert students-alert-error" role="status">{timelineWarning}</p>}
          {timelineLoading ? <div className="students-empty">Carregando histórico…</div> : timeline.length === 0 ? <div className="students-empty"><strong>Nenhum registro encontrado</strong><p>Quando houver registros de AEE, Ensino Colaborativo ou instrumentos pedagógicos, eles aparecerão aqui.</p></div> : <ol className="student-timeline-list">{timeline.map((event) => <li className="student-timeline-item" key={event.type + event.id}><span className="student-timeline-dot" aria-hidden="true" /><div className="student-timeline-content"><div className="student-timeline-meta"><strong>{event.type}</strong><time dateTime={event.date}>{new Date(event.date).toLocaleDateString('pt-BR')}</time></div><h3>{event.title}</h3><p>{event.detail}</p><div className="student-timeline-bottom"><span>{event.status.replaceAll('_',' ')}</span><Link href={event.href}>Abrir registro →</Link></div></div></li>)}</ol>}
        </section>
      </> : <section className="students-list-panel"><div className="students-empty"><strong>Cadastro não encontrado</strong><p>Volte à lista e selecione um estudante cadastrado.</p><Link href="/estudantes" className="students-back">Ir para estudantes</Link></div></section>}
      <p className="students-safety-note"><strong>Privacidade:</strong> documentos de estudantes podem conter dados pessoais sensíveis. Utilize somente arquivos fictícios durante os testes e não compartilhe links de acesso.</p>
      <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Desenvolvimento em etapas · 2026</span></footer>
    </main>
  );
}
