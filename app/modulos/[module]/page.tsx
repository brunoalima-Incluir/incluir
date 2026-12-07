'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DocumentSigners from '@/components/DocumentSigners';

type Field={key:string;label:string;placeholder?:string;type?:'text'|'date'|'time'|'textarea'|'select';required?:boolean;options?:{value:string;label:string}[]};
type ModuleConfig={title:string;description:string;table:string;dateKey:string;fields:Field[];summaryKeys:string[];privacy:string};

const configs:Record<string,ModuleConfig>={
  aee:{title:'AEE · Sala de Recursos',description:'Planeje e registre os atendimentos, a frequência, as estratégias e as evidências de aprendizagem.',table:'aee_sessions',dateKey:'session_date',summaryKeys:['focus_area','objectives'],privacy:'O AEE complementa ou suplementa a escolarização. Registre objetivos, estratégias e resultados pedagógicos.' ,fields:[
    {key:'student_id',label:'Estudante',type:'select',required:true},
    {key:'session_date',label:'Data do atendimento',type:'date',required:true},
    {key:'start_time',label:'Horário de início',type:'time'},{key:'end_time',label:'Horário de término',type:'time'},
    {key:'attendance_status',label:'Frequência',type:'select',options:[{value:'presente',label:'Presente'},{value:'ausente_justificado',label:'Ausente – justificado'},{value:'ausente_nao_justificado',label:'Ausente – não justificado'},{value:'reposto',label:'Atendimento reposto'}]},
    {key:'focus_area',label:'Área / foco do atendimento',placeholder:'Ex.: comunicação, leitura, autonomia, tecnologia assistiva'},
    {key:'objectives',label:'Objetivos do atendimento',type:'textarea',required:true},
    {key:'strategies',label:'Estratégias e atividades realizadas',type:'textarea'},
    {key:'resources_used',label:'Recursos utilizados',type:'textarea'},
    {key:'observations',label:'Observações e evidências',type:'textarea'},
    {key:'next_steps',label:'Próximos passos',type:'textarea'}
  ]},
  'ensino-colaborativo':{title:'Ensino Colaborativo',description:'Registre planejamento conjunto, observações, orientações e ações de acessibilização em parceria com os professores da sala comum.',table:'collaborations',dateKey:'occurred_at',summaryKeys:['activity_type','description'],privacy:'O registro documenta parceria pedagógica; não é instrumento de fiscalização e não transfere a responsabilidade docente.',fields:[
    {key:'student_id',label:'Estudante (opcional)',type:'select'},
    {key:'activity_type',label:'Tipo de ação',type:'select',required:true,options:[{value:'planejamento_conjunto',label:'Planejamento conjunto'},{value:'observacao',label:'Observação pedagógica'},{value:'orientacao',label:'Orientação ao professor'},{value:'adaptacao',label:'Acessibilização / adaptação'},{value:'devolutiva',label:'Devolutiva'},{value:'atpc',label:'ATPC / formação'},{value:'outro',label:'Outra ação'}]},
    {key:'audience_type',label:'Abrangência',type:'select',options:[{value:'individual',label:'Individual'},{value:'coletiva',label:'Coletiva'}]},
    {key:'subject',label:'Componente curricular / turma',placeholder:'Ex.: Matemática – 7º ano A'},
    {key:'occurred_at',label:'Data da ação',type:'date',required:true},
    {key:'description',label:'Descrição da ação compartilhada',type:'textarea',required:true},
    {key:'strategies',label:'Estratégias e apoios combinados',type:'textarea'},
    {key:'outcome',label:'Resultados / encaminhamentos',type:'textarea'}
  ]},
  observacoes:{title:'Observação e barreiras',description:'Registre situações observadas, barreiras presentes no contexto e possibilidades de apoio.',table:'observation_records',dateKey:'observed_at',summaryKeys:['context','observed_situation'],privacy:'Descreva situações e contextos concretos. Evite rótulos, julgamentos ou atribuir a barreira ao estudante.',fields:[
    {key:'student_id',label:'Estudante (opcional)',type:'select'},
    {key:'observed_at',label:'Data da observação',type:'date',required:true},
    {key:'context',label:'Contexto observado',placeholder:'Ex.: sala comum, recreio, atividade em grupo'},
    {key:'observed_situation',label:'Situação observada',type:'textarea',required:true},
    {key:'identified_barriers',label:'Barreiras identificadas no contexto',type:'textarea'},
    {key:'student_strengths',label:'Potencialidades e interesses observados',type:'textarea'},
    {key:'participation_and_learning',label:'Participação e aprendizagem',type:'textarea'},
    {key:'possible_supports',label:'Possibilidades de apoio',type:'textarea'},
    {key:'shared_with_teacher',label:'Compartilhado com professor da sala comum',type:'select',options:[{value:'false',label:'Não'},{value:'true',label:'Sim'}]}
  ]},
  biblioteca:{title:'Biblioteca de Recursos',description:'Organize atividades, materiais acessíveis, estratégias e adaptações que podem ser reutilizadas.',table:'resource_library',dateKey:'created_at',summaryKeys:['category','description'],privacy:'Cadastre recursos pedagógicos e adaptações. Não inclua dados pessoais de estudantes nos materiais compartilhados.',fields:[
    {key:'title',label:'Nome do recurso',required:true},
    {key:'category',label:'Categoria',type:'select',options:[{value:'atividade',label:'Atividade'},{value:'jogo',label:'Jogo pedagógico'},{value:'comunicacao',label:'Comunicação alternativa'},{value:'visual',label:'Recurso visual / rotina'},{value:'tecnologia',label:'Tecnologia assistiva'},{value:'leitura',label:'Leitura e escrita'},{value:'matematica',label:'Matemática'},{value:'outro',label:'Outro'}]},
    {key:'target_area',label:'Área / habilidade',placeholder:'Ex.: alfabetização, comunicação, funções executivas'},
    {key:'description',label:'Descrição e objetivo',type:'textarea'},
    {key:'materials',label:'Materiais necessários',type:'textarea'},
    {key:'instructions',label:'Como utilizar',type:'textarea'},
    {key:'accessibility_adaptations',label:'Possibilidades de acessibilização',type:'textarea'},
    {key:'tags',label:'Palavras-chave',placeholder:'Ex.: DUA, TEA, DI, leitura, comunicação'}
  ]},
  agenda:{title:'Agenda e Atendimentos',description:'Organize compromissos, atendimentos, reuniões, observações e devolutivas.',table:'appointments',dateKey:'appointment_date',summaryKeys:['activity_type','participants'],privacy:'Registre somente informações necessárias à organização da rotina escolar.',fields:[
    {key:'student_id',label:'Estudante (opcional)',type:'select'},
    {key:'appointment_date',label:'Data',type:'date',required:true},
    {key:'start_time',label:'Início',type:'time'},{key:'end_time',label:'Término',type:'time'},
    {key:'activity_type',label:'Atividade / compromisso',required:true,placeholder:'Ex.: atendimento AEE, reunião com família, planejamento colaborativo'},
    {key:'location',label:'Local',placeholder:'Ex.: Sala de Recursos, sala comum'},
    {key:'participants',label:'Participantes',placeholder:'Profissionais e responsáveis envolvidos'},
    {key:'notes',label:'Observações',type:'textarea'},
    {key:'status',label:'Situação',type:'select',options:[{value:'planejado',label:'Planejado'},{value:'realizado',label:'Realizado'},{value:'cancelado',label:'Cancelado'}]}
  ]},
  relatorios:{title:'Relatórios e Indicadores',description:'Consolide o acompanhamento semanal, ações realizadas, pendências e encaminhamentos.',table:'weekly_reports',dateKey:'week_start',summaryKeys:['summary','actions_completed'],privacy:'O relatório deve refletir somente ações efetivamente realizadas e registros existentes. Revise antes de imprimir ou compartilhar.',fields:[
    {key:'week_start',label:'Início da semana',type:'date',required:true},
    {key:'week_end',label:'Fim da semana',type:'date',required:true},
    {key:'summary',label:'Síntese da semana',type:'textarea'},
    {key:'actions_completed',label:'Ações realizadas',type:'textarea'},
    {key:'pending_actions',label:'Ações pendentes',type:'textarea'},
    {key:'referrals',label:'Encaminhamentos e articulações',type:'textarea'}
  ]},
  solicitacoes:{title:'Solicitações e Encaminhamentos',description:'Acompanhe solicitações pedagógicas, pedidos de apoio e devolutivas.',table:'requests',dateKey:'requested_at',summaryKeys:['title','status'],privacy:'Registre a finalidade pedagógica, o responsável e os encaminhamentos sem inserir informações excessivas.',fields:[
    {key:'student_id',label:'Estudante (opcional)',type:'select'},
    {key:'title',label:'Assunto',required:true},
    {key:'description',label:'Descrição da solicitação',type:'textarea',required:true},
    {key:'due_date',label:'Prazo previsto',type:'date'},
    {key:'status',label:'Situação',type:'select',options:[{value:'aberta',label:'Aberta'},{value:'em_andamento',label:'Em andamento'},{value:'aguardando_retorno',label:'Aguardando retorno'},{value:'concluida',label:'Concluída'},{value:'cancelada',label:'Cancelada'}]},
    {key:'response',label:'Devolutiva / resposta',type:'textarea'}
  ]}
};

