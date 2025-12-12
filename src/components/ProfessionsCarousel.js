import React, { useState } from 'react';
import CommentsSection from './CommentsSection';

const professions = [
  { name: 'Programare', desc: 'Frontend, Backend, DevOps — locuri cu salarii afișate.' },
  { name: 'Marketing', desc: 'Online, Content, Social — poziții remote și part-time.' },
  { name: 'HR & Recrutare', desc: 'Recruiteri, HR generalisti, training.' },
  { name: 'Inginerie', desc: 'Ingineri, proiectare, mentenanță.' },
  { name: 'Contabilitate', desc: 'Contabili, economiști, audit.' },
  { name: 'Design', desc: 'Grafică, UI/UX, branding.' },
  { name: 'Sănătate', desc: 'Medici, asistenți, farmaciști.' },
  { name: 'Vânzări', desc: 'Consultanți, retail, B2B.' }
];


export default function ProfessionsCarousel() {
  const [active, setActive] = useState(0);
  const [showList, setShowList] = useState(false);
  const [anim, setAnim] = useState('');

  // Carusel infinit automat
  React.useEffect(() => {
    const timer = setInterval(() => {
      setAnim('slide-right');
      setTimeout(() => {
        setActive(a => (a + 1) % professions.length);
        setAnim('');
      }, 250);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  function next() {
    setAnim('slide-right');
    setTimeout(() => {
      setActive(a => (a + 1) % professions.length);
      setAnim('');
    }, 250);
  }
  function prev() {
    setAnim('slide-left');
    setTimeout(() => {
      setActive(a => a > 0 ? a - 1 : professions.length - 1);
      setAnim('');
    }, 250);
  }

  return (
    <section style={{marginTop:48, marginBottom:48}}>
      <h2 style={{fontSize:28, marginBottom:8}}>Caută după profesii</h2>
      <p style={{marginBottom:24}}>Alege din profesiile populare sau răsfoiește recomandările noastre.</p>
      <div style={{display:'flex',alignItems:'center',gap:16}}>
        <button onClick={prev} style={{fontSize:24,padding:8,background:'#e6eef0',borderRadius:12,border:'none',cursor:'pointer'}}>‹</button>
        <div className={`carousel-card ${anim}`} style={{flex:1,background:'#f6fffa',borderRadius:18,padding:32,minWidth:220,transition:'box-shadow 0.3s',boxShadow:'0 2px 12px #0001',position:'relative',overflow:'hidden'}}>
          <b style={{fontSize:22}}>{professions[active].name}</b>
          <div style={{marginTop:8}}>{professions[active].desc}</div>
        </div>
        <button onClick={next} style={{fontSize:24,padding:8,background:'#e6eef0',borderRadius:12,border:'none',cursor:'pointer'}}>›</button>
        <button onClick={()=>setShowList(s=>!s)} style={{marginLeft:16,padding:'8px 18px',borderRadius:12,background:'#6fb9a9',color:'#fff',fontWeight:700,boxShadow:'0 2px 8px #0001'}}>Vezi toate profesiile</button>
      </div>
      {showList && (
        <div style={{marginTop:24,background:'#fff',borderRadius:12,padding:24,boxShadow:'0 2px 12px #0001',animation:'fadeIn 0.4s'}}>
          <h3 style={{fontSize:20,marginBottom:12}}>Lista profesii</h3>
          <ul style={{display:'flex',flexWrap:'wrap',gap:16,listStyle:'none',padding:0}}>
            {professions.map((p,i)=>(
              <li key={p.name} style={{padding:'8px 18px',background:'#e6eef0',borderRadius:8,cursor:'pointer',fontWeight:i===active?700:400,transition:'background 0.2s'}} onClick={()=>{setActive(i);setShowList(false);}}>{p.name}</li>
            ))}
          </ul>
        </div>
      )}
      <CommentsSection />
      <style>{`
        .carousel-card.slide-right {animation: slideRight 0.25s;}
        .carousel-card.slide-left {animation: slideLeft 0.25s;}
        @keyframes slideRight {from{transform:translateX(0);}to{transform:translateX(60px);opacity:0.5;}}
        @keyframes slideLeft {from{transform:translateX(0);}to{transform:translateX(-60px);opacity:0.5;}}
        @keyframes fadeIn {from{opacity:0;}to{opacity:1;}}
      `}</style>
    </section>
  );
}
