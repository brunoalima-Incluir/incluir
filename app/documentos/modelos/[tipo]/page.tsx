'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Student = { id: string; full_name: string; grade: string | null };
type Field = { key: string; label: string; placeholder?: string; type?: 'text' | 'date' | 'time' | 'textarea' | 'select'; options?: string[] };

const templates: Record<string, { title: string; subtitle: string; fields: Field[] }> = {
  memorando: { title: 'Memorando', subtitle: 'Comunicação administrativa interna', fields: [
    {key:'number',label:'Número do memorando',placeholder:'Ex.: 01/2026'}, {key:'recipient',label:'Destinatário',placeholder:'Nome, função ou setor'},
    {key:'sender',label:'Remetente',placeholder:'Nome e função'}, {key:'subject',label:'Assunto',placeholder:'Assunto do memorando'},
    {key:'date',label:'Data',type:'date'}, {key:'content',label:'Texto do memorando',type:'textarea',placeholder:'Apresente a solicitação, comunicação ou informação de forma objetiva.'}
  ]},
  'declaracao-comparecimento': { title:'Declaração de Comparecimento', subtitle:'Comprovação de presença na unidade escolar', fields:[
    {key:'person',label:'Nome da pessoa que compareceu',placeholder:'Nome completo'}, {key:'document',label:'Documento (opcional)',placeholder:'RG ou outro identificador, se necessário'},
    {key:'relationship',label:'Vínculo com o estudante',placeholder:'Responsável, familiar, profissional…'}, {key:'student',label:'Estudante relacionado (se aplicável)',placeholder:'Nome do estudante'},
    {key:'date',label:'Data do comparecimento',type:'date'}, {key:'start',label:'Horário de entrada',type:'time'}, {key:'end',label:'Horário de saída',type:'time'},
    {key:'purpose',label:'Finalidade do comparecimento',type:'textarea',placeholder:'Reunião, atendimento, orientação ou outro motivo.'}
  ]},
  'solicitacao-presenca': { title:'Solicitação de Presença', subtitle:'Convite ou solicitação formal para comparecimento à unidade escolar', fields:[
    {key:'person',label:'Destinatário / responsável',placeholder:'Nome completo'}, {key:'student',label:'Estudante',placeholder:'Nome completo e turma'},
    {key:'date',label:'Data sugerida',type:'date'}, {key:'time',label:'Horário sugerido',type:'time'}, {key:'place',label:'Local',placeholder:'Unidade escolar / sala'},
    {key:'purpose',label:'Assunto e justificativa',type:'textarea',placeholder:'Explique de forma objetiva o motivo da solicitação.'},
    {key:'contact',label:'Contato para confirmação',placeholder:'Telefone ou e-mail institucional'}
  ]},
  'registro-apoio-colaborativo': { title:'Registro de Apoio Colaborativo', subtitle:'Planejamento, orientação e ação compartilhada entre os profissionais', fields:[
    {key:'date',label:'Data do apoio',type:'date'}, {key:'time',label:'Horário',type:'text',placeholder:'Início e término'},
    {key:'teacher',label:'Professor(a) da sala comum / componente',placeholder:'Nome'}, {key:'specialist',label:'Professor(a) especializado(a)',placeholder:'Nome'},
    {key:'student',label:'Estudante(s) / turma(s)',placeholder:'Identificação necessária para o registro'}, {key:'context',label:'Contexto / atividade acompanhada',type:'textarea',placeholder:'Componente, proposta, ambiente e situação observada.'},
    {key:'barriers',label:'Barreiras observadas no contexto',type:'textarea',placeholder:'Descreva aspectos do ambiente, materiais, comunicação, organização ou proposta.'},
    {key:'actions',label:'Apoios, orientações e ações colaborativas realizadas',type:'textarea',placeholder:'Registre o que foi planejado ou realizado em conjunto.'},
    {key:'agreements',label:'Combinados e continuidade',type:'textarea',placeholder:'Responsáveis, prazos e aspectos a acompanhar.'}
  ]},
  'termo-orientacao-apoio-colaborativo': { title:'Termo de Orientação e Apoio Colaborativo', subtitle:'Formalização das orientações e contribuições pedagógicas compartilhadas no Ensino Colaborativo', fields:[
    {key:'date',label:'Data da orientação',type:'date'}, {key:'teacher',label:'Professor(a) da sala comum',placeholder:'Nome completo'},
    {key:'specialist',label:'Professor(a) especializado(a)',placeholder:'Nome completo'}, {key:'student',label:'Estudante (quando pertinente)',placeholder:'Nome do estudante'},
    {key:'class',label:'Turma / componente curricular',placeholder:'Ex.: 7º ano A – Matemática'},
    {key:'focus',label:'Foco da orientação',type:'select',options:['Estratégias pedagógicas inclusivas','Mapeamento da sala de aula','Adaptação ou flexibilização de atividades','Acessibilidade e tecnologia assistiva','Elaboração ou revisão do PEI','Identificação de barreiras à participação e aprendizagem','Avaliação inclusiva','Organização de recursos e materiais pedagógicos','Outras orientações']},
    {key:'context',label:'Contextualização da necessidade pedagógica',type:'textarea',placeholder:'Descreva objetivamente a situação que motivou a orientação, sem atribuir dificuldades ou barreiras exclusivamente ao estudante.'},
    {key:'guidance',label:'Orientações e contribuições compartilhadas',type:'textarea',placeholder:'Registre as sugestões, estratégias e contribuições apresentadas.'},
    {key:'strategies',label:'Estratégias e apoios acordados',type:'textarea',placeholder:'Descreva as ações que poderão ser desenvolvidas em parceria.'},
    {key:'resources',label:'Recursos e acessibilizações necessários',type:'textarea',placeholder:'Materiais, recursos visuais, tecnologia assistiva, organização do ambiente etc.'},
    {key:'agreements',label:'Combinados e responsabilidades compartilhadas',type:'textarea',placeholder:'Registre os combinados, respeitando as atribuições de cada profissional.'},
    {key:'followup',label:'Acompanhamento / devolutiva prevista',type:'textarea',placeholder:'Data ou período para retomada e aspectos a observar.'}
  ]},
  'autorizacao-aee': { title:'Autorização para atendimento no AEE', subtitle:'Sala de Recursos Multifuncionais / Itinerância – contraturno ou durante o horário escolar', fields:[
    {key:'student',label:'Nome do(a) estudante',placeholder:'Nome completo'}, {key:'grade',label:'Ano / turma',placeholder:'Ex.: 4º ano B'},
    {key:'responsible',label:'Nome do(a) responsável legal',placeholder:'Nome completo'}, {key:'relationship',label:'Grau de parentesco / vínculo',placeholder:'Mãe, pai, responsável legal…'},
    {key:'service',label:'Modalidade de atendimento',type:'select',options:['Sala de Recursos Multifuncionais','Atendimento por Itinerância AEE']},
    {key:'schedule',label:'Organização do atendimento',type:'select',options:['Contraturno','Durante o horário escolar – organização da escola PEI']},
    {key:'days',label:'Dias e horários previstos',placeholder:'A combinar com a unidade escolar'}, {key:'startDate',label:'Início previsto',type:'date'},
    {key:'information',label:'Informações e orientações à família',type:'textarea',placeholder:'Explique a organização, objetivos pedagógicos e canais de comunicação.'},
    {key:'decision',label:'Manifestação do(a) responsável',type:'select',options:['Autorizo a participação no atendimento descrito.','Não autorizo, neste momento, a participação no atendimento descrito.']}
  ]}
};

