'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DocumentSigners from '@/components/DocumentSigners';

type SchoolBrand = { name: string; code: string | null; address: string | null; phone: string | null; email: string | null; logoUrl: string | null };
type Field = { key: string; label: string; placeholder: string; type?: 'date' | 'text' | 'select'; options?: string[]; required?: boolean };
type Section = { title: string; description: string; fields: Field[] };
type Instrument = { title: string; subtitle: string; table: 'case_studies' | 'paee_records' | 'pei_records' | 'circumstantial_reports' | 'referral_records'; statusKey: string; statuses: { value: string; label: string }[]; sections: Section[]; note: string };

const instruments: Record<string, Instrument> = {
  'estudo-de-caso': {
    title: 'Estudo de Caso', subtitle: 'Compreensão do contexto, das potencialidades, das barreiras e dos apoios necessários.',
    table: 'case_studies', statusKey: 'status',
    statuses: [{value:'em_andamento',label:'Em andamento'},{value:'aguardando_informacoes',label:'Aguardando informações'},{value:'concluido',label:'Concluído'}],
    sections: [
      {title:'1. Potencialidades e participação',description:'Registre observações pedagógicas contextualizadas, sem pressupor informações não observadas.',fields:[
        {key:'strengths',label:'Potencialidades, interesses e formas de participação',placeholder:'O que o estudante demonstra, prefere, realiza e utiliza como apoio?'},
        {key:'learning_and_participation',label:'Aprendizagem e participação nos diferentes contextos',placeholder:'Descreva situações observadas na sala comum, AEE e demais ambientes.'},
        {key:'communication_and_interaction',label:'Comunicação e interação',placeholder:'Selecione a forma predominante.',type:'select',options:['Comunicação oral','Gestos e expressões corporais','Expressões faciais e apontar','Comunicação alternativa e aumentativa (CAA)','Combina diferentes formas de comunicação','Comunicação ainda não identificada','Outra forma / requer observação']},
        {key:'family_and_student_voice',label:'Escuta do estudante e da família',placeholder:'Registre o que foi efetivamente compartilhado.'}
      ]},
      {title:'2. Identificação de barreiras',description:'Considere as barreiras presentes no ambiente e nas práticas, não como características fixas do estudante.',fields:[
        {key:'accessibility_barriers',label:'Barreiras de acessibilidade e comunicação',placeholder:'Selecione a situação observada.',type:'select',options:['Não foram identificadas até o momento','Comunicação e acesso à informação','Acessibilidade arquitetônica e mobilidade','Acesso a materiais e recursos','Acesso a tecnologias e equipamentos','Mais de uma barreira identificada','Necessita de observação complementar']},
        {key:'curricular_barriers',label:'Barreiras curriculares e pedagógicas',placeholder:'Situações em que propostas, materiais, tempos ou avaliações dificultam o acesso e a participação.'},
        {key:'environmental_barriers',label:'Barreiras atitudinais e do ambiente',placeholder:'Aspectos do ambiente, organização, interações e atitudes que interferem na participação.'}
      ]},
      {title:'3. Apoios e acompanhamento',description:'Documente o que já foi tentado, o que funcionou e como será acompanhado.',fields:[
        {key:'supports_and_resources',label:'Apoios, recursos e acessibilizações necessários',placeholder:'Selecione o apoio principal previsto.',type:'select',options:['A definir após observação','Materiais acessíveis e recursos visuais','Comunicação alternativa e aumentativa','Tecnologia assistiva','Adequação de materiais e atividades','Apoio à mobilidade e acessibilidade física','Mediação e apoio à organização da rotina','Combinação de diferentes apoios']},
        {key:'strategies_already_tried',label:'Estratégias já utilizadas e resultados observados',placeholder:'Descreva estratégias e resultados sem generalizações.'},
        {key:'monitoring_plan',label:'Encaminhamentos e plano de acompanhamento',placeholder:'Ações, responsáveis envolvidos e aspectos a observar.'},
        {key:'observations',label:'Síntese do estudo',placeholder:'Síntese pedagógica baseada nos registros.'},
        {key:'pending_items',label:'Informações pendentes',placeholder:'O que ainda precisa ser observado ou consultado?'}
      ]}
    ],
    note:'O Estudo de Caso organiza informações para identificar barreiras, potencialidades e apoios. Não substitui avaliação clínica e não deve conter informações presumidas.'
  },
  paee: {
    title:'PAEE', subtitle:'Plano de Atendimento Educacional Especializado e acompanhamento dos apoios.',
    table:'paee_records', statusKey:'status',
    statuses:[{value:'em_elaboracao',label:'Em elaboração'},{value:'em_revisao',label:'Em revisão'},{value:'compartilhado',label:'Compartilhado'},{value:'em_acompanhamento',label:'Em acompanhamento'},{value:'concluido',label:'Concluído'}],
    sections:[
      {title:'1. Síntese pedagógica e habilidades',description:'Utilize as informações do Estudo de Caso e os registros observados.',fields:[
        {key:'version_label',label:'Identificação / período do PAEE',placeholder:'Ex.: PAEE – 1º semestre de 2027'},
        {key:'academic_skills',label:'Habilidades acadêmicas',placeholder:'Leitura, escrita, matemática e outras aprendizagens observadas.'},
        {key:'social_affective_skills',label:'Habilidades sociais e afetivas',placeholder:'Selecione a descrição que melhor representa as observações atuais.',type:'select',options:['Interage com diferentes colegas e adultos','Interage com grupo restrito de colegas','Interage principalmente com adultos','Prefere atividades individuais em alguns contextos','Interação varia conforme ambiente e proposta','Ainda não há informações suficientes']},
        {key:'daily_living_organization',label:'Vida diária e organização',placeholder:'Selecione a condição observada na rotina escolar.',type:'select',options:['Realiza a rotina com autonomia','Realiza com apoio pontual','Necessita de apoio frequente','Necessita de apoio contínuo','Autonomia varia conforme a atividade','Ainda não há informações suficientes']},
        {key:'communication_participation',label:'Comunicação e participação',placeholder:'Formas de comunicação e recursos que ampliam a participação.'}
      ]},
      {title:'2. Objetivos, apoios e estratégias',description:'Defina objetivos pedagógicos possíveis de acompanhar e estratégias vinculadas às necessidades identificadas.',fields:[
        {key:'goals',label:'Objetivos do AEE',placeholder:'Objetivos claros, observáveis e relacionados à eliminação de barreiras.'},
        {key:'learning_objectives',label:'Aprendizagens e habilidades a desenvolver',placeholder:'Habilidades prioritárias e evidências esperadas.'},
        {key:'supports',label:'Apoios e recursos necessários',placeholder:'Recursos de acessibilidade, tecnologia assistiva, comunicação e materiais.'},
        {key:'strategies',label:'Estratégias e propostas de atendimento',placeholder:'Atividades, mediações, recursos e articulação com a sala comum.'},
        {key:'service_frequency',label:'Organização e frequência do atendimento',placeholder:'Frequência, duração, formato individual ou em grupo, conforme definido pela escola.'}
      ]},
      {title:'3. Monitoramento',description:'Registre evidências para revisar o plano.',fields:[
        {key:'monitoring_evidence',label:'Evidências de aprendizagem e acompanhamento',placeholder:'Como será observado o avanço e a efetividade dos apoios?'},
        {key:'review_date',label:'Data prevista para revisão',placeholder:'',type:'date'}
      ]}
    ],
    note:'O PAEE organiza o atendimento educacional especializado. Ele complementa ou suplementa a escolarização e não substitui o currículo e o trabalho da sala comum.'
  },
  pei: {
    title:'PEI', subtitle:'Planejamento individualizado construído pelo professor da classe comum ou componente curricular, com apoio do professor especializado.',
    table:'pei_records', statusKey:'status',
    statuses:[{value:'pendente',label:'Pendente'},{value:'em_elaboracao',label:'Em elaboração'},{value:'concluido',label:'Concluído'},{value:'revisado',label:'Revisado'}],
    sections:[
      {title:'1. Identificação e corresponsabilidade',description:'O registro apoia a construção compartilhada do PEI e não transfere a responsabilidade docente.',fields:[
        {key:'responsible_teacher',label:'Professor responsável pelo componente / classe comum',placeholder:'Nome do professor responsável pelo PEI.'},
        {key:'subject',label:'Componente curricular',placeholder:'Ex.: Língua Portuguesa, Matemática ou todos os componentes.'},
        {key:'term',label:'Bimestre / período',placeholder:'Ex.: 1º bimestre'},
        {key:'school_year',label:'Ano letivo',placeholder:'Ex.: 2027'},
        {key:'student_strengths',label:'Potencialidades, interesses e conhecimentos do estudante',placeholder:'Conhecimentos prévios, interesses e habilidades observadas.'}
      ]},
      {title:'2. Acesso ao currículo e planejamento',description:'Descreva objetivos, estratégias e recursos que garantam acesso, participação e aprendizagem.',fields:[
        {key:'learning_objectives',label:'Objetivos de aprendizagem',placeholder:'Objetivos curriculares definidos pelo professor responsável.'},
        {key:'curriculum_access',label:'Acesso ao currículo e barreiras identificadas',placeholder:'Conteúdos, habilidades e barreiras de acesso.'},
        {key:'teaching_strategies',label:'Estratégias de ensino e flexibilizações',placeholder:'Estratégias, organização de tempos, agrupamentos, instruções e mediações.'},
        {key:'accessibility_resources',label:'Recursos de acessibilidade e materiais',placeholder:'Materiais acessíveis, comunicação alternativa, tecnologia assistiva e recursos.'},
        {key:'assessment_strategies',label:'Avaliação e evidências de aprendizagem',placeholder:'Como o estudante demonstrará o que aprendeu e como isso será registrado?'}
      ]},
      {title:'3. Acompanhamento e participação',description:'Registre a participação da família e a revisão do planejamento.',fields:[
        {key:'contribution',label:'Contribuição do professor especializado / Ensino Colaborativo',placeholder:'Orientações, recursos e apoios compartilhados.'},
        {key:'family_participation',label:'Participação da família e ciência',placeholder:'Registre a participação e a ciência, quando realizadas.'},
        {key:'review_date',label:'Data prevista para revisão',placeholder:'',type:'date'}
      ]}
    ],
    note:'O PEI deve ser elaborado pelo professor regente ou do componente curricular, com apoio do professor especializado. O INCLUir organiza a colaboração e o acompanhamento, sem substituir a responsabilidade do docente.'
  },
  'relatorio-circunstanciado': {
    title:'Relatório Circunstanciado', subtitle:'Registro descritivo do percurso escolar, da participação, das aprendizagens, dos apoios e dos encaminhamentos realizados.',
    table:'circumstantial_reports', statusKey:'status',
    statuses:[{value:'em_elaboracao',label:'Em elaboração'},{value:'em_revisao',label:'Em revisão'},{value:'concluido',label:'Concluído'}],
    sections:[
      {title:'1. Identificação do período e contexto',description:'Delimite o período a que se refere o relatório e descreva os contextos considerados.',fields:[
        {key:'reporting_period',label:'Período de referência',placeholder:'Ex.: 1º bimestre de 2027'},
        {key:'context_and_participation',label:'Contexto escolar e participação',placeholder:'Descreva a participação do estudante nos diferentes espaços, propostas e atividades.'}
      ]},
      {title:'2. Aprendizagens e potencialidades',description:'Registre evidências observadas, considerando as oportunidades de acesso e participação.',fields:[
        {key:'learning_and_development',label:'Aprendizagens e desenvolvimento no período',placeholder:'Registre aprendizagens, habilidades desenvolvidas e evidências concretas.'},
        {key:'strengths_and_interests',label:'Potencialidades, interesses e formas de expressão',placeholder:'Descreva interesses, iniciativas, conhecimentos e formas de participação.'}
      ]},
      {title:'3. Barreiras, apoios e estratégias',description:'Relacione as barreiras do contexto aos apoios e às estratégias utilizados.',fields:[
        {key:'barriers_and_supports',label:'Barreiras identificadas e apoios necessários',placeholder:'Descreva barreiras observadas e apoios para acesso, participação e aprendizagem.'},
        {key:'strategies_and_results',label:'Estratégias realizadas e resultados observados',placeholder:'Registre intervenções, recursos, acessibilizações e seus efeitos observados.'},
        {key:'family_and_school_participation',label:'Articulação com família e equipe escolar',placeholder:'Registre reuniões, escutas, planejamentos e ações compartilhadas efetivamente realizadas.'}
      ]},
      {title:'4. Síntese e recomendações',description:'Apresente uma síntese pedagógica fundamentada nos registros do período.',fields:[
        {key:'conclusions_and_recommendations',label:'Considerações finais e recomendações',placeholder:'Indique continuidade dos apoios, ajustes necessários e aspectos a acompanhar.'}
      ]}
    ],
    note:'Relatório pedagógico baseado em registros e evidências do período. Não substitui documentos clínicos nem deve incluir informações presumidas.'
  },
  encaminhamento: {
    title:'Encaminhamento', subtitle:'Registro pedagógico de encaminhamentos, articulações e providências solicitadas.',
    table:'referral_records', statusKey:'status',
    statuses:[{value:'em_elaboracao',label:'Em elaboração'},{value:'encaminhado',label:'Encaminhado'},{value:'aguardando_retorno',label:'Aguardando retorno'},{value:'respondido',label:'Respondido'},{value:'concluido',label:'Concluído'}],
    sections:[
      {title:'1. Identificação do encaminhamento',description:'Identifique a data, o destino e a finalidade do encaminhamento.',fields:[
        {key:'referral_date',label:'Data do encaminhamento',placeholder:'',type:'date'},
        {key:'destination',label:'Destinatário / serviço / setor',placeholder:'Informe a quem se destina o encaminhamento.'},
        {key:'purpose',label:'Finalidade do encaminhamento',placeholder:'Descreva objetivamente o motivo e o que se pretende articular.'}
      ]},
      {title:'2. Contextualização pedagógica',description:'Apresente informações necessárias e relacionadas ao contexto escolar.',fields:[
        {key:'pedagogical_context',label:'Contexto pedagógico',placeholder:'Descreva situações escolares relevantes para a finalidade do encaminhamento.'},
        {key:'relevant_observations',label:'Observações e registros relevantes',placeholder:'Inclua fatos observados, período e contextos. Evite hipóteses ou conclusões clínicas.'},
        {key:'actions_already_taken',label:'Ações e apoios já realizados pela escola',placeholder:'Registre estratégias, recursos, diálogo com equipe e família que foram efetivamente realizados.'}
      ]},
      {title:'3. Solicitação e acompanhamento',description:'Registre o que está sendo solicitado e como será acompanhado.',fields:[
        {key:'requested_providences',label:'Providências / articulações solicitadas',placeholder:'Especifique a orientação, avaliação institucional ou articulação solicitada.'},
        {key:'family_awareness',label:'Ciência e participação da família',placeholder:'Registre a ciência e a participação da família, quando ocorrerem.'},
        {key:'follow_up_and_return',label:'Acompanhamento e devolutiva',placeholder:'Registre prazo, retorno recebido e próximos passos, quando houver.'}
      ]}
    ],
    note:'O encaminhamento registra uma demanda de articulação. Não equivale a diagnóstico, não determina conduta de outro serviço e deve respeitar os fluxos institucionais.'
  }
};

