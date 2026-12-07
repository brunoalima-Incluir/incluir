'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DocumentSigners from '@/components/DocumentSigners';
import InstitutionalPrintHeader from '@/components/InstitutionalPrintHeader';

type SchoolBrand = { name: string; code: string | null; address: string | null; phone: string | null; email: string | null; logoUrl: string | null };
type Field = { key: string; label: string; placeholder: string; type?: 'date' | 'text' | 'select' | 'multi'; options?: string[]; required?: boolean };
type Section = { title: string; description: string; fields: Field[] };
type Instrument = { title: string; subtitle: string; table: 'case_studies' | 'paee_records' | 'pei_records' | 'circumstantial_reports' | 'referral_records'; statusKey: string; statuses: { value: string; label: string }[]; sections: Section[]; note: string; official?: boolean };

const instruments: Record<string, Instrument> = {
  'estudo-de-caso': {
    title: 'ANEXO II – ESTUDO DE CASO', subtitle: 'Instrumento oficial de levantamento das informações gerais, do nível de apoio e das informações coletadas sobre o estudante, a escola, a família e pelo Professor Especializado.',
    table: 'case_studies', statusKey: 'status', official: true,
    statuses: [{value:'em_andamento',label:'Em andamento'},{value:'aguardando_informacoes',label:'Aguardando informações'},{value:'concluido',label:'Concluído'}],
    sections: [
      {title:'I - Das informações gerais do estudante',description:'Dados pessoais, escolares, familiares e de contato. Os dados já cadastrados são sugeridos quando disponíveis e podem ser complementados.',fields:[
        {key:'study_date',label:'Data do Estudo de Caso',placeholder:'',type:'date'},
        {key:'student_name',label:'Nome do estudante',placeholder:'Nome completo'},
        {key:'birth_date',label:'Data de nascimento',placeholder:'',type:'date'},
        {key:'age',label:'Idade',placeholder:'Idade na data do estudo'},
        {key:'school_name',label:'Escola',placeholder:'Unidade escolar'},
        {key:'grade',label:'Ano/série',placeholder:'Ano/série'},
        {key:'shift',label:'Turno',placeholder:'Manhã, tarde, noite ou integral'},
        {key:'home_address',label:'Endereço residencial',placeholder:'Endereço informado pela família'},
        {key:'responsibles',label:'Responsáveis',placeholder:'Nome(s) do(s) responsável(is)'},
        {key:'family_phone',label:'Telefone para contato',placeholder:'Telefone(s) de contato'},
        {key:'emergency_contact',label:'Em caso de emergência, a quem contatar? (nome / telefone / WhatsApp / outros)',placeholder:'Nome e meios de contato'},
        {key:'eligible_services',label:'Estudante elegível aos serviços da Educação Especial',placeholder:'Selecione a(s) condição(ões) registrada(s) nos documentos escolares',type:'multi',options:['Deficiência Intelectual','Deficiência Visual','Deficiência Física','Deficiência Auditiva','Surdocegueira','Deficiência Múltipla','Altas Habilidades/Superdotação','Transtorno do Espectro Autista – TEA','Outros']},
        {key:'eligible_other',label:'Outros – especificar',placeholder:'Especifique, se necessário'}
      ]},
      {title:'II - Identificação do nível de apoio',description:'Selecione o nível indicado nos registros e observações pedagógicas. A indicação deve estar fundamentada no estudo do contexto e não ser presumida a partir de diagnóstico.',fields:[
        {key:'support_level',label:'Nível de Apoio',placeholder:'Selecione',type:'select',options:['Nível de Apoio 1','Nível de Apoio 2','Nível de Apoio 3']},
        {key:'support_level_observations',label:'Observações / justificativa pedagógica do nível de apoio',placeholder:'Descreva situações concretas em que o apoio é necessário, sua frequência e os contextos em que ocorre.'}
      ]},
      {title:'III - Informações coletadas do/sobre o estudante',description:'Registre a voz do estudante e as informações observadas em diferentes situações.',fields:[
        {key:'student_likes_school',label:'O estudante gosta da escola? Tem amigos? Tem um colega predileto?',placeholder:'Registre o que o estudante expressou e/ou o que foi observado.'},
        {key:'student_interests',label:'Quais atividades mais gosta de fazer? Quais são mais desafiadoras? Por quê?',placeholder:'Interesses, preferências e atividades que apresentam desafios.'},
        {key:'student_expresses_needs',label:'O estudante expressa necessidades, desejos e interesses? De que maneira?',placeholder:'Fala, gestos, expressões, CAA ou outras formas.'},
        {key:'student_requests_help',label:'Costuma pedir ajuda aos professores? Quando e em quais situações?',placeholder:'Descreva situações e formas de solicitação de ajuda.'},
        {key:'student_teacher_opinion',label:'Qual é a opinião do estudante sobre seus professores?',placeholder:'Registre a fala do estudante, quando disponível.'},
        {key:'student_satisfaction_supports',label:'Está satisfeito com os apoios e recursos de que dispõe? Desejaria outros?',placeholder:'Apoios existentes, percepção do estudante e eventuais solicitações.'}
      ]},
      {title:'IV - Informações coletadas da/sobre a escola',description:'Considere os diferentes espaços, atividades, práticas pedagógicas e interações da unidade escolar.',fields:[
        {key:'school_participation',label:'O estudante participa e interage nas atividades e nos espaços da escola? Se não, por quê?',placeholder:'Descreva os contextos de participação e as barreiras observadas.'},
        {key:'teacher_perceptions',label:'O que os professores regentes ou de componentes curriculares percebem sobre interesses e expectativas do estudante?',placeholder:'Registros e contribuições dos docentes.'},
        {key:'school_learning_profile',label:'Como os professores descrevem o desempenho escolar? Quais habilidades, potencialidades e desafios observam?',placeholder:'Descreva evidências e situações de aprendizagem.'},
        {key:'class_social_affective',label:'Como é o envolvimento afetivo e social da turma com o estudante?',placeholder:'Interações, vínculos e participação nas propostas.'},
        {key:'school_community_interaction',label:'Como a comunidade escolar percebe a interação do estudante com os colegas?',placeholder:'Registre informações contextualizadas.'},
        {key:'school_barriers',label:'Quais barreiras comunicacionais, arquitetônicas, atitudinais, pedagógicas ou outras interferem na participação?',placeholder:'Identifique barreiras no ambiente, nos materiais, nas práticas e nas relações.'}
      ]},
      {title:'V - Informações coletadas da/sobre a família e/ou responsáveis',description:'Registre informações compartilhadas pela família, sem julgamentos e sem completar lacunas por suposição.',fields:[
        {key:'family_school_opinion',label:'Qual é a opinião da família sobre a vida escolar do estudante?',placeholder:'Relato da família.'},
        {key:'family_school_involvement',label:'A família participa de reuniões, comemorações e demais atividades da escola?',placeholder:'Participação relatada e observada.'},
        {key:'family_rights_awareness',label:'A família conhece os direitos do estudante à educação inclusiva?',placeholder:'Registre o que foi compartilhado.'},
        {key:'family_identified_skills_needs',label:'Quais habilidades, necessidades e desafios a família identifica na vida pessoal e escolar?',placeholder:'Relato da família.'},
        {key:'family_expectations_learning',label:'Quais são as expectativas da família em relação ao desenvolvimento e à escolarização?',placeholder:'Expectativas relatadas.'},
        {key:'family_future_expectations',label:'Quais são as expectativas em relação ao futuro profissional e à inserção no mundo do trabalho?',placeholder:'Expectativas relatadas.'},
        {key:'family_emotional_regulation',label:'Como a família percebe as reações diante de frustração, cansaço ou mudanças na rotina? Quais estratégias utiliza?',placeholder:'Relato da família, com exemplos quando disponíveis.'},
        {key:'family_daily_needs',label:'A família informa particularidades sobre alimentação, higiene, comunicação, habilidades sociais ou outras áreas do cotidiano?',placeholder:'Registre somente as informações compartilhadas.'},
        {key:'clinical_followups',label:'O estudante realiza acompanhamento clínico ou terapêutico?',placeholder:'Registre se a família informou acompanhamento. Não presuma.'},
        {key:'clinical_specialty',label:'Especialidade',placeholder:'Especialidade informada pela família'},
        {key:'clinical_professional',label:'Profissional',placeholder:'Nome do profissional, se informado'},
        {key:'clinical_contact',label:'Contato do profissional',placeholder:'Telefone ou outro contato informado'},
        {key:'clinical_location',label:'Local do acompanhamento',placeholder:'Clínica, serviço ou local informado'},
        {key:'clinical_schedule',label:'Horário',placeholder:'Horário informado'},
        {key:'clinical_days',label:'Dias da semana / frequência',placeholder:'Dias e frequência informados pela família'},
        {key:'school_may_contact_professionals',label:'A escola poderá contatar os profissionais que acompanham o estudante?',placeholder:'Selecione',type:'select',options:['Sim','Não','Não informado']},
        {key:'school_contact_professionals_details',label:'Especificar / se não, justificar',placeholder:'Registre condições ou justificativa informada.'},
        {key:'professional_contact_email',label:'E-mail para contato',placeholder:'E-mail informado pela família'}
      ]},
      {title:'VI - Informações coletadas pelo Professor Especializado da Educação Especial durante o Estudo de Caso',description:'Registre observações pedagógicas, evidências e informações coletadas. Não substitua este levantamento por diagnóstico clínico.',fields:[
        {key:'literacy_stage',label:'Estágio do processo de alfabetização, quando pertinente',placeholder:'Selecione',type:'select',options:['Pré-silábico','Silábico','Silábico-alfabético','Alfabético','Não se aplica / não avaliado','Ainda não há evidências suficientes']},
        {key:'literacy_proficiency',label:'Proficiência em leitura e escrita – descrição pedagógica',placeholder:'Descreva o que o estudante realiza, em quais situações e com quais apoios. Registre evidências, sem inferências.'},
        {key:'math_proficiency',label:'Conhecimentos e habilidades matemáticas',placeholder:'Registre conhecimentos observados: contagem, reconhecimento numérico, relações, operações, resolução de situações-problema e apoios utilizados.'},
        {key:'motor_development',label:'Especificidades relacionadas ao desenvolvimento motor (coordenação fina ou ampla)',placeholder:'Descreva observações e implicações para o acesso às atividades, quando houver.'},
        {key:'communication_profile',label:'Como o estudante se comunica? Utiliza fala, gestos, comunicação alternativa ou outra forma?',placeholder:'Descreva formas de comunicação, situações de maior facilidade/dificuldade e recursos utilizados.'},
        {key:'accessibility_resources_needed',label:'Necessita de recursos de acessibilidade (materiais ampliados, letras maiores, contraste visual ou outros)?',placeholder:'Especifique recursos, contextos e finalidade pedagógica.'},
        {key:'specialized_teacher_observations',label:'Síntese das observações do Professor Especializado',placeholder:'Registre potencialidades, barreiras, estratégias já utilizadas e apoios que precisam ser analisados.'}
      ]}
    ],
    note:'Modelo estruturado conforme o ANEXO II da Resolução SEDUC nº 129/2025. O Estudo de Caso deve ser consolidado em relatório pedagógico contextualizado e individualizado, fundamentando o PAEE.'
  },
  paee: {
    title:'ANEXO III – PLANO DE ATENDIMENTO EDUCACIONAL ESPECIALIZADO / PAEE', subtitle:'Plano organizado a partir do Estudo de Caso, com indicação dos apoios, recursos, serviços, ações pedagógicas e articulação da comunidade escolar.',
    table:'paee_records', statusKey:'status', official:true,
    statuses:[{value:'em_elaboracao',label:'Em elaboração'},{value:'em_revisao',label:'Em revisão'},{value:'compartilhado',label:'Compartilhado'},{value:'em_acompanhamento',label:'Em acompanhamento'},{value:'concluido',label:'Concluído'}],
    sections:[
      {title:'I - Informações do estudante',description:'1. Dados pessoais e escolares. Informações sugeridas a partir do cadastro quando disponíveis.',fields:[
        {key:'student_name',label:'Nome completo',placeholder:'Nome do estudante'},
        {key:'birth_date',label:'Data de nascimento',placeholder:'',type:'date'},
        {key:'sex',label:'Sexo',placeholder:'Selecione',type:'select',options:['Feminino','Masculino','Não informado']},
        {key:'school_name',label:'Escola',placeholder:'Unidade escolar'},
        {key:'shift',label:'Turno',placeholder:'Manhã, tarde, noite ou integral'},
        {key:'class_name',label:'Turma',placeholder:'Turma'},
        {key:'grade',label:'Ano de escolaridade',placeholder:'Ano/série'},
        {key:'eligible_services',label:'Estudante elegível aos serviços da Educação Especial',placeholder:'Selecione a(s) opção(ões) registradas',type:'multi',options:['Deficiência Intelectual','Deficiência Visual','Deficiência Física','Deficiência Auditiva/Surdez','Surdocegueira','Deficiência Múltipla','Altas Habilidades/Superdotação','Transtorno do Espectro Autista – TEA']},
        {key:'support_level',label:'Nível de Apoio',placeholder:'Selecione',type:'select',options:['Nível 1','Nível 2','Nível 3']},
        {key:'student_observations',label:'Observações',placeholder:'Informações complementares pertinentes ao planejamento.'},
        {key:'service_organization',label:'Organização dos atendimentos (individual ou compartilhado)',placeholder:'Informe como será organizado o atendimento.'},
        {key:'service_days_time_period',label:'Dias da semana, horário e período de atendimento',placeholder:'Dias, horários, duração e meses de início e término.'}
      ]},
      {title:'II - Informações identificadas no Estudo de Caso',description:'Faça um breve relato do que foi observado no Estudo de Caso. Este campo deve sintetizar o documento de origem, sem contradizê-lo.',fields:[
        {key:'case_study_summary',label:'Síntese do Estudo de Caso',placeholder:'Potencialidades, interesses, formas de participação, barreiras identificadas e apoios que fundamentam o plano.'}
      ]},
      {title:'III - Apoios, Recursos e Serviços',description:'A partir do Estudo de Caso, analise e indique os serviços que devem ser disponibilizados conforme a necessidade do estudante.',fields:[
        {key:'services_indicated',label:'Serviços e recursos indicados',placeholder:'Selecione os itens pertinentes ao estudante',type:'multi',options:['Recursos Pedagógicos, de Acessibilidade e de Tecnologia Assistiva','Professor de Libras ou Professor interlocutor de Libras','Professor Instrutor-mediador ou Guia-intérprete','Serviço de Profissional de Apoio Escolar']},
        {key:'pae_support_activities',label:'Atividades e necessidades de apoio – Profissional de Apoio Escolar, quando indicado',placeholder:'Selecione somente as atividades para as quais há necessidade identificada',type:'multi',options:['Alimentação no cotidiano escolar','Higiene pessoal, íntima e bucal / utilização do banheiro','Locomoção nos ambientes escolares e espaços alternativos','Autocuidado no cotidiano escolar','Mediação e auxílio à superação de desafios gerais relacionados às atividades escolares','Suporte à comunicação e à interação social','Instrumentos para oportunizar a socialização']},
        {key:'support_reasons',label:'Descrever os motivos para indicação do apoio',placeholder:'Justifique cada apoio a partir das barreiras e necessidades observadas no contexto escolar.'},
        {key:'academic_skills',label:'Habilidades acadêmicas a desenvolver no AEE',placeholder:'Habilidades e potencialidades prioritárias, em caráter complementar ou suplementar ao currículo.'},
        {key:'social_affective_skills',label:'Habilidades sociais e afetivas a desenvolver no AEE',placeholder:'Objetivos relacionados à comunicação, interação, participação, autorregulação e vínculos, conforme o Estudo de Caso.'},
        {key:'daily_living_organization',label:'Habilidades de vida diária e organização',placeholder:'Objetivos relacionados à autonomia, organização, autocuidado e participação na rotina escolar, quando pertinentes.'},
        {key:'skills_to_develop',label:'Descrever as habilidades que serão desenvolvidas durante o AEE, de forma complementar ou suplementar ao currículo',placeholder:'Habilidades específicas, objetivos observáveis e relação com as barreiras identificadas.'},
        {key:'aee_strategies',label:'Descrever as estratégias utilizadas para desenvolver as habilidades no AEE (Sala de Recursos ou Modalidade Itinerante)',placeholder:'Estratégias, atividades, mediações, recursos e formas de acompanhamento.'},
        {key:'bimester_1',label:'Planejamento bimestral – 1º Bimestre',placeholder:'Ações pedagógicas propostas para promover a aprendizagem.'},
        {key:'bimester_2',label:'Planejamento bimestral – 2º Bimestre',placeholder:'Ações pedagógicas propostas para promover a aprendizagem.'},
        {key:'bimester_3',label:'Planejamento bimestral – 3º Bimestre',placeholder:'Ações pedagógicas propostas para promover a aprendizagem.'},
        {key:'bimester_4',label:'Planejamento bimestral – 4º Bimestre',placeholder:'Ações pedagógicas propostas para promover a aprendizagem.'},
        {key:'classroom_teacher_contributions',label:'Em relação ao Professor Regente de classes/turmas ou professor de componentes curriculares',placeholder:'Informações, orientações e contribuições necessárias à atuação do professor.'},
        {key:'collaborative_teaching_contributions',label:'Em relação ao Projeto Ensino Colaborativo realizado no turno escolar',placeholder:'Informações necessárias e articulações com o Professor Especializado atuante no Ensino Colaborativo.'},
        {key:'management_team_contributions',label:'Em relação à equipe gestora e outros profissionais da Escola',placeholder:'Contribuições necessárias da gestão, GOE, PAE, merenda e demais profissionais, conforme o caso.'},
        {key:'materials_accessibility_technology',label:'Materiais pedagógicos, recursos de acessibilidade e tecnologias assistivas a adaptar ou disponibilizar',placeholder:'Descreva os recursos e como garantirão o acesso aos conteúdos curriculares.'},
        {key:'pdde_purchases',label:'Materiais e equipamentos a serem adquiridos pela Escola por meio do PDDE-Paulista',placeholder:'Indique materiais/equipamentos e a justificativa pedagógica. Se não houver indicação, registre.'},
        {key:'school_barrier_measures',label:'Quais medidas a escola deve implementar para superar as barreiras identificadas no Estudo de Caso?',placeholder:'Medidas, responsáveis envolvidos e acompanhamento.'},
        {key:'legal_guardian_name',label:'Ciência do responsável legal – nome',placeholder:'Nome completo do responsável legal'}
      ]}
    ],
    note:'Modelo estruturado conforme o ANEXO III da Resolução SEDUC nº 129/2025 e o modelo orientador de PAEE disponibilizado pela rede. O plano deve orientar as ações da comunidade escolar e ser atualizado conforme o acompanhamento do estudante.'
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
  const [importId,setImportId] = useState<string|null>(null);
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
    if(instrument.official){
      next.student_name=studentResult.data.full_name??'';
      next.grade=studentResult.data.grade??'';
      next.school_name=selectedSchool?.name??'';
    }
    if(recordResult.error){setError('Não foi possível carregar o registro.');}
    else if(recordResult.data){
      setRecordId(recordResult.data.id);
      setStatus(recordResult.data[instrument.statusKey]??instrument.statuses[0].value);
      const savedOfficialData=recordResult.data.official_data && typeof recordResult.data.official_data==='object' ? recordResult.data.official_data as Record<string,unknown> : {};
      fields.forEach(field=>{const saved=savedOfficialData[field.key]??recordResult.data[field.key];next[field.key]=saved==null?'':String(saved);});
    }else{setRecordId(null);setStatus(instrument.statuses[0].value);}
    if(importId){
      const {data:importRow}=await supabase.from('document_imports').select('target_instrument,suggested_fields').eq('id',importId).eq('student_id',studentId).maybeSingle();
      if(importRow && importRow.target_instrument===params.instrument){
        const suggestions=importRow.suggested_fields as {fields?:{key:string;value:string}[]};
        (suggestions.fields??[]).forEach(item=>{
          if(fields.some(field=>field.key===item.key) && !next[item.key]?.trim()) next[item.key]=item.value;
        });
        setMessage('Sugestões da IA carregadas nos campos vazios. Revise cada informação antes de salvar.');
      }
    }
    setValues(next);setLoading(false);
  },[studentId,instrument,fields,importId,params.instrument]);

  useEffect(()=>{setImportId(new URLSearchParams(window.location.search).get('importId'));},[]);
  useEffect(()=>{void load();},[load]);

  function update(key:string,value:string){setValues(current=>({...current,[key]:value}));}

  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!instrument||!student)return;
    setSaving(true);setError('');setMessage('');
    const supabase=createClient();
    const {data:auth,error:authError}=await supabase.auth.getUser();
    if(authError||!auth.user){setError('Sua sessão expirou. Entre novamente.');setSaving(false);return;}
    const payload:Record<string,unknown>={owner_id:auth.user.id,student_id:student.id,[instrument.statusKey]:status,updated_at:new Date().toISOString()};
    if(instrument.official){payload.official_data=values;}
    else fields.forEach(field=>{payload[field.key]=values[field.key]?.trim()||null;});
    const result=recordId
      ? await supabase.from(instrument.table).update(payload).eq('id',recordId).select('id').single()
      : await supabase.from(instrument.table).insert(payload).select('id').single();
    if(result.error){setError('Não foi possível salvar. Confira os campos e tente novamente.');setSaving(false);return;}
    setRecordId(result.data.id);
    if(importId){await supabase.from('document_imports').update({status:'aplicado',applied_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',importId);}
    setMessage('Registro salvo com sucesso.');setSaving(false);
  }

  function printDocument(){if(!schoolBrand?.logoUrl){setError('Para emitir este documento com o padrão institucional, carregue o logotipo em Configurações → Dados Institucionais.');return;}setError('');window.print();}

  if(!instrument)return <main className="students-page"><section className="students-list-panel"><h1>Módulo não encontrado</h1><Link href="/estudantes">Voltar</Link></section></main>;

  return <main className="students-page">
    <header className="students-topbar"><Link href={student?'/estudantes/'+studentId:'/estudantes'} className="students-back">← Cadastro do estudante</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    {loading?<section className="students-list-panel"><div className="students-empty">Carregando documento…</div></section>:student?<>
      <section className="students-heading"><div><span className="students-eyebrow">PRONTUÁRIO PEDAGÓGICO</span><h1>{instrument.title}</h1><p>{student.full_name} · {student.grade||'Ano/série não informado'} · RA: {student.registration_code||'Não informado'}</p></div><div className="anamnesis-heading-actions"><span className="student-status student-status-em_investigacao">{instrument.statuses.find(item=>item.value===status)?.label||'Em elaboração'}</span><button className="students-secondary-button print-action" type="button" onClick={printDocument}>Gerar PDF / Imprimir</button></div></section>
      <div className="anamnesis-intro"><strong>{instrument.title}</strong><p>{instrument.subtitle}</p><p>{instrument.note}</p></div>
      <article className="print-document" aria-label="Documento para impressão">
        <InstitutionalPrintHeader school={schoolBrand}/>
        <section className="print-student-identification"><h2>Identificação do estudante</h2><p><strong>Estudante:</strong> {student.full_name}</p><p><strong>Ano / Série:</strong> {student.grade||'Não informado'} <strong>RA:</strong> {student.registration_code||'Não informado'}</p><p><strong>Situação:</strong> {instrument.statuses.find(item=>item.value===status)?.label||status}</p></section>
        {instrument.sections.map(section=><section className="print-anamnesis-section" key={section.title}><h2>{section.title}</h2>{section.fields.filter(field=>values[field.key]?.trim()).map(field=><div className="print-anamnesis-field" key={field.key}><h3>{field.label}</h3><p>{field.type==='multi'?values[field.key].split('|').filter(Boolean).join('; '):values[field.key]}</p></div>)}</section>)}
        <p className="print-document-note">{instrument.note}</p><section className="print-signatures"><h2>{params.instrument==='estudo-de-caso'?'VII - Assinaturas':'Assinaturas'}</h2><div className="print-signature-grid">{selectedSigners.length ? selectedSigners.map(person=><div className="print-signature" key={person.id}><span className="print-signature-line"/><strong>{person.full_name}</strong><small>{person.role||'Profissional responsável'}</small></div>) : <p>Profissionais responsáveis não selecionados.</p>}{params.instrument==='paee'&&<div className="print-signature"><span className="print-signature-line"/><strong>{values.legal_guardian_name||'Responsável legal'}</strong><small>Ciência do responsável legal</small></div>}</div></section><footer className="print-document-footer"><span>INCLUir · Gestão da Educação Especial</span><span>Emitido em {new Date().toLocaleDateString('pt-BR')}</span></footer>
      </article>
      <form className="anamnesis-form" onSubmit={save}>
        <DocumentSigners documentId={recordId} documentType={params.instrument} onChange={setSelectedSigners}/>
        <section className="anamnesis-meta"><label className="student-field">Situação do documento<select value={status} onChange={event=>setStatus(event.target.value)}>{instrument.statuses.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></label></section>
        {instrument.sections.map(section=><section className="anamnesis-section" key={section.title}><div className="anamnesis-section-heading"><h2>{section.title}</h2><p>{section.description}</p></div><div className="anamnesis-fields">{section.fields.map(field=><label className="student-field" key={field.key}>{field.label}{field.type==='date'?<input type="date" value={values[field.key]||''} onChange={event=>update(field.key,event.target.value)}/>:field.type==='select'?<select value={values[field.key]||''} onChange={event=>update(field.key,event.target.value)}><option value="">Selecione uma opção</option>{(field.options||[]).map(option=><option key={option} value={option}>{option}</option>)}</select>:field.type==='multi'?<div className="instrument-checkbox-grid">{(field.options||[]).map(option=><label key={option}><input type="checkbox" checked={(values[field.key]||'').split('|').includes(option)} onChange={event=>{const selected=(values[field.key]||'').split('|').filter(Boolean);const next=event.target.checked?[...selected,option]:selected.filter(item=>item!==option);update(field.key,next.join('|'));}}/><span>{option}</span></label>)}</div>:<textarea rows={4} value={values[field.key]||''} onChange={event=>update(field.key,event.target.value)} placeholder={field.placeholder}/>}</label>)}</div></section>)}
        <div className="anamnesis-actions"><button className="students-secondary-button" type="button" onClick={()=>router.push('/estudantes/'+studentId)}>Voltar ao prontuário</button><button className="students-primary-button" type="submit" disabled={saving}>{saving?'Salvando…':'Salvar documento'}</button></div>
      </form>
      {error&&<p className="students-alert students-alert-error" role="alert">{error}</p>}{message&&<p className="students-alert students-alert-success" role="status">{message}</p>}
    </>:<section className="students-list-panel"><div className="students-empty">Estudante não encontrado.</div></section>}
    <style jsx>{`.instrument-checkbox-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}.instrument-checkbox-grid label{display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border:1px solid #dce5e8;border-radius:8px;font-size:13px;font-weight:500}.instrument-checkbox-grid input{margin-top:2px;accent-color:#1c6570}@media(max-width:640px){.instrument-checkbox-grid{grid-template-columns:1fr}}`}</style>
    <p className="students-safety-note"><strong>Confidencialidade:</strong> utilize registros objetivos, necessários ao planejamento educacional e baseados em informações observadas ou compartilhadas.</p>
    <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Documento pedagógico · 2026</span></footer>
  </main>;
}
