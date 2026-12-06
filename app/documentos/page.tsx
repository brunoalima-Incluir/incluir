'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type Student={id:string;full_name:string;grade:string|null};
type Doc={id:string;student_id:string;file_path:string;file_name:string;mime_type:string;file_size:number;category:string;created_at:string};

const categoryLabel:Record<string,string>={foto:'Foto do estudante',laudo:'Laudo / elegibilidade',relatorio:'Relatório',boletim:'Boletim',outro:'Outro documento'};

export default function DocumentsPage(){
  const [docs,setDocs]=useState<Doc[]>([]);
  const [students,setStudents]=useState<Student[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [search,setSearch]=useState('');
  const supabase=useMemo(()=>createClient(),[]);

  const load=useCallback(async()=>{
    setLoading(true);setError('');
    const [documentsResult,studentsResult]=await Promise.all([
      supabase.from('student_documents').select('id,student_id,file_path,file_name,mime_type,file_size,category,created_at').order('created_at',{ascending:false}).limit(250),
      supabase.from('students').select('id,full_name,grade').order('full_name')
    ]);
    if(documentsResult.error){setError('Não foi possível carregar os documentos.');setDocs([]);}
    else setDocs((documentsResult.data??[]) as Doc[]);
    setStudents((studentsResult.data??[]) as Student[]);
    setLoading(false);
  },[supabase]);

  useEffect(()=>{void load();},[load]);

  async function openFile(path:string){
    const {data,error:signError}=await supabase.storage.from('student-files').createSignedUrl(path,60);
    if(signError||!data?.signedUrl){setError('Não foi possível abrir este arquivo.');return;}
    window.open(data.signedUrl,'_blank','noopener,noreferrer');
  }

  const filtered=docs.filter(doc=>{
    const student=students.find(item=>item.id===doc.student_id);
    const term=search.trim().toLocaleLowerCase('pt-BR');
    return !term||[doc.file_name,student?.full_name??'',categoryLabel[doc.category]??doc.category].join(' ').toLocaleLowerCase('pt-BR').includes(term);
  });

  return <main className="students-page">
    <header className="students-topbar"><Link href="/" className="students-back">← Dashboard</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    <section className="students-heading"><div><span className="students-eyebrow">GESTÃO DOCUMENTAL</span><h1>Central de documentos</h1><p>Arquivos anexados aos prontuários e acesso rápido aos instrumentos pedagógicos.</p></div><Link href="/estudantes" className="students-primary-button">Ver estudantes →</Link></section>
    <section className="students-summary"><div><span className="students-summary-label">Arquivos cadastrados</span><strong>{docs.length}</strong></div><div><span className="students-summary-label">Estudantes com cadastro</span><strong>{students.length}</strong></div><div><span className="students-summary-label">Resultados filtrados</span><strong>{filtered.length}</strong></div></section>
    <section className="students-list-panel"><div className="students-list-heading"><div><h2>Arquivos dos estudantes</h2><p>Os arquivos permanecem em armazenamento privado.</p></div><input className="students-search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Buscar arquivo ou estudante…" aria-label="Buscar documentos"/></div>
      {error&&<p className="students-alert students-alert-error" role="alert">{error}</p>}
      {loading?<div className="students-empty">Carregando documentos…</div>:filtered.length===0?<div className="students-empty"><strong>Nenhum documento encontrado</strong><p>Anexe arquivos diretamente no prontuário do estudante.</p></div>:<div className="student-documents-list">{filtered.map(doc=>{const student=students.find(item=>item.id===doc.student_id);return <div className="student-document-row" key={doc.id}><div className="student-document-icon">{doc.category==='foto'?'▧':'▤'}</div><div className="student-document-info"><strong>{doc.file_name}</strong><span>{student?.full_name??'Estudante'} · {categoryLabel[doc.category]??doc.category} · {new Date(doc.created_at).toLocaleDateString('pt-BR')}</span></div><Link className="student-document-action" href={`/estudantes/${doc.student_id}`}>Prontuário</Link><button className="student-document-action" type="button" onClick={()=>void openFile(doc.file_path)}>Abrir</button></div>;})}</div>}
    </section>
    <section className="student-instruments-panel"><div className="students-list-heading"><div><span className="students-eyebrow">EMISSÃO A4</span><h2>Instrumentos com opção de PDF</h2><p>Entre no prontuário do estudante para preencher, revisar e imprimir os documentos.</p></div></div><div className="student-instruments-grid"><Link href="/estudantes"><strong>Anamnese</strong><span>Relatos e informações da família →</span></Link><Link href="/estudantes"><strong>Estudo de Caso</strong><span>Potencialidades, barreiras e apoios →</span></Link><Link href="/estudantes"><strong>PAEE</strong><span>Plano de Atendimento Educacional Especializado →</span></Link><Link href="/estudantes"><strong>PEI</strong><span>Planejamento curricular individualizado →</span></Link><Link href="/estudantes"><strong>Relatório Circunstanciado</strong><span>Acompanhamento pedagógico →</span></Link><Link href="/estudantes"><strong>Encaminhamento</strong><span>Articulações e providências →</span></Link></div></section>
    <section className="student-instruments-panel">
      <div className="students-list-heading"><div><span className="students-eyebrow">MODELOS INSTITUCIONAIS</span><h2>Documentos administrativos e de acompanhamento</h2><p>Preencha os modelos, selecione o estudante e gere a versão para impressão ou PDF.</p></div></div>
      <div className="student-instruments-grid">
        <Link href="/documentos/modelos/memorando"><strong>Memorando</strong><span>Comunicação administrativa interna →</span></Link>
        <Link href="/documentos/modelos/declaracao-comparecimento"><strong>Declaração de Comparecimento</strong><span>Comprovação de presença na unidade escolar →</span></Link>
        <Link href="/documentos/modelos/solicitacao-presenca"><strong>Solicitação de Presença</strong><span>Convocação de responsável ou profissional para reunião →</span></Link>
        <Link href="/documentos/modelos/termo-orientacao-apoio-colaborativo"><strong>Termo de Orientação e Apoio Colaborativo</strong><span>Formalização das orientações e contribuições pedagógicas compartilhadas →</span></Link>
        <Link href="/documentos/modelos/registro-apoio-colaborativo"><strong>Registro de Apoio Colaborativo</strong><span>Registro de planejamento, orientação e ação compartilhada →</span></Link>
        <Link href="/documentos/modelos/autorizacao-aee"><strong>Autorização para frequentar a Sala de Recursos / Itinerância AEE</strong><span>Autorização para atendimento no contraturno ou durante o horário escolar (PEI) →</span></Link>
      </div>
    </section>
    <p className="students-safety-note"><strong>Privacidade:</strong> os documentos podem conter dados pessoais. Os links de acesso aos arquivos são temporários e não devem ser compartilhados.</p>
    <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Central de documentos</span></footer>
  </main>;
}