export default function StudentInstrumentPage() {
  const params = useParams<{id:string; instrument:string}>();
  const router = useRouter();
  const studentId = params.id;
  const instrument = instruments[params.instrument];
  const [student,setStudent] = useState<{id:string;full_name:string;grade:string|null;registration_code:string|null;class_id:string|null}|null>(null);
  const [schoolBrand,setSchoolBrand] = useState<SchoolBrand|null>(null);
  const [values,setValues] = useState<Record<string,string>>({});
  const [status,setStatus] = useState('');
  const [recordId,setRecordId] = useState<string|null>(null);
  const [selectedSigners,setSelectedSigners] = useState<{id:string;full_name:string;role:string|null}[]>([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  const fields = useMemo(()=>instrument?.sections.flatMap(section=>section.fields)??[],[instrument]);

  const load = useCallback(async()=>{
    if(!instrument){setLoading(false);return;}
    setLoading(true);setError('');
    const supabase=createClient();
    const [studentResult,recordResult]=await Promise.all([
      supabase.from('students').select('id,full_name,grade,registration_code,class_id').eq('id',studentId).maybeSingle(),
      supabase.from(instrument.table).select('*').eq('student_id',studentId).order('created_at',{ascending:false}).limit(1).maybeSingle(),
    ]);
    if(studentResult.error||!studentResult.data){setError('Não foi possível localizar o estudante.');setStudent(null);setLoading(false);return;}
    setStudent(studentResult.data);
    const [classResult, schoolsResult] = await Promise.all([
      studentResult.data.class_id ? supabase.from('classes').select('school_id').eq('id',studentResult.data.class_id).maybeSingle() : Promise.resolve({data:null,error:null}),
      supabase.from('schools').select('id,name,code,address,phone,email,logo_path').order('created_at',{ascending:true})
    ]);
    const schoolRows = schoolsResult.data ?? [];
    const linkedSchoolId = classResult.data?.school_id;
    const selectedSchool = linkedSchoolId ? schoolRows.find(item=>item.id===linkedSchoolId) : schoolRows.length===1 ? schoolRows[0] : null;
    if(selectedSchool){
      let logoUrl:string|null=null;
      if(selectedSchool.logo_path){
        const {data:signedLogo}=await supabase.storage.from('student-files').createSignedUrl(selectedSchool.logo_path,3600);
        logoUrl=signedLogo?.signedUrl??null;
      }
      setSchoolBrand({name:selectedSchool.name,code:selectedSchool.code,address:selectedSchool.address,phone:selectedSchool.phone,email:selectedSchool.email,logoUrl});
    }else setSchoolBrand(null);
    const next:Record<string,string>={};
    fields.forEach(field=>{next[field.key]='';});
    if(recordResult.error){setError('Não foi possível carregar o registro.');}
    else if(recordResult.data){
      setRecordId(recordResult.data.id);
      setStatus(recordResult.data[instrument.statusKey]??instrument.statuses[0].value);
      fields.forEach(field=>{next[field.key]=recordResult.data[field.key]==null?'':String(recordResult.data[field.key]);});
    }else{setRecordId(null);setStatus(instrument.statuses[0].value);}
    setValues(next);setLoading(false);
  },[studentId,instrument,fields]);

  useEffect(()=>{void load();},[load]);

  function update(key:string,value:string){setValues(current=>({...current,[key]:value}));}

  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!instrument||!student)return;
    setSaving(true);setError('');setMessage('');
    const supabase=createClient();
    const {data:auth,error:authError}=await supabase.auth.getUser();
    if(authError||!auth.user){setError('Sua sessão expirou. Entre novamente.');setSaving(false);return;}
    const payload:Record<string,unknown>={owner_id:auth.user.id,student_id:student.id,[instrument.statusKey]:status,updated_at:new Date().toISOString()};
    fields.forEach(field=>{payload[field.key]=values[field.key]?.trim()||null;});
    const result=recordId
      ? await supabase.from(instrument.table).update(payload).eq('id',recordId).select('id').single()
      : await supabase.from(instrument.table).insert(payload).select('id').single();
    if(result.error){setError('Não foi possível salvar. Confira os campos e tente novamente.');setSaving(false);return;}
    setRecordId(result.data.id);setMessage('Registro salvo com sucesso.');setSaving(false);
  }

  function printDocument(){if(!schoolBrand?.logoUrl){setError('Para emitir este documento com o padrão institucional, carregue o logotipo em Configurações → Dados Institucionais.');return;}setError('');window.print();}

  if(!instrument)return <main className="students-page"><section className="students-list-panel"><h1>Módulo não encontrado</h1><Link href="/estudantes">Voltar</Link></section></main>;

  return <main className="students-page">
    <header className="students-topbar"><Link href={student?'/estudantes/'+studentId:'/estudantes'} className="students-back">← Cadastro do estudante</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    {loading?<section className="students-list-panel"><div className="students-empty">Carregando documento…</div></section>:student?<>
      <section className="students-heading"><div><span className="students-eyebrow">PRONTUÁRIO PEDAGÓGICO</span><h1>{instrument.title}</h1><p>{student.full_name} · {student.grade||'Ano/série não informado'} · RA: {student.registration_code||'Não informado'}</p></div><div className="anamnesis-heading-actions"><span className="student-status student-status-em_investigacao">{instrument.statuses.find(item=>item.value===status)?.label||'Em elaboração'}</span><button className="students-secondary-button print-action" type="button" onClick={printDocument}>Gerar PDF / Imprimir</button></div></section>
      <div className="anamnesis-intro"><strong>{instrument.title}</strong><p>{instrument.subtitle}</p><p>{instrument.note}</p></div>
      <article className="print-document" aria-label="Documento para impressão">
        <header className="print-document-header">{schoolBrand?.logoUrl?<img className="print-school-logo" src={schoolBrand.logoUrl} alt="Logotipo institucional"/>:<div className="print-document-brand">INCLUir</div>}<div><strong>REGISTRO PEDAGÓGICO · EDUCAÇÃO ESPECIAL</strong><span>{schoolBrand?.name||"Unidade escolar não identificada"}</span>{schoolBrand?.code&&<span>Código: {schoolBrand.code}</span>}{schoolBrand?.address&&<span>{schoolBrand.address}</span>}{schoolBrand?.phone&&<span>Telefone: {schoolBrand.phone}</span>}{schoolBrand?.email&&<span>{schoolBrand.email}</span>}<span>{instrument.title}</span></div></header>
        <section className="print-student-identification"><h2>Identificação do estudante</h2><p><strong>Estudante:</strong> {student.full_name}</p><p><strong>Ano / Série:</strong> {student.grade||'Não informado'} <strong>RA:</strong> {student.registration_code||'Não informado'}</p><p><strong>Situação:</strong> {instrument.statuses.find(item=>item.value===status)?.label||status}</p></section>
        {instrument.sections.map(section=><section className="print-anamnesis-section" key={section.title}><h2>{section.title}</h2>{section.fields.filter(field=>values[field.key]?.trim()).map(field=><div className="print-anamnesis-field" key={field.key}><h3>{field.label}</h3><p>{values[field.key]}</p></div>)}</section>)}
        <p className="print-document-note">{instrument.note}</p><section className="print-signatures"><h2>Responsáveis e assinaturas</h2><div className="print-signature-grid">{selectedSigners.length ? selectedSigners.map(person=><div className="print-signature" key={person.id}><span className="print-signature-line"/><strong>{person.full_name}</strong><small>{person.role||'Profissional responsável'}</small></div>) : <p>Responsáveis não selecionados.</p>}</div></section><footer className="print-document-footer"><span>INCLUir · Gestão da Educação Especial</span><span>Emitido em {new Date().toLocaleDateString('pt-BR')}</span></footer>
      </article>
      <form className="anamnesis-form" onSubmit={save}>
        <DocumentSigners documentId={recordId} documentType={params.instrument} onChange={setSelectedSigners}/>
        <section className="anamnesis-meta"><label className="student-field">Situação do documento<select value={status} onChange={event=>setStatus(event.target.value)}>{instrument.statuses.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></label></section>
        {instrument.sections.map(section=><section className="anamnesis-section" key={section.title}><div className="anamnesis-section-heading"><h2>{section.title}</h2><p>{section.description}</p></div><div className="anamnesis-fields">{section.fields.map(field=><label className="student-field" key={field.key}>{field.label}{field.type==='date'?<input type="date" value={values[field.key]||''} onChange={event=>update(field.key,event.target.value)}/>:field.type==='select'?<select value={values[field.key]||''} onChange={event=>update(field.key,event.target.value)}><option value="">Selecione uma opção</option>{(field.options||[]).map(option=><option key={option} value={option}>{option}</option>)}</select>:<textarea rows={4} value={values[field.key]||''} onChange={event=>update(field.key,event.target.value)} placeholder={field.placeholder}/>}</label>)}</div></section>)}
        <div className="anamnesis-actions"><button className="students-secondary-button" type="button" onClick={()=>router.push('/estudantes/'+studentId)}>Voltar ao prontuário</button><button className="students-primary-button" type="submit" disabled={saving}>{saving?'Salvando…':'Salvar documento'}</button></div>
      </form>
      {error&&<p className="students-alert students-alert-error" role="alert">{error}</p>}{message&&<p className="students-alert students-alert-success" role="status">{message}</p>}
    </>:<section className="students-list-panel"><div className="students-empty">Estudante não encontrado.</div></section>}
    <p className="students-safety-note"><strong>Confidencialidade:</strong> utilize registros objetivos, necessários ao planejamento educacional e baseados em informações observadas ou compartilhadas.</p>
    <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Documento pedagógico · 2026</span></footer>
  </main>;
}
