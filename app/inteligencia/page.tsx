'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type StudentDocument = { id:string; student_id:string; file_path:string; file_name:string; file_size:number; created_at:string; students?: { full_name:string } | null };
type ImportField = { key:string; value:string; page:number|null; evidence:string; confidence:string };
type ImportResult = { importId:string; studentId:string; targetInstrument:string; provider:string; model:string; fields:ImportField[]; notes:string[] };
type ImportHistory = { id:string; student_id:string; student_document_id:string; target_instrument:string; status:string; created_at:string; suggested_fields:{fields?:ImportField[];notes?:string[]} };

const targets = [
  {value:'anamnese',label:'Anamnese'},
  {value:'estudo-de-caso',label:'Estudo de Caso'},
  {value:'paee',label:'PAEE'},
  {value:'pei',label:'PEI'},
  {value:'relatorio-circunstanciado',label:'Relatório Circunstanciado'},
  {value:'encaminhamento',label:'Encaminhamento'},
];

const formatSize=(bytes:number)=>bytes<1024*1024?`${Math.max(1,Math.round(bytes/1024))} KB`:`${(bytes/(1024*1024)).toFixed(1)} MB`;
const destination=(studentId:string,target:string,importId:string)=>target==='anamnese'
  ? `/estudantes/${studentId}/anamnese?importId=${importId}`
  : `/estudantes/${studentId}/${target}?importId=${importId}`;

