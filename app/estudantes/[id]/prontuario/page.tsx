'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DocumentSigners from '@/components/DocumentSigners';

type Row = Record<string, unknown>;
type School = { name:string; code:string|null; address:string|null; phone:string|null; email:string|null; logo_path:string|null };
type Student = { id:string; full_name:string; registration_code:string|null; grade:string|null; eligibility_status:string; diagnostic_hypothesis:string|null; support_level:string|null; class_id:string|null };

const sources = [
  { table:'anamnesis_records', title:'Anamnese', description:'Informações compartilhadas pela família e histórico relevante.' },
  { table:'case_studies', title:'Estudo de Caso', description:'Potencialidades, barreiras, participação e apoios identificados.' },
  { table:'paee_records', title:'Plano de Atendimento Educacional Especializado (PAEE)', description:'Objetivos, estratégias, recursos e organização do AEE.' },
  { table:'pei_records', title:'Plano Educacional Individualizado (PEI)', description:'Planejamento curricular e apoios por componente curricular.' },
  { table:'aee_sessions', title:'Atendimentos AEE', description:'Registros dos atendimentos, frequência, objetivos e atividades.' },
  { table:'collaborations', title:'Ensino Colaborativo', description:'Orientações, ações compartilhadas e contribuições aos docentes.' },
  { table:'observation_records', title:'Observações pedagógicas', description:'Registros contextualizados dos processos de aprendizagem e participação.' },
  { table:'circumstantial_reports', title:'Relatórios Circunstanciados', description:'Sínteses de acompanhamento pedagógico.' },
  { table:'referral_records', title:'Encaminhamentos', description:'Articulações e providências registradas.' },
] as const;

const labels: Record<string,string> = {
  status:'Situação', interview_date:'Data da entrevista', created_at:'Data do registro', updated_at:'Última atualização',
  completed_at:'Data de conclusão', started_at:'Início', stage:'Etapa', version_label:'Versão', subject:'Assunto / componente',
  school_year:'Ano letivo', term:'Bimestre / período', session_date:'Data do atendimento', attendance_status:'Frequência',
  focus_area:'Foco do atendimento', occurred_at:'Data da ação', activity_type:'Tipo de atividade', description:'Descrição',
  observed_at:'Data da observação', context:'Contexto', reporting_period:'Período de referência', referral_date:'Data do encaminhamento',
  destination:'Destino', strengths:'Potencialidades e interesses', learning_and_participation:'Aprendizagem e participação',
  barriers:'Barreiras identificadas', supports:'Apoios necessários', objectives:'Objetivos', strategies:'Estratégias',
  resources:'Recursos', review_date:'Data prevista para revisão', family_information:'Informações da família',
  family_notes:'Relato da família', student_history:'Histórico do estudante', expectations:'Expectativas',
  responsible_name:'Responsável', relationship:'Vínculo', teacher_name:'Docente', specialist_name:'Professor especializado',
  guidance:'Orientações', agreements:'Combinados', actions:'Ações realizadas', results:'Resultados / devolutiva',
  next_steps:'Próximos passos', needs:'Necessidades identificadas', skills:'Habilidades', materials:'Materiais',
  planning:'Planejamento', evaluation:'Avaliação', attendance_notes:'Observações do atendimento',
};

