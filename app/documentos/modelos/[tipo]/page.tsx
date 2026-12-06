'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DocumentSigners from '@/components/DocumentSigners';

type Student = { id: string; full_name: string; grade: string | null; class_id: string | null };
type School = { id: string; name: string; code: string | null; address: string | null; phone: string | null; email: string | null; logo_path: string | null };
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
  const [schools,setSchools] = useState<School[]>([]);
  const [studentId,setStudentId] = useState('');
  const [school,setSchool] = useState<School|null>(null);
  const [logoUrl,setLogoUrl] = useState('');
  const [selectedSigners,setSelectedSigners] = useState<{id:string;full_name:string;role:string|null}[]>([]);
  const [values,setValues] = useState<Record<string,string>>({});
  const [loading,setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.all([
      supabase.from('students').select('id,full_name,grade,class_id').order('full_name'),
      supabase.from('schools').select('id,name,code,address,phone,email,logo_path').order('name')
    ]).then(async ([studentsResult, schoolsResult]) => {
      if(!active) return;
      setStudents((studentsResult.data ?? []) as Student[]);
      const schoolRows = (schoolsResult.data ?? []) as School[];
      setSchools(schoolRows);
      if(schoolRows.length === 1) {
        const selected = schoolRows[0];
        setSchool(selected);
        if(selected.logo_path) {
          const {data} = await supabase.storage.from('student-files').createSignedUrl(selected.logo_path, 3600);
          if(active) setLogoUrl(data?.signedUrl ?? '');
        }
      }
      setLoading(false);
    });
    return () => { active = false; };
  },[supabase]);

  async function selectSchool(id:string) {
    const selected = schools.find(item => item.id === id) ?? null;
    setSchool(selected);
    setLogoUrl('');
    if(selected?.logo_path) {
      const {data} = await supabase.storage.from('student-files').createSignedUrl(selected.logo_path, 3600);
      setLogoUrl(data?.signedUrl ?? '');
    }
  }

  async function selectStudent(id:string) {
    setStudentId(id);
    const selected = students.find(item => item.id === id);
    if(selected) update('student', selected.full_name + (selected.grade ? ' – ' + selected.grade : ''));
    if(!selected?.class_id) { if(id) { setSchool(null); setLogoUrl(''); } return; }
    const {data:classRow} = await supabase.from('classes').select('school_id').eq('id', selected.class_id).maybeSingle();
    if(!classRow?.school_id) return;
    const {data:schoolRow} = await supabase.from('schools').select('id,name,code,address,phone,email,logo_path').eq('id', classRow.school_id).maybeSingle();
    if(!schoolRow) return;
    setSchool(schoolRow as School);
    if(schoolRow.logo_path) {
      const {data} = await supabase.storage.from('student-files').createSignedUrl(schoolRow.logo_path, 3600);
      setLogoUrl(data?.signedUrl ?? '');
    } else setLogoUrl('');
  }

  if(!template) return <main className="students-page"><h1>Modelo não encontrado</h1><Link href="/documentos">Voltar à Central de Documentos</Link></main>;

  const selectedStudent = students.find(s => s.id === studentId);
  function update(key:string,value:string) { setValues(current => ({...current,[key]:value})); }
  function displayValue(field:Field) {
    if(field.key === 'student' && selectedStudent) return selectedStudent.full_name + (selectedStudent.grade ? ' – ' + selectedStudent.grade : '');
    return values[field.key] || '________________________________________________';
  }

  return <main className="students-page">
    <header className="students-topbar no-print"><Link href="/documentos" className="students-back">← Central de Documentos</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    <section className="students-heading no-print"><div><span className="students-eyebrow">MODELO EDITÁVEL · EMISSÃO A4</span><h1>{template.title}</h1><p>{template.subtitle}</p></div><button className="students-primary-button" type="button" onClick={() => window.print()} disabled={!logoUrl}>Imprimir / Salvar em PDF</button></section>
    <section className="student-form no-print">
      <div className="student-form-heading"><div><h2>Identificação institucional</h2><p>Confira e complete os dados antes de emitir.</p></div></div>
      <div className="student-form-grid">
        {schools.length > 1 && <label className="student-field">Unidade escolar deste documento<select value={school?.id ?? ''} onChange={e=>void selectSchool(e.target.value)}><option value="">Selecione a escola</option>{schools.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        <div className="template-institution-preview">{logoUrl ? <img src={logoUrl} alt="Logotipo institucional da escola"/> : <span className="template-logo-missing">Logo não cadastrado</span>}<div><strong>{school?.name || 'Unidade escolar não identificada'}</strong><span>{school?.code ? 'Código SEDUC: '+school.code : 'Código não informado'}</span><span>{school?.address || 'Endereço não informado'}</span><span>{[school?.phone,school?.email].filter(Boolean).join(' · ') || 'Telefone e e-mail não informados'}</span></div></div>
        {!logoUrl && <p className="students-alert students-alert-error">Para emitir documentos com o padrão institucional, carregue o logotipo em Configurações → Dados Institucionais → Unidade escolar.</p>}
        {template.fields.some(f=>f.key==='student') && <label className="student-field">Selecionar estudante cadastrado<select value={studentId} onChange={e=>void selectStudent(e.target.value)}><option value="">Selecione (ou preencha o campo abaixo)</option>{students.map(s=><option key={s.id} value={s.id}>{s.full_name}{s.grade?' – '+s.grade:''}</option>)}</select></label>}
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
    <section className="no-print"><DocumentSigners documentId={null} documentType={slug} draft onChange={setSelectedSigners}/></section>
    <article className="template-print-sheet">
      <header className="template-print-header">{logoUrl ? <img src={logoUrl} alt="Logotipo institucional"/> : <span>LOGOTIPO NÃO CADASTRADO</span>}<div><strong>{school?.name || 'Unidade escolar não identificada'}</strong>{school?.code&&<span>Código SEDUC: {school.code}</span>}{school?.address&&<span>{school.address}</span>}{(school?.phone||school?.email)&&<span>{[school.phone,school.email].filter(Boolean).join(' · ')}</span>}</div></header>
      <div className="template-print-title"><h1>{template.title}</h1><p>{template.subtitle}</p></div>
      {template.fields.map(field=><section className="template-print-field" key={field.key}><strong>{field.label}</strong><p>{displayValue(field)}</p></section>)}
      <p className="template-print-date">{school?.address || ''} — {new Date().toLocaleDateString('pt-BR')}</p>
      <section className="template-print-signatures"><h2>Responsáveis e assinaturas</h2><div className="template-print-signature-grid">{selectedSigners.length ? selectedSigners.map(person=><div className="template-print-signature" key={person.id}><span></span><strong>{person.full_name}</strong><small>{person.role || 'Função não informada'}</small></div>) : <p>Responsáveis não selecionados para este documento.</p>}</div></section>
      <p className="template-print-note">Documento gerado como modelo editável. Conferir os dados institucionais e as normas internas antes de assinar ou protocolar.</p>
    </article>
    <style jsx>{`
      .template-print-sheet{display:none;background:#fff;color:#172b3d}
      .template-institution-preview{display:flex;align-items:center;gap:16px;padding:14px;border:1px solid #dce5e8;border-radius:12px;margin-bottom:14px}.template-institution-preview img{width:76px;height:76px;object-fit:contain}.template-institution-preview div{display:grid;gap:4px}.template-institution-preview span{font-size:12px;color:#64748b}.template-logo-missing{font-size:11px;color:#b45309;padding:10px;border:1px dashed #d97706;border-radius:8px}
      @media print{
        @page{size:A4;margin:18mm}
        body{background:#fff!important}
        .students-page{padding:0!important;background:#fff!important}
        .no-print{display:none!important}
        .template-print-sheet{display:block!important;font-family:Arial,sans-serif;font-size:11pt;line-height:1.45}
        .template-print-header{display:flex;align-items:center;gap:16px;border-bottom:2px solid #244a60;padding-bottom:12px;margin-bottom:24px}
        .template-print-header img{width:68px;height:68px;object-fit:contain}.template-print-header>span{font-size:8pt;color:#b45309}
        .template-print-header strong,.template-print-header span{display:block}
        .template-print-header span{font-size:9pt;color:#475569}
        .template-print-title{text-align:center;margin:22px 0}
        .template-print-title h1{font-size:15pt;text-transform:uppercase;margin:0}
        .template-print-title p{font-size:10pt;color:#475569}
        .template-print-field{margin:13px 0;break-inside:avoid}
        .template-print-field strong{font-size:10pt}
        .template-print-field p{white-space:pre-wrap;margin:4px 0 0;min-height:18px}
        .template-print-date{text-align:right;margin-top:30px}
        .template-print-signatures{margin-top:45px;break-inside:avoid}.template-print-signatures h2{font-size:11pt;text-align:center}.template-print-signature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:36px 24px;margin-top:30px}.template-print-signature{text-align:center;display:flex;flex-direction:column;align-items:center;break-inside:avoid}.template-print-signature span{width:90%;border-top:1px solid #334155;margin-bottom:7px}.template-print-signature strong{font-size:10pt}.template-print-signature small{font-size:9pt;color:#475569;margin-top:3px}
        .template-print-note{font-size:8pt;color:#64748b;border-top:1px solid #cbd5e1;padding-top:8px;margin-top:35px}
      }
    `}</style>
  </main>;
}