export default function InteligenciaPage(){
  const supabase=useMemo(()=>createClient(),[]);
  const [studentFilter,setStudentFilter]=useState<string|null>(null);
  const [documents,setDocuments]=useState<StudentDocument[]>([]);
  const [history,setHistory]=useState<ImportHistory[]>([]);
  const [selectedDocumentId,setSelectedDocumentId]=useState('');
  const [target,setTarget]=useState('estudo-de-caso');
  const [current,setCurrent]=useState<ImportResult|null>(null);
  const [loading,setLoading]=useState(true);
  const [analyzing,setAnalyzing]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [assistantTask,setAssistantTask]=useState('draft');
  const [assistantTarget,setAssistantTarget]=useState('estudo-de-caso');
  const [assistantInstructions,setAssistantInstructions]=useState('');
  const [assistantDraft,setAssistantDraft]=useState('');
  const [assistantDocumentId,setAssistantDocumentId]=useState('');
  const [assistantBusy,setAssistantBusy]=useState(false);
  const [assistantResult,setAssistantResult]=useState('');
  const [assistantError,setAssistantError]=useState('');

  const load=useCallback(async()=>{
    setLoading(true);setError('');
    let docsQuery=supabase.from('student_documents').select('id,student_id,file_path,file_name,file_size,created_at').eq('mime_type','application/pdf').order('created_at',{ascending:false}).limit(100);
    let historyQuery=supabase.from('document_imports').select('id,student_id,student_document_id,target_instrument,status,created_at,suggested_fields').order('created_at',{ascending:false}).limit(30);
    if(studentFilter){docsQuery=docsQuery.eq('student_id',studentFilter);historyQuery=historyQuery.eq('student_id',studentFilter);}
    const [docsResult,historyResult]=await Promise.all([docsQuery,historyQuery]);
    if(docsResult.error){setError('Não foi possível carregar os PDFs anexados aos prontuários.');setDocuments([]);}
    else{
      const rows=(docsResult.data??[]) as Omit<StudentDocument,'students'>[];
      const studentIds=[...new Set(rows.map(row=>row.student_id))];
      const {data:people}=studentIds.length?await supabase.from('students').select('id,full_name').in('id',studentIds):{data:[]};
      const mapped=rows.map(row=>({...row,students:(people??[]).find(person=>person.id===row.student_id)??null}));
      setDocuments(mapped);
      if(!selectedDocumentId&&mapped.length)setSelectedDocumentId(mapped[0].id);
    }
    if(historyResult.error){setHistory([]);}
    else setHistory((historyResult.data??[]) as ImportHistory[]);
    setLoading(false);
  },[supabase,selectedDocumentId,studentFilter]);

  useEffect(()=>{setStudentFilter(new URLSearchParams(window.location.search).get('studentId'));},[]);
  useEffect(()=>{void load();},[load]);

  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const importId=params.get('importId');
    if(!importId)return;
    let active=true;
    void (async()=>{
      const {data,error:fetchError}=await supabase.from('document_imports').select('id,student_id,target_instrument,status,suggested_fields').eq('id',importId).maybeSingle();
      if(!active)return;
      if(fetchError||!data){setError('Não foi possível abrir esta análise.');return;}
      const suggested=data.suggested_fields as {fields?:ImportField[];notes?:string[]};
      setCurrent({importId:data.id,studentId:data.student_id,targetInstrument:data.target_instrument,provider:'GroqCloud',model:'openai/gpt-oss-20b',fields:suggested.fields??[],notes:suggested.notes??[]});
      setTarget(data.target_instrument);
    })();
    return()=>{active=false;};
  },[supabase]);

  async function analyze(){
    const document=documents.find(item=>item.id===selectedDocumentId);
    if(!document){setError('Selecione um PDF anexado a um estudante.');return;}
    setError('');setNotice('');setCurrent(null);
    const confirmed=window.confirm(
      'CONFIRMAÇÃO DE ENVIO PARA IA\n\nO texto extraído localmente do PDF será enviado à GroqCloud para análise. O arquivo PDF original não será enviado como anexo.\n\nA Groq informa que, por padrão, entradas e saídas podem ser armazenadas por até 30 dias. A opção Zero Data Retention (ZDR) deve estar habilitada nas configurações da sua conta para reduzir essa retenção, quando aplicável. A Groq informa que não usa os dados dos clientes para treinar seus modelos. O processamento ocorre na infraestrutura da Groq e não há garantia de processamento no Brasil.\n\nO documento pode conter dados pessoais sensíveis de estudante. Confirme somente se você tem autorização institucional para este envio.\n\nDeseja enviar este PDF agora?'
    );
    if(!confirmed)return;
    setAnalyzing(true);
    try{
      const response=await fetch('/api/ai/analyze-document',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({documentId:selectedDocumentId,targetInstrument:target,confirmSend:true})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||'Não foi possível analisar o PDF.');
      setCurrent(data as ImportResult);
      setNotice('Análise concluída. Revise cada sugestão e confira a página de origem antes de levar os dados ao instrumento.');
      await load();
    }catch(err){setError(err instanceof Error?err.message:'Falha ao analisar o documento.');}
    finally{setAnalyzing(false);}
  }

  async function runAssistant(){
    if(!assistantInstructions.trim()&&!assistantDraft.trim()&&!assistantDocumentId){
      setAssistantError('Descreva o que precisa, cole um texto ou selecione um PDF.');
      return;
    }
    const selected=documents.find(item=>item.id===assistantDocumentId);
    const sourceText=assistantDocumentId&&selected?selected.file_name:'texto digitado pelo profissional';
    const confirmed=window.confirm(
      'CONFIRMAÇÃO DE ENVIO PARA IA\\n\\nSeu pedido, o texto informado e'+(selected?' o texto extraído localmente do PDF ('+sourceText+')':' nenhum PDF')+' serão enviados à GroqCloud. O arquivo PDF original não será enviado como anexo.\\n\\nA Groq informa que, por padrão, entradas e saídas podem ser armazenadas por até 30 dias. A opção Zero Data Retention (ZDR) deve estar habilitada nas configurações da sua conta para reduzir essa retenção, quando aplicável. A Groq informa que não usa os dados dos clientes para treinar seus modelos. O processamento ocorre na infraestrutura da Groq e não há garantia de processamento no Brasil.\\n\\nO conteúdo pode conter dados pessoais sensíveis de estudante. Confirme apenas se possui autorização institucional para este envio.\\n\\nDeseja continuar?'
    );
    if(!confirmed)return;
    setAssistantBusy(true);setAssistantError('');setAssistantResult('');
    try{
      const response=await fetch('/api/ai/assist-document',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        task:assistantTask,
        targetInstrument:assistantTarget,
        instructions:assistantInstructions,
        draftText:assistantDraft,
        documentId:assistantDocumentId||null,
        confirmSend:true
      })});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||'Não foi possível gerar a proposta.');
      setAssistantResult(data.text||'');
    }catch(err){setAssistantError(err instanceof Error?err.message:'Falha ao solicitar apoio da IA.');}
    finally{setAssistantBusy(false);}
  }

  function openTarget(result:ImportResult){
    window.location.href=destination(result.studentId,result.targetInstrument,result.importId);
  }

  function openHistory(item:ImportHistory){
    const fields=item.suggested_fields?.fields??[];
    const notes=item.suggested_fields?.notes??[];
    const studentDocument=documents.find(doc=>doc.id===item.student_document_id);
    if(!studentDocument){setError('O PDF de origem não está mais disponível.');return;}
    setCurrent({importId:item.id,studentId:item.student_id,targetInstrument:item.target_instrument,provider:'GroqCloud',model:'openai/gpt-oss-20b',fields,notes});
    setTarget(item.target_instrument);
    window.scrollTo({top:0,behavior:'smooth'});
  }

  return <main className="students-page">
    <header className="students-topbar"><Link href="/" className="students-back">← Dashboard</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    <section className="students-heading"><div><span className="students-eyebrow">INCLUir INTELIGÊNCIA</span><h1>Importação de documentos com IA</h1><p>Analise PDFs já anexados aos prontuários e receba sugestões organizadas para Anamnese, Estudo de Caso, PAEE, PEI e demais instrumentos.</p></div></section>

    <section className="students-list-panel">
      <div className="students-list-heading"><div><h2>1. Selecionar documento</h2><p>Escolha um PDF existente no prontuário do estudante. O arquivo original permanece privado no Supabase.</p></div><span className="student-form-note">PDF · até 10 MB</span></div>
      {loading?<div className="students-empty">Carregando documentos…</div>:documents.length===0?<div className="students-empty"><strong>Nenhum PDF encontrado</strong><p>Anexe primeiro um PDF no cadastro do estudante. Depois ele aparecerá nesta central.</p><Link href="/estudantes" className="students-primary-button">Ir para estudantes →</Link></div>:<>
        <label className="student-field">PDF anexado
          <select value={selectedDocumentId} onChange={event=>setSelectedDocumentId(event.target.value)}>
            {documents.map(doc=><option key={doc.id} value={doc.id}>{doc.students?.full_name??'Estudante'} — {doc.file_name} ({formatSize(Number(doc.file_size))})</option>)}
          </select>
        </label>
        <label className="student-field">Instrumento que receberá as sugestões
          <select value={target} onChange={event=>setTarget(event.target.value)}>
            {targets.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <div className="students-alert" style={{background:'#f4f7fb',border:'1px solid #d9e3ee',padding:16,borderRadius:12,marginTop:16}}>
          <strong>Como funciona</strong>
          <p style={{margin:'8px 0 0'}}>A IA lê o PDF, identifica informações compatíveis com o instrumento escolhido e apresenta sugestões com página, trecho de origem e nível de confiança. Nada será gravado automaticamente no documento pedagógico.</p>
        </div>
        <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:18}}>
          <button type="button" className="students-primary-button" onClick={()=>void analyze()} disabled={analyzing}>{analyzing?'Analisando PDF…':'Analisar PDF com IA →'}</button>
          <button type="button" className="student-document-action" onClick={()=>void load()} disabled={analyzing}>Atualizar lista</button>
        </div>
      </>}
      {error&&<p className="students-alert students-alert-error" role="alert">{error}</p>}
      {notice&&<p className="students-alert students-alert-success" role="status">{notice}</p>}
    </section>

    {current&&<section className="students-list-panel">
      <div className="students-list-heading"><div><span className="students-eyebrow">2. REVISÃO HUMANA</span><h2>Sugestões extraídas do PDF</h2><p>{current.fields.length} campo(s) sugerido(s) · {current.provider} · {current.model}</p></div><span className="student-form-note">Não aplicado</span></div>
      <div className="students-alert" style={{background:'#fff8e9',border:'1px solid #f0dfb5',padding:14,borderRadius:10}}><strong>Revise antes de usar.</strong><p style={{margin:'6px 0 0'}}>Confira se o trecho corresponde ao estudante, se a informação continua atual e se a página indicada está correta. A IA pode cometer erros de leitura ou interpretação.</p></div>
      {current.fields.length===0?<div className="students-empty">Nenhum campo foi sugerido.</div>:<div className="student-documents-list">
        {current.fields.map((field,index)=><article className="student-document-row" key={field.key+'-'+index} style={{alignItems:'flex-start'}}>
          <div className="student-document-icon">✓</div>
          <div className="student-document-info" style={{whiteSpace:'normal'}}>
            <strong>{field.key.replaceAll('_',' ')}</strong>
            <p style={{margin:'6px 0',whiteSpace:'pre-wrap'}}>{field.value}</p>
            <span>Página {field.page??'não identificada'} · Confiança: {field.confidence}</span>
            {field.evidence&&<small style={{display:'block',marginTop:5}}>Trecho de origem: “{field.evidence}”</small>}
          </div>
        </article>)}
      </div>}
      {current.notes.length>0&&<div style={{marginTop:16}}><strong>Observações da análise</strong><ul>{current.notes.map((note,index)=><li key={index}>{note}</li>)}</ul></div>}
      <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:20}}>
        <button type="button" className="students-primary-button" onClick={()=>openTarget(current)}>Revisar e preencher {targets.find(item=>item.value===current.targetInstrument)?.label} →</button>
        <button type="button" className="student-document-action" onClick={()=>setCurrent(null)}>Fechar revisão</button>
      </div>
    </section>}

    <section className="students-list-panel">
      <div className="students-list-heading"><div><span className="students-eyebrow">ASSISTENTE PEDAGÓGICO</span><h2>Redigir, revisar e aprimorar documentos</h2><p>Peça apoio para organizar ideias, melhorar a escrita, analisar barreiras ou propor estratégias pedagógicas com base nas informações fornecidas.</p></div></div>
      <label className="student-field">O que você deseja fazer?
        <select value={assistantTask} onChange={event=>setAssistantTask(event.target.value)}>
          <option value="draft">Redigir uma primeira versão</option>
          <option value="improve">Aprimorar clareza e linguagem técnica</option>
          <option value="review">Revisar e identificar lacunas ou contradições</option>
          <option value="strategies">Sugerir estratégias pedagógicas e apoios</option>
          <option value="barriers">Identificar barreiras e possibilidades de remoção</option>
        </select>
      </label>
      <label className="student-field">Documento de destino
        <select value={assistantTarget} onChange={event=>setAssistantTarget(event.target.value)}>
          {targets.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label className="student-field">PDF de referência (opcional)
        <select value={assistantDocumentId} onChange={event=>setAssistantDocumentId(event.target.value)}>
          <option value="">Não anexar PDF</option>
          {documents.map(doc=><option key={doc.id} value={doc.id}>{doc.students?.full_name??'Estudante'} — {doc.file_name}</option>)}
        </select>
      </label>
      <label className="student-field">O que a IA deve fazer? (orientações)
        <textarea value={assistantInstructions} onChange={event=>setAssistantInstructions(event.target.value)} rows={4} maxLength={5000} placeholder="Ex.: Elabore uma síntese pedagógica para o Estudo de Caso, organizando as informações por participação, aprendizagem, barreiras e apoios. Não acrescente dados que não estejam nas fontes." />
      </label>
      <label className="student-field">Texto-base (opcional)
        <textarea value={assistantDraft} onChange={event=>setAssistantDraft(event.target.value)} rows={7} maxLength={16000} placeholder="Cole aqui um rascunho, observações pedagógicas ou informações já registradas que deseja revisar." />
      </label>
      <p className="student-form-note">Limites: 5.000 caracteres nas orientações e 16.000 no texto-base. Se selecionar um PDF, o arquivo completo será enviado após sua confirmação.</p>
      {assistantError&&<p className="students-alert students-alert-error" role="alert">{assistantError}</p>}
      <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:16}}>
        <button type="button" className="students-primary-button" onClick={()=>void runAssistant()} disabled={assistantBusy}>{assistantBusy?'Preparando proposta…':'Solicitar apoio da IA →'}</button>
        <button type="button" className="student-document-action" onClick={()=>{setAssistantInstructions('');setAssistantDraft('');setAssistantResult('');setAssistantError('');}}>Limpar campos</button>
      </div>
      {assistantResult&&<div style={{marginTop:22}}>
        <div className="students-list-heading"><div><h3>Proposta gerada para revisão</h3><p>GroqCloud · GPT-OSS 20B. A proposta não é salva automaticamente no prontuário.</p></div><button type="button" className="student-document-action" onClick={()=>void navigator.clipboard.writeText(assistantResult)}>Copiar texto</button></div>
        <textarea aria-label="Proposta gerada pela IA" readOnly value={assistantResult} rows={18} style={{width:'100%',whiteSpace:'pre-wrap'}} />
        <p className="student-form-note">Revise nomes, datas, contexto, fidelidade às fontes e adequação pedagógica antes de utilizar o texto em documento oficial.</p>
      </div>}
    </section>

    <section className="students-list-panel">
      <div className="students-list-heading"><div><h2>Histórico de importações</h2><p>Registro das análises realizadas e de seu status.</p></div></div>
      {history.length===0?<div className="students-empty">Nenhuma análise realizada até o momento.</div>:<div className="student-documents-list">{history.map(item=><article className="student-document-row" key={item.id}>
        <div className="student-document-icon">IA</div><div className="student-document-info"><strong>{targets.find(t=>t.value===item.target_instrument)?.label??item.target_instrument}</strong><span>{new Date(item.created_at).toLocaleString('pt-BR')} · {item.status.replaceAll('_',' ')}</span></div><button type="button" className="student-document-action" onClick={()=>openHistory(item)}>Abrir</button>
      </article>)}</div>}
    </section>
    <p className="students-safety-note"><strong>Proteção de dados:</strong> PDFs e resultados ficam em área privada, com acesso condicionado à conta proprietária e às políticas de segurança do banco. A análise envia o arquivo completo ao provedor indicado na confirmação. Evite anexar documentos sem autorização institucional e observe as regras de proteção de dados da rede.</p>
    <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Importação assistida · 2026</span></footer>
  </main>;
}
