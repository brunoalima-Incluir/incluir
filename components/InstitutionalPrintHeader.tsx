'use client';

import React from 'react';

type SchoolHeaderData = {
  name?: string | null;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  logoUrl?: string | null;
};

export default function InstitutionalPrintHeader({ school }: { school: SchoolHeaderData | null }) {
  const name = school?.name || 'E.E. “PROF. NEWTON SILVA TELLES”';
  const address = school?.address || 'Rua dos Iguás, 4 – Vila Costa e Silva – CEP 13081-110 – Campinas/SP';
  const phone = school?.phone || '(19) 3209-0966';
  const email = school?.email || 'E042614A@EDUCA.SP.GOV.BR';

  return (
    <header style={{display:'grid',gridTemplateColumns:'88px minmax(0,1fr) 132px',alignItems:'center',gap:'12px',width:'100%',margin:'0 0 18px',padding:'0 0 8px',color:'#111',fontFamily:'Arial,sans-serif',breakInside:'avoid'}}>
      <div style={{height:'76px',display:'flex',alignItems:'center',justifyContent:'center',borderRight:'2px solid #222',paddingRight:'10px'}}>
        <svg viewBox="0 0 100 116" role="img" aria-label="Brasão do Estado de São Paulo" style={{width:'72px',height:'76px'}}>
          <path d="M50 3 61 22 83 17 72 38 92 52 70 60 73 84 50 73 27 84 30 60 8 52 28 38 17 17 39 22Z" fill="none" stroke="#111" strokeWidth="1.8"/>
          <path d="M50 19 60 36 50 53 40 36Z" fill="none" stroke="#111" strokeWidth="1.4"/>
          <path d="M24 48 76 48 76 87 50 105 24 87Z" fill="white" stroke="#111" strokeWidth="2"/>
          <text x="50" y="78" textAnchor="middle" fontSize="30" fontFamily="Georgia,serif" fill="#111">SP</text>
          <path d="M15 91 Q50 112 85 91" fill="none" stroke="#111" strokeWidth="1.8"/>
          <text x="50" y="108" textAnchor="middle" fontSize="5.5" fill="#111">PRO BRASILIA FIANT EXIMIA</text>
        </svg>
      </div>
      <div style={{minWidth:0,lineHeight:1.22,fontSize:'9px'}}>
        <strong style={{display:'block',fontSize:'11px',fontWeight:700}}>GOVERNO DO ESTADO DE SÃO PAULO</strong>
        <span style={{display:'block'}}>SECRETARIA DA EDUCAÇÃO</span>
        <span style={{display:'block'}}>UNIDADE REGIONAL DE ENSINO CAMPINAS LESTE</span>
        <strong style={{display:'block',fontSize:'11px',marginTop:'5px'}}>{name}</strong>
        <span style={{display:'block',marginTop:'4px'}}>{phone}　|　✉ {email}</span>
        <span style={{display:'block',marginTop:'3px'}}>⌖ {address}</span>
      </div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'76px'}}>
        {school?.logoUrl ? <img src={school.logoUrl} alt="Logotipo da E.E. Prof. Newton Silva Telles" style={{display:'block',maxWidth:'126px',maxHeight:'76px',width:'auto',height:'auto',objectFit:'contain'}}/> : <span style={{fontSize:'9px',textAlign:'center'}}>E.E. PROF. NEWTON SILVA TELLES</span>}
      </div>
    </header>
  );
}