export default function DocumentTemplatePage() {
  const params = useParams<{tipo:string}>();
  const slug = String(params.tipo ?? '');
  const template = templates[slug];
  const supabase = useMemo(() => createClient(), []);
  const [students,setStudents] = useState<Student[]>([]);
  const [studentId,setStudentId] = useState('');
  const [school,setSchool] = useState('Unidade Escolar');
  const [schoolCode,setSchoolCode] = useState('');
  const [city,setCity] = useState('Campinas/SP');
  const [values,setValues] = useState<Record<string,string>>({});
  const [loading,setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void supabase.from('students').select('id,full_name,grade').order('full_name').then(({data}) => {
      if(active) { setStudents((data ?? []) as Student[]); setLoading(false); }
    });
    void supabase.from('school_settings').select('*').limit(1).maybeSingle().then(({data}) => {
      if(!active || !data) return;
      const row = data as Record<string,unknown>;
      const name = row.name ?? row.school_name;
      const code = row.code ?? row.school_code;
      const address = row.address ?? row.city;
      if(typeof name === 'string' && name.trim()) setSchool(name);
      if(typeof code === 'string') setSchoolCode(code);
      if(typeof address === 'string' && address.trim()) setCity(address);
    });
    return () => { active = false; };
  },[supabase]);

  if(!template) return <main className="students-page"><h1>Modelo não encontrado</h1><Link href="/documentos">Voltar à Central de Documentos</Link></main>;

  const selectedStudent = students.find(s => s.id === studentId);
  function update(key:string,value:string) { setValues(current => ({...current,[key]:value})); }
  function displayValue(field:Field) {
    if(field.key === 'student' && selectedStudent) return selectedStudent.full_name + (selectedStudent.grade ? ' – ' + selectedStudent.grade : '');
    return values[field.key] || '________________________________________________';
  }

  return <main className="students-page">
    <header className="students-topbar no-print"><Link href="/documentos" className="students-back">← Central de Documentos</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    <section className="students-heading no-print"><div><span className="students-eyebrow">MODELO EDITÁVEL · EMISSÃO A4</span><h1>{template.title}</h1><p>{template.subtitle}</p></div><button className="students-primary-button" type="button" onClick={() => window.print()}>Imprimir / Salvar em PDF</button></section>
    <section className="student-form no-print">
      <div className="student-form-heading"><div><h2>Identificação institucional</h2><p>Confira e complete os dados antes de emitir.</p></div></div>
      <div className="student-form-grid">
        <label className="student-field">Unidade escolar<input value={school} onChange={e=>setSchool(e.target.value)}/></label>
        <label className="student-field">Código da escola<input value={schoolCode} onChange={e=>setSchoolCode(e.target.value)} placeholder="Código SEDUC"/></label>
        <label className="student-field">Município / endereço<input value={city} onChange={e=>setCity(e.target.value)}/></label>
        {template.fields.some(f=>f.key==='student') && <label className="student-field">Selecionar estudante cadastrado<select value={studentId} onChange={e=>{setStudentId(e.target.value);const s=students.find(x=>x.id===e.target.value);if(s)update('student',s.full_name);}}><option value="">Selecione (ou preencha o campo abaixo)</option>{students.map(s=><option key={s.id} value={s.id}>{s.full_name}{s.grade?' – '+s.grade:''}</option>)}</select></label>}
      </div>
    </section>
    <section className="student-form no-print">
      <div className="student-form-heading"><div><h2>Preenchimento do documento</h2><p>Os campos são editáveis. Revise as informações e as assinaturas antes da emissão.</p></div></div>
      <div className="student-form-grid">
        {template.fields.map(field=><label className={`student-field ${field.type==='textarea'?'student-field-wide':''}`} key={field.key}>{field.label}
          {field.type==='textarea'?<textarea rows={4} value={values[field.key]??''} placeholder={field.placeholder} onChange={e=>update(field.key,e.target.value)}/>:field.type==='select'?<select value={values[field.key]??''} onChange={e=>update(field.key,e.target.value)}><option value="">Selecione</option>{field.options?.map(option=><option key={option}>{option}</option>)}</select>:<input type={field.type==='date'?'date':field.type==='time'?'time':'text'} value={values[field.key]??''} placeholder={field.placeholder} onChange={e=>update(field.key,e.target.value)}/>}
        </label>)}
      </div>
    </section>
    <article className="template-print-sheet">
      <header className="template-print-header"><div className="template-print-logo">INCLUir</div><div><strong>{school}</strong><span>Gestão da Educação Especial {schoolCode ? ' · Código SEDUC '+schoolCode : ''}</span><span>{city}</span></div></header>
      <div className="template-print-title"><h1>{template.title}</h1><p>{template.subtitle}</p></div>
      {template.fields.map(field=><section className="template-print-field" key={field.key}><strong>{field.label}</strong><p>{displayValue(field)}</p></section>)}
      <p className="template-print-date">{city} — {new Date().toLocaleDateString('pt-BR')}</p>
      <div className="template-print-signatures"><div>____________________________________<span>Assinatura / identificação do responsável</span></div><div>____________________________________<span>Assinatura / identificação do profissional responsável</span></div></div>
      <p className="template-print-note">Documento gerado como modelo editável. Conferir os dados institucionais e as normas internas antes de assinar ou protocolar.</p>
    </article>
    <style jsx>{`
      .template-print-sheet{display:none;background:#fff;color:#172b3d}
      @media print{
        @page{size:A4;margin:18mm}
        body{background:#fff!important}
        .students-page{padding:0!important;background:#fff!important}
        .no-print{display:none!important}
        .template-print-sheet{display:block!important;font-family:Arial,sans-serif;font-size:11pt;line-height:1.45}
        .template-print-header{display:flex;align-items:center;gap:16px;border-bottom:2px solid #244a60;padding-bottom:12px;margin-bottom:24px}
        .template-print-logo{width:66px;height:66px;border:2px solid #244a60;border-radius:12px;display:grid;place-items:center;font-weight:bold;color:#244a60}
        .template-print-header strong,.template-print-header span{display:block}
        .template-print-header span{font-size:9pt;color:#475569}
        .template-print-title{text-align:center;margin:22px 0}
        .template-print-title h1{font-size:15pt;text-transform:uppercase;margin:0}
        .template-print-title p{font-size:10pt;color:#475569}
        .template-print-field{margin:13px 0;break-inside:avoid}
        .template-print-field strong{font-size:10pt}
        .template-print-field p{white-space:pre-wrap;margin:4px 0 0;min-height:18px}
        .template-print-date{text-align:right;margin-top:30px}
        .template-print-signatures{display:grid;grid-template-columns:1fr 1fr;gap:25px;margin-top:60px;text-align:center;font-size:10pt}
        .template-print-signatures span{display:block;font-size:9pt;margin-top:6px}
        .template-print-note{font-size:8pt;color:#64748b;border-top:1px solid #cbd5e1;padding-top:8px;margin-top:35px}
      }
    `}</style>
  </main>;
}