type Student={id:string;full_name:string;grade:string|null;class_id:string|null};
type RecordRow=Record<string,unknown>&{id:string};

export default function WorkspacePage(){
  const params=useParams<{module:string}>();
  const config=configs[params.module];
  const [students,setStudents]=useState<Student[]>([]);
  const [rows,setRows]=useState<RecordRow[]>([]);
  const [values,setValues]=useState<Record<string,string>>({});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [showForm,setShowForm]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const supabase=useMemo(()=>createClient(),[]);

  const load=useCallback(async()=>{
    if(!config){setLoading(false);return;}
    setLoading(true);setError('');
    const [list,studentList]=await Promise.all([
      supabase.from(config.table).select('*').order(config.dateKey,{ascending:false}).limit(100),
      supabase.from('students').select('id,full_name,grade,class_id').eq('active',true).order('full_name')
    ]);
    if(list.error){setError('Não foi possível carregar os registros deste módulo. Verifique as permissões.');setRows([]);}
    else setRows((list.data??[]) as RecordRow[]);
    setStudents((studentList.data??[]) as Student[]);
    setLoading(false);
  },[config,supabase]);

  useEffect(()=>{void load();},[load]);

  function openForm(){
    const initial:Record<string,string>={};
    config?.fields.forEach(field=>{initial[field.key]=field.type==='date'&&['session_date','observed_at','occurred_at','appointment_date','week_start','week_end'].includes(field.key)?new Date().toISOString().slice(0,10):'';});
    setValues(initial);setError('');setMessage('');setShowForm(true);
  }

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!config)return;
    setSaving(true);setError('');setMessage('');
    const {data:auth}=await supabase.auth.getUser();
    if(!auth.user){setError('Sua sessão expirou. Entre novamente.');setSaving(false);return;}
    const payload:Record<string,unknown>={owner_id:auth.user.id};
    config.fields.forEach(field=>{
      const value=values[field.key]??'';
      if(field.key==='shared_with_teacher')payload[field.key]=value==='true';
      else payload[field.key]=value.trim()||null;
    });
    const {error:insertError}=await supabase.from(config.table).insert(payload);
    if(insertError){setError('Não foi possível salvar. Confira os campos obrigatórios e tente novamente.');setSaving(false);return;}
    setMessage('Registro salvo com sucesso.');setShowForm(false);setSaving(false);await load();
  }

  async function remove(row:RecordRow){
    if(!window.confirm('Deseja excluir este registro?'))return;
    const {error:deleteError}=await supabase.from(config.table).delete().eq('id',row.id);
    if(deleteError){setError('Não foi possível excluir o registro.');return;}
    await load();
  }

  async function printRow(row:RecordRow){
    const {data:schoolRows,error:schoolError}=await supabase.from('schools').select('id,name,code,address,phone,email,logo_path').order('name');
    if(schoolError){setError('Não foi possível carregar os dados institucionais.');return;}
    let school=(schoolRows??[]).length===1?(schoolRows??[])[0]:null;
    const linkedStudent=row.student_id?students.find(item=>item.id===row.student_id):null;
    if(linkedStudent?.class_id){
      const {data:classRow}=await supabase.from('classes').select('school_id').eq('id',linkedStudent.class_id).maybeSingle();
      if(classRow?.school_id) school=(schoolRows??[]).find(item=>item.id===classRow.school_id)??null;
    }
    if(!school || !school.logo_path){
      setError('Este documento não pode ser emitido sem o cabeçalho institucional. Confira a unidade escolar e carregue o logotipo em Configurações → Dados Institucionais.');
      return;
    }
    const {data:logoData,error:logoError}=await supabase.storage.from('student-files').createSignedUrl(school.logo_path,3600);
    if(logoError||!logoData?.signedUrl){setError('Não foi possível carregar o logotipo institucional. Verifique o arquivo em Configurações.');return;}
    const { data: signerRows } = await supabase.from('document_signers').select('staff_id,sort_order').eq('document_type',params.module).eq('document_id',row.id).order('sort_order');
    const signerIds=(signerRows??[]).map(item=>item.staff_id);
    const { data: signerPeople } = signerIds.length ? await supabase.from('staff').select('id,full_name,role').in('id',signerIds) : {data:[]};
    const escapeHtml=(value:string)=>value.replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]??char));
    const signerMarkup=(signerRows??[]).map(item=>{const person=(signerPeople??[]).find(person=>person.id===item.staff_id);return person?'<div class="signature"><span></span><strong>'+escapeHtml(person.full_name)+'</strong><small>'+escapeHtml(person.role??'Profissional responsável')+'</small></div>':''}).join('');
    const lines: {label:string;value:string}[]=config.fields.map(field=>({label:field.label,value:field.key==='student_id'?(students.find(s=>s.id===row[field.key])?.full_name??'Estudante'):String(row[field.key]??'')})).filter(item=>item.value.length>0);
    const popup=window.open('','_blank','width=900,height=700');
    if(!popup){setError('Permita a abertura de janelas para imprimir o documento.');return;}
    const headerMarkup='<header class="institutional-header"><div class="institutional-crest"><svg viewBox="0 0 100 116" aria-label="Brasão do Estado de São Paulo"><path d="M50 3 61 22 83 17 72 38 92 52 70 60 73 84 50 73 27 84 30 60 8 52 28 38 17 17 39 22Z" fill="none" stroke="#111" stroke-width="2"/><path d="M24 48 76 48 76 87 50 105 24 87Z" fill="white" stroke="#111" stroke-width="2"/><text x="50" y="78" text-anchor="middle" font-size="30" fill="#111">SP</text></svg></div><div class="institutional-copy"><b>GOVERNO DO ESTADO DE SÃO PAULO</b><span>SECRETARIA DA EDUCAÇÃO</span><span>UNIDADE REGIONAL DE ENSINO CAMPINAS LESTE</span><strong>'+escapeHtml(school.name)+'</strong><span>'+escapeHtml(school.phone??'(19) 3209-0966')+' | ✉ '+escapeHtml(school.email??'E042614A@EDUCA.SP.GOV.BR')+'</span><span>⌖ '+escapeHtml(school.address??'Rua dos Iguás, 4 – Vila Costa e Silva – CEP 13081-110 – Campinas/SP')+'</span></div><div class="institutional-school-logo"><img src="'+escapeHtml(logoData.signedUrl)+'" alt="Logotipo da unidade escolar"></div></header>';
    popup.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(config.title)}</title><style>body{font:11pt Arial;color:#20364c;margin:18mm}.institutional-header{display:grid;grid-template-columns:76px minmax(0,1fr) 118px;gap:10px;align-items:center;text-align:left;margin:0 0 24px;padding:0 0 8px;border:0;color:#111}.institutional-crest{height:76px;border-right:2px solid #222;padding-right:8px}.institutional-crest svg{width:66px;height:76px}.institutional-copy{font-size:8px;line-height:1.25}.institutional-copy b,.institutional-copy strong,.institutional-copy span{display:block}.institutional-copy b,.institutional-copy strong{font-size:10px}.institutional-copy strong{margin-top:4px}.institutional-copy span{margin-top:2px}.institutional-school-logo{display:flex;align-items:center;justify-content:center}.institutional-school-logo img{display:block;max-width:116px;max-height:76px;object-fit:contain}h1{font-size:17px;color:#173550}h2{font-size:12px;color:#173550;border-bottom:1px solid #dce4eb;padding-bottom:6px}.field{margin:14px 0;break-inside:avoid}.field strong{display:block;color:#435568;margin-bottom:4px}.field p{white-space:pre-wrap;line-height:1.55;margin:0}.foot{border-top:1px solid #dce4eb;margin-top:24px;padding-top:8px;color:#68798a;font-size:9pt}.signatures{margin-top:36px;break-inside:avoid}.signature-grid{display:grid;grid-template-columns:1fr 1fr;gap:32px 20px;margin-top:30px}.signature{display:flex;flex-direction:column;align-items:center;text-align:center;break-inside:avoid}.signature span{width:90%;border-top:1px solid #334155;margin-bottom:7px}.signature strong{font-size:10pt}.signature small{font-size:9pt;color:#68798a;margin-top:3px}@page{size:A4;margin:14mm}</style></head><body>${headerMarkup}<h1>${escapeHtml(config.title)}</h1><h2>Registro</h2>${lines.map(item=>'<div class="field"><strong>'+escapeHtml(item.label)+'</strong><p>'+escapeHtml(item.value)+'</p></div>').join('')}<section class="signatures"><h2>Responsáveis e assinaturas</h2><div class="signature-grid">${signerMarkup||'<p>Responsáveis não selecionados.</p>'}</div></section><div class="foot">Documento emitido pelo INCLUir em ${new Date().toLocaleDateString('pt-BR')}</div></body></html>`);
    popup.document.close();
    popup.focus();
    popup.print();
  }

  if(!config)return <main className="students-page"><section className="students-list-panel"><h1>Módulo não encontrado</h1><Link href="/">Voltar ao Dashboard</Link></section></main>;

  return <main className="students-page">
    <header className="students-topbar"><Link href="/" className="students-back">← Dashboard</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    <section className="students-heading"><div><span className="students-eyebrow">GESTÃO DA EDUCAÇÃO ESPECIAL</span><h1>{config.title}</h1><p>{config.description}</p></div><button className="students-primary-button" type="button" onClick={()=>showForm?setShowForm(false):openForm()}>{showForm?'Fechar formulário':'+ Novo registro'}</button>{params.module==='ensino-colaborativo'&&<Link className="students-secondary-button" href="/documentos/modelos/termo-orientacao-apoio-colaborativo">Emitir Termo de Orientação</Link>}</section>
    <section className="students-summary"><div><span className="students-summary-label">Registros encontrados</span><strong>{rows.length}</strong></div><div><span className="students-summary-label">Estudantes cadastrados</span><strong>{students.length}</strong></div><div><span className="students-summary-label">Últimos registros</span><strong>{Math.min(rows.length,100)}</strong></div></section>
    {showForm&&<form className="student-form" onSubmit={submit}><div className="student-form-heading"><div><span className="students-eyebrow">NOVO REGISTRO</span><h2>{config.title}</h2></div></div><div className="student-form-grid">{config.fields.map(field=><label className={`student-field ${field.type==='textarea'?'student-field-wide':''}`} key={field.key}>{field.label}{field.type==='textarea'?<textarea rows={4} value={values[field.key]??''} onChange={event=>setValues(current=>({...current,[field.key]:event.target.value}))} placeholder={field.placeholder}/>:field.type==='select'?<select required={field.required} value={values[field.key]??''} onChange={event=>setValues(current=>({...current,[field.key]:event.target.value}))}><option value="">Selecione</option>{(field.key==='student_id'?students.map(s=>({value:s.id,label:s.full_name+(s.grade?' · '+s.grade:'' )})):field.options??[]).map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>:<input type={field.type??'text'} required={field.required} value={values[field.key]??''} onChange={event=>setValues(current=>({...current,[field.key]:event.target.value}))} placeholder={field.placeholder}/>}</label>)}</div><div className="student-form-actions"><button className="students-secondary-button" type="button" onClick={()=>setShowForm(false)}>Cancelar</button><button className="students-primary-button" type="submit" disabled={saving}>{saving?'Salvando…':'Salvar registro'}</button></div></form>}
    {error&&<p className="students-alert students-alert-error" role="alert">{error}</p>}{message&&<p className="students-alert students-alert-success" role="status">{message}</p>}
    <section className="students-list-panel"><div className="students-list-heading"><div><h2>Histórico de registros</h2><p>Até 100 registros mais recentes da sua conta.</p></div></div>
      {loading?<div className="students-empty">Carregando registros…</div>:rows.length===0?<div className="students-empty"><strong>Nenhum registro por enquanto</strong><p>Use “Novo registro” para começar. Não são inseridos dados fictícios automaticamente.</p></div>:<div className="workspace-record-list">{rows.map(row=><article className="workspace-record" key={row.id}><div className="workspace-record-main"><strong>{String(row[config.summaryKeys[0]]??'Registro')}</strong><p>{String(row[config.summaryKeys[1]]??'')}</p><small>{String(row[config.dateKey]??'').slice(0,10)||'Data não informada'}{row.student_id?' · '+(students.find(s=>s.id===row.student_id)?.full_name??'Estudante'):''}</small></div><DocumentSigners documentId={row.id} documentType={params.module}/><div className="workspace-record-actions"><button className="student-document-action" type="button" onClick={()=>void printRow(row)}>PDF / Imprimir</button><button className="student-document-delete" type="button" onClick={()=>void remove(row)}>Excluir</button></div></article>)}</div>}
    </section>
    <p className="students-safety-note"><strong>Orientação:</strong> {config.privacy}</p>
    <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Registros vinculados à sua conta</span></footer>
  </main>;
}