const hiddenKeys = new Set(['id','student_id','school_id','class_id','created_by','updated_by','user_id','owner_id','file_path','deleted_at']);
const dateKeys = /(_date|_at)$/;

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  if (Array.isArray(value)) return value.map(item => typeof item === 'string' ? item : JSON.stringify(item)).join(', ');
  if (typeof value === 'object') return '';
  return String(value);
}
function labelFor(key:string):string {
  if (labels[key]) return labels[key];
  return key.replace(/_/g,' ').replace(/\b\w/g, letter => letter.toUpperCase());
}
function formatDate(value: unknown):string {
  if (typeof value !== 'string' || !value) return '';
  const date = new Date(value.length === 10 ? value + 'T00:00:00' : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('pt-BR');
}

export default function DigitalAeeRecordPage() {
  const params = useParams<{id:string}>();
  const studentId = params.id;
  const [student,setStudent] = useState<Student|null>(null);
  const [school,setSchool] = useState<School|null>(null);
  const [className,setClassName] = useState('');
  const [records,setRecords] = useState<Record<string,Row[]>>({});
  const [documents,setDocuments] = useState<Row[]>([]);
  const [logoUrl,setLogoUrl] = useState('');
  const [loading,setLoading] = useState(true);
  const [warning,setWarning] = useState('');
  const [selectedSigners,setSelectedSigners] = useState<{id:string;full_name:string;role:string|null}[]>([]);

  const load = useCallback(async()=>{
    setLoading(true); setWarning('');
    const supabase=createClient();
    const [studentResult,docsResult,...recordResults]=await Promise.all([
      supabase.from('students').select('id,full_name,registration_code,grade,eligibility_status,diagnostic_hypothesis,support_level,class_id').eq('id',studentId).maybeSingle(),
      supabase.from('student_documents').select('id,file_name,category,file_size,created_at,file_path').eq('student_id',studentId).order('created_at',{ascending:false}),
      ...sources.map(source=>supabase.from(source.table).select('*').eq('student_id',studentId).order('created_at',{ascending:false}))
    ]);
    if(studentResult.error || !studentResult.data){setStudent(null);setLoading(false);return;}
    const current=studentResult.data as Student; setStudent(current);
    const rows:Record<string,Row[]>={};
    let incomplete=false;
    sources.forEach((source,index)=>{
      const result=recordResults[index] as {data:Row[]|null;error:{message:string}|null};
      rows[source.table]=result.data??[];
      if(result.error) incomplete=true;
    });
    setRecords(rows);
    if(docsResult.error) incomplete=true;
    setDocuments((docsResult.data??[]) as Row[]);
    const [classResult,schoolRows]=await Promise.all([
      current.class_id ? supabase.from('classes').select('name,school_id').eq('id',current.class_id).maybeSingle() : Promise.resolve({data:null,error:null}),
      supabase.from('schools').select('id,name,code,address,phone,email,logo_path').order('created_at',{ascending:true})
    ]);
    if(classResult.data?.name) setClassName(classResult.data.name);
    const schoolList=(schoolRows.data??[]) as (School&{id:string})[];
    const chosen=classResult.data?.school_id ? schoolList.find(item=>item.id===classResult.data?.school_id) : schoolList.length===1 ? schoolList[0] : undefined;
    setSchool(chosen??null);
    if(chosen?.logo_path){
      const {data}=await supabase.storage.from('student-files').createSignedUrl(chosen.logo_path,3600);
      setLogoUrl(data?.signedUrl??'');
    }
    if(incomplete) setWarning('A consulta foi parcial: alguns módulos ou anexos não puderam ser carregados. Verifique as permissões e atualize antes de arquivar ou imprimir.');
    setLoading(false);
  },[studentId]);

  useEffect(()=>{void load();},[load]);

  const totalRecords=sources.reduce((sum,source)=>sum+(records[source.table]?.length??0),0);
  const statusLabel=student?.eligibility_status==='elegivel'?'Elegível':student?.eligibility_status==='em_investigacao'?'Em investigação':'Não informado';

  return <main className="students-page aee-dossier-page">
    <header className="students-topbar no-print"><Link href={`/estudantes/${studentId}`} className="students-back">← Voltar ao cadastro</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    {loading ? <section className="students-list-panel"><div className="students-empty">Organizando o prontuário digital…</div></section> : !student ? <section className="students-list-panel"><div className="students-empty"><strong>Cadastro não encontrado</strong><Link href="/estudantes">Voltar aos estudantes</Link></div></section> : <>
      <section className="aee-dossier-actions no-print"><div><span className="students-eyebrow">DOSSIÊ INDIVIDUAL · EDUCAÇÃO ESPECIAL</span><h1>Prontuário Digital AEE</h1><p>Visão consolidada dos registros pedagógicos vinculados ao estudante.</p></div><button className="students-primary-button" type="button" onClick={()=>{if(!logoUrl){setWarning('Para emitir o prontuário com o padrão institucional, carregue o logotipo em Configurações → Dados Institucionais.');return;}window.print();}} disabled={!logoUrl}>Imprimir / Salvar PDF</button></section>
      {warning&&<p className="students-alert students-alert-error no-print" role="status">{warning}</p>}
      <section className="no-print"><DocumentSigners documentId={student.id} documentType="prontuario" onChange={setSelectedSigners}/></section>
      <article className="aee-dossier-sheet">
        <header className="aee-dossier-school">
          {logoUrl&&<img src={logoUrl} alt="Logotipo da unidade escolar"/>}
          <div><strong>{school?.name||'Unidade escolar não identificada'}</strong>{school?.code&&<span>Código SEDUC: {school.code}</span>}{school?.address&&<span>{school.address}</span>}{(school?.phone||school?.email)&&<span>{[school.phone,school.email].filter(Boolean).join(' · ')}</span>}</div>
          <div className="aee-dossier-brand">INCLUir<br/><small>Gestão da Educação Especial</small></div>
        </header>
        <div className="aee-dossier-title"><h2>PRONTUÁRIO DIGITAL AEE</h2><p>Registro pedagógico individual · Documento de acompanhamento escolar</p></div>
        <section className="aee-dossier-student">
          <h3>1. Identificação do estudante</h3>
          <div className="aee-dossier-grid">
            <div><small>Nome completo</small><strong>{student.full_name}</strong></div>
            <div><small>RA / Registro</small><strong>{student.registration_code||'Não informado'}</strong></div>
            <div><small>Ano / Série</small><strong>{student.grade||'Não informado'}</strong></div>
            <div><small>Turma</small><strong>{className||'Não informada'}</strong></div>
            <div><small>Situação de elegibilidade</small><strong>{statusLabel}</strong></div>
            <div><small>HD / condição informada no cadastro</small><strong>{student.diagnostic_hypothesis||'Não informada'}</strong></div>
            <div><small>Nível de apoio informado</small><strong>{student.support_level||'Não informado'}</strong></div>
            <div><small>Data de emissão</small><strong>{new Date().toLocaleDateString('pt-BR')}</strong></div>
          </div>
          <p className="aee-dossier-note">As informações de hipótese/condição e nível de apoio reproduzem apenas o que consta no cadastro. Não constituem avaliação ou diagnóstico clínico.</p>
        </section>
        <section className="aee-dossier-overview">
          <h3>2. Resumo do prontuário</h3>
          <div className="aee-dossier-counts"><div><strong>{totalRecords}</strong><span>Registros pedagógicos</span></div><div><strong>{documents.length}</strong><span>Arquivos anexados</span></div><div><strong>{sources.filter(source=>(records[source.table]?.length??0)>0).length}</strong><span>Áreas com registros</span></div></div>
        </section>
        <section className="aee-dossier-documents">
          <h3>3. Documentos e arquivos anexados</h3>
          {documents.length===0?<p className="aee-dossier-empty">Nenhum arquivo anexado ao cadastro.</p>:<ul>{documents.map(doc=><li key={String(doc.id)}><strong>{String(doc.file_name||'Arquivo')}</strong><span>{String(doc.category||'Documento')} · {formatDate(doc.created_at)} · {Math.max(1,Math.round(Number(doc.file_size||0)/1024))} KB</span></li>)}</ul>}
        </section>
        <section className="aee-dossier-records">
          <h3>4. Histórico dos instrumentos e acompanhamentos</h3>
          {sources.map((source,index)=>{
            const items=records[source.table]??[];
            return <section className="aee-dossier-record-section" key={source.table}>
              <h4>{index+5}. {source.title}</h4><p>{source.description}</p>
              {items.length===0?<p className="aee-dossier-empty">Nenhum registro localizado nesta área.</p>:items.map((record,recordIndex)=>{
                const officialEntries=record.official_data&&typeof record.official_data==='object'&&!Array.isArray(record.official_data)?Object.entries(record.official_data as Record<string,unknown>):[];const officialKeys=new Set(officialEntries.map(([key])=>key));const entries=[...Object.entries(record).filter(([key,value])=>key!=='official_data'&&!officialKeys.has(key)&&!hiddenKeys.has(key)&&value!==null&&value!==''&&!(typeof value==='object'&&!Array.isArray(value))).filter(([key])=>!['file_size','mime_type'].includes(key)),...officialEntries.filter(([,value])=>value!==null&&value!=='' )];
                return <article className="aee-dossier-record" key={String(record.id||recordIndex)}>
                  <div className="aee-dossier-record-head"><strong>Registro {items.length-recordIndex}</strong><span>{formatDate(record.created_at||record.session_date||record.interview_date||record.observed_at||record.occurred_at||record.referral_date)}</span></div>
                  <dl>{entries.map(([key,value])=><div key={key}><dt>{labelFor(key)}</dt><dd>{dateKeys.test(key)?formatDate(value):displayValue(value)}</dd></div>)}</dl>
                </article>;
              })}
            </section>;
          })}
        </section>
        <section className="aee-dossier-signatures"><h3>Responsáveis e assinaturas</h3><div>{selectedSigners.length ? selectedSigners.map(person=><div className="aee-dossier-signature" key={person.id}><span></span><strong>{person.full_name}</strong><small>{person.role || 'Função não informada'}</small></div>) : <p>Responsáveis não selecionados.</p>}</div></section>
        <footer className="aee-dossier-footer"><p>Documento consolidado a partir dos registros existentes na INCLUir na data de emissão. A ausência de informação nesta impressão não significa ausência de necessidade ou de acompanhamento.</p><span>INCLUir · Prontuário Digital AEE</span></footer>
      </article>
    </>}
    <style jsx global>{`
      .aee-dossier-actions{display:flex;justify-content:space-between;align-items:center;gap:20px;margin:24px 0}.aee-dossier-actions h1{font-size:clamp(28px,4vw,38px);margin:8px 0}.aee-dossier-actions p{color:#64748b;margin:0}
      .aee-dossier-sheet{background:#fff;color:#172b36;border:1px solid #dce5e8;border-radius:16px;padding:34px;max-width:1000px;margin:0 auto 40px;box-shadow:0 10px 35px #102a3a0d}
      .aee-dossier-school{display:flex;align-items:center;gap:16px;border-bottom:2px solid #d5e1e4;padding-bottom:18px}.aee-dossier-school img{width:68px;height:68px;object-fit:contain}.aee-dossier-school div:first-of-type{display:grid;gap:3px;flex:1}.aee-dossier-school span,.aee-dossier-school small{font-size:11px;color:#536773}.aee-dossier-brand{text-align:right;font-weight:800;letter-spacing:.08em;color:#1e5960}.aee-dossier-title{text-align:center;padding:24px 0 16px}.aee-dossier-title h2{font-size:20px;letter-spacing:.06em;margin:0}.aee-dossier-title p{font-size:12px;color:#64748b;margin:6px 0}
      .aee-dossier-sheet section{margin:20px 0}.aee-dossier-sheet h3{font-size:15px;margin:0 0 12px;padding-bottom:8px;border-bottom:1px solid #dce5e8;color:#174e55}.aee-dossier-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.aee-dossier-grid div{display:grid;gap:4px}.aee-dossier-grid small{font-size:10px;color:#64748b}.aee-dossier-grid strong{font-size:12px}.aee-dossier-note,.aee-dossier-empty{font-size:11px;color:#64748b}.aee-dossier-counts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.aee-dossier-counts div{padding:12px;background:#f1f6f6;border-radius:8px;display:grid;gap:3px}.aee-dossier-counts strong{font-size:22px}.aee-dossier-counts span{font-size:11px;color:#526873}
      .aee-dossier-documents ul{padding-left:18px}.aee-dossier-documents li{padding:6px 0;font-size:12px}.aee-dossier-documents li span{display:block;color:#64748b;font-size:10px}
      .aee-dossier-record-section{margin:22px 0!important;break-inside:auto}.aee-dossier-record-section h4{font-size:14px;margin:0 0 4px;color:#174e55}.aee-dossier-record-section>p{font-size:11px;color:#64748b;margin:0 0 10px}.aee-dossier-record{border:1px solid #e1e8ea;border-radius:8px;padding:12px;margin:10px 0;break-inside:avoid}.aee-dossier-record-head{display:flex;justify-content:space-between;font-size:11px;padding-bottom:8px;border-bottom:1px solid #e7edef}.aee-dossier-record-head span{color:#64748b}.aee-dossier-record dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:10px 0 0}.aee-dossier-record dl div{min-width:0}.aee-dossier-record dt{font-size:10px;color:#64748b;margin-bottom:3px}.aee-dossier-record dd{font-size:11px;margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
      .aee-dossier-signatures{margin-top:28px;break-inside:avoid}.aee-dossier-signatures>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:34px 24px;margin-top:28px}.aee-dossier-signature{display:flex;flex-direction:column;align-items:center;text-align:center;break-inside:avoid}.aee-dossier-signature span{width:90%;border-top:1px solid #334155;margin-bottom:7px}.aee-dossier-signature strong{font-size:11px}.aee-dossier-signature small{font-size:10px;color:#64748b;margin-top:3px}
      .aee-dossier-footer{border-top:1px solid #dce5e8;padding-top:14px;margin-top:24px;font-size:10px;color:#64748b}.aee-dossier-footer span{font-weight:700;color:#174e55}
      @media(max-width:700px){.aee-dossier-actions{align-items:flex-start;flex-direction:column}.aee-dossier-sheet{padding:18px}.aee-dossier-grid,.aee-dossier-record dl{grid-template-columns:1fr}.aee-dossier-school{align-items:flex-start;flex-wrap:wrap}.aee-dossier-brand{width:100%;text-align:left}}
      @media print{@page{size:A4;margin:14mm}.students-page.aee-dossier-page{padding:0!important;background:#fff!important}.aee-dossier-page .no-print{display:none!important}.aee-dossier-sheet{max-width:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none}.aee-dossier-sheet section{break-inside:auto}.aee-dossier-record{break-inside:avoid}.aee-dossier-record-section h4{break-after:avoid} .aee-dossier-school{break-inside:avoid}.aee-dossier-signatures{break-inside:avoid}.aee-dossier-footer{break-inside:avoid}}
    `}</style>
  </main>;
}
