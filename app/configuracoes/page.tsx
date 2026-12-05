'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type School={id:string;name:string;code:string|null;address:string|null};
type ClassRow={id:string;name:string;grade:string|null;shift:string|null;school_year:number};
type StaffRow={id:string;full_name:string;role:string|null;email:string|null;active:boolean};

export default function SettingsPage(){
  const supabase=useMemo(()=>createClient(),[]);
  const [schools,setSchools]=useState<School[]>([]);
  const [classes,setClasses]=useState<ClassRow[]>([]);
  const [staff,setStaff]=useState<StaffRow[]>([]);
  const [schoolId,setSchoolId]=useState('');
  const [schoolName,setSchoolName]=useState('');
  const [schoolCode,setSchoolCode]=useState('');
  const [schoolAddress,setSchoolAddress]=useState('');
  const [className,setClassName]=useState('');
  const [grade,setGrade]=useState('');
  const [shift,setShift]=useState('Manhã');
  const [staffName,setStaffName]=useState('');
  const [staffRole,setStaffRole]=useState('Professor(a) da sala comum');
  const [staffEmail,setStaffEmail]=useState('');
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');

  const load=useCallback(async()=>{
    setLoading(true);setError('');
    const [schoolResult,classResult,staffResult]=await Promise.all([
      supabase.from('schools').select('id,name,code,address').order('name'),
      supabase.from('classes').select('id,name,grade,shift,school_year').order('name'),
      supabase.from('staff').select('id,full_name,role,email,active').eq('active',true).order('full_name')
    ]);
    if(schoolResult.error||classResult.error||staffResult.error)setError('Não foi possível carregar todas as configurações.');
    const nextSchools=(schoolResult.data??[]) as School[];
    setSchools(nextSchools);setClasses((classResult.data??[]) as ClassRow[]);setStaff((staffResult.data??[]) as StaffRow[]);
    setSchoolId(current=>current||nextSchools[0]?.id||'');
    setLoading(false);
  },[supabase]);
  useEffect(()=>{void load();},[load]);

  async function addSchool(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSaving(true);setError('');setMessage('');
    const {error:saveError}=await supabase.from('schools').insert({name:schoolName.trim(),code:schoolCode.trim()||null,address:schoolAddress.trim()||null});
    if(saveError)setError('Não foi possível cadastrar a escola.');else{setSchoolName('');setSchoolCode('');setSchoolAddress('');setMessage('Escola cadastrada.');await load();}
    setSaving(false);
  }
  async function addClass(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSaving(true);setError('');setMessage('');
    const {error:saveError}=await supabase.from('classes').insert({school_id:schoolId||null,name:className.trim(),grade:grade.trim()||null,shift,school_year:new Date().getFullYear()});
    if(saveError)setError('Não foi possível cadastrar a turma.');else{setClassName('');setGrade('');setMessage('Turma cadastrada.');await load();}
    setSaving(false);
  }
  async function addStaff(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSaving(true);setError('');setMessage('');
    const {error:saveError}=await supabase.from('staff').insert({school_id:schoolId||null,full_name:staffName.trim(),role:staffRole,email:staffEmail.trim()||null});
    if(saveError)setError('Não foi possível cadastrar o profissional.');else{setStaffName('');setStaffEmail('');setMessage('Profissional cadastrado.');await load();}
    setSaving(false);
  }

  return <main className="students-page">
    <header className="students-topbar"><Link href="/" className="students-back">← Dashboard</Link><span className="students-brand"><span className="students-brand-symbol"/> INCLUir</span></header>
    <section className="students-heading"><div><span className="students-eyebrow">ADMINISTRAÇÃO DO AMBIENTE</span><h1>Configurações</h1><p>Cadastre a unidade escolar, turmas e profissionais envolvidos no acompanhamento.</p></div></section>
    {error&&<p className="students-alert students-alert-error" role="alert">{error}</p>}{message&&<p className="students-alert students-alert-success" role="status">{message}</p>}
    {loading?<section className="students-list-panel"><div className="students-empty">Carregando configurações…</div></section>:<>
      <section className="student-form"><div className="student-form-heading"><div><span className="students-eyebrow">DADOS INSTITUCIONAIS</span><h2>Unidade escolar</h2></div></div>
        {schools.length>0&&<div className="student-field" style={{maxWidth:520,marginBottom:18}}>Escola selecionada<select value={schoolId} onChange={event=>setSchoolId(event.target.value)}>{schools.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>}
        <form onSubmit={addSchool}><div className="student-form-grid"><label className="student-field">Nome da escola *<input value={schoolName} onChange={event=>setSchoolName(event.target.value)} required placeholder="Nome da unidade escolar"/></label><label className="student-field">Código da escola<input value={schoolCode} onChange={event=>setSchoolCode(event.target.value)} placeholder="Código CIE / INEP"/></label><label className="student-field student-field-wide">Endereço<input value={schoolAddress} onChange={event=>setSchoolAddress(event.target.value)} placeholder="Endereço institucional"/></label></div><div className="student-form-actions"><button className="students-primary-button" type="submit" disabled={saving}>{saving?'Salvando…':'Cadastrar escola'}</button></div></form>
      </section>
      <section className="student-form"><div className="student-form-heading"><div><span className="students-eyebrow">ORGANIZAÇÃO ESCOLAR</span><h2>Turmas</h2></div><span className="student-form-note">{classes.length} turma(s)</span></div>
        <form onSubmit={addClass}><div className="student-form-grid"><label className="student-field">Nome da turma *<input value={className} onChange={event=>setClassName(event.target.value)} required placeholder="Ex.: 7º A"/></label><label className="student-field">Ano / Série<input value={grade} onChange={event=>setGrade(event.target.value)} placeholder="Ex.: 7º ano"/></label><label className="student-field">Período<select value={shift} onChange={event=>setShift(event.target.value)}><option>Manhã</option><option>Tarde</option><option>Noite</option><option>Integral</option></select></label></div><div className="student-form-actions"><button className="students-primary-button" type="submit" disabled={saving}>Cadastrar turma</button></div></form>
        <div className="workspace-record-list">{classes.map(item=><article className="workspace-record" key={item.id}><div className="workspace-record-main"><strong>{item.name}</strong><small>{item.grade||'Série não informada'} · {item.shift||'Período não informado'} · {item.school_year}</small></div></article>)}</div>
      </section>
      <section className="student-form"><div className="student-form-heading"><div><span className="students-eyebrow">EQUIPE ESCOLAR</span><h2>Profissionais</h2></div><span className="student-form-note">{staff.length} profissional(is)</span></div>
        <form onSubmit={addStaff}><div className="student-form-grid"><label className="student-field">Nome completo *<input value={staffName} onChange={event=>setStaffName(event.target.value)} required placeholder="Nome do profissional"/></label><label className="student-field">Função / papel<select value={staffRole} onChange={event=>setStaffRole(event.target.value)}><option>Professor(a) da sala comum</option><option>Professor(a) especializado(a) – AEE</option><option>Coordenação pedagógica</option><option>Direção</option><option>Professor(a) auxiliar</option><option>Outro profissional</option></select></label><label className="student-field">E-mail institucional<input type="email" value={staffEmail} onChange={event=>setStaffEmail(event.target.value)} placeholder="nome@escola.sp.gov.br"/></label></div><div className="student-form-actions"><button className="students-primary-button" type="submit" disabled={saving}>Cadastrar profissional</button></div></form>
        <div className="workspace-record-list">{staff.map(item=><article className="workspace-record" key={item.id}><div className="workspace-record-main"><strong>{item.full_name}</strong><small>{item.role||'Função não informada'}{item.email?' · '+item.email:''}</small></div></article>)}</div>
      </section>
    </>}
    <p className="students-safety-note"><strong>Acesso:</strong> neste estágio, os registros estão isolados por conta proprietária. O cadastro de profissionais é organizacional; não cria automaticamente contas de acesso nem permissões individuais.</p>
    <footer className="students-footer">INCLUir · Gestão da Educação Especial <span>Configurações institucionais</span></footer>
  </main>;
}
