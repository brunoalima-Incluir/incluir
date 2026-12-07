'use client';

import React from 'react';

type SchoolHeaderData = {
  name?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  logoUrl?: string | null;
};

export const SAO_PAULO_CREST = 'https://upload.wikimedia.org/wikipedia/commons/1/1a/Bras%C3%A3o_do_estado_de_S%C3%A3o_Paulo.svg';

export default function InstitutionalPrintHeader({ school }: { school: SchoolHeaderData | null }) {
  const name = 'E.E. PROF. NEWTON SILVA TELLES';
  const address = school?.address || 'Rua dos Iguás, 4 – Vila Costa e Silva – CEP 13081-110 – Campinas/SP';
  const phone = school?.phone || '(19) 3209-0966';
  const email = school?.email || 'E042614A@EDUCA.SP.GOV.BR';

  return (
    <header style={{display:'grid',gridTemplateColumns:'104px minmax(0,1fr)',alignItems:'center',gap:'16px',width:'100%',margin:'0 0 18px',padding:'0 0 8px',color:'#111',fontFamily:'Arial,sans-serif',breakInside:'avoid'}}>
      <div style={{height:'112px',display:'flex',alignItems:'center',justifyContent:'center',borderRight:'1px solid #555',paddingRight:'12px'}}>
        <img src={SAO_PAULO_CREST} alt="Brasão oficial do Estado de São Paulo" style={{display:'block',width:'88px',height:'108px',objectFit:'contain'}}/>
      </div>
      <div style={{minWidth:0,lineHeight:1.28,fontSize:'10px'}}>
        <strong style={{display:'block',fontSize:'12px',fontWeight:700}}>GOVERNO DO ESTADO DE SÃO PAULO</strong>
        <span style={{display:'block'}}>SECRETARIA DA EDUCAÇÃO</span>
        <span style={{display:'block'}}>DIRETORIA DE EDUCAÇÃO ESPECIAL E INCLUSÃO</span>
        <span style={{display:'block'}}>URE CAMPINAS LESTE</span>
        <strong style={{display:'block',fontSize:'12px',marginTop:'6px'}}>{name}</strong>
        <span style={{display:'block',marginTop:'5px'}}>{phone}　|　✉ {email}</span>
        <span style={{display:'block',marginTop:'3px'}}>⌖ {address}</span>
      </div>
    </header>
  );
}
