import React from 'react';

const comments = [
  {
    name: 'Ana Popescu',
    img: 'https://randomuser.me/api/portraits/women/44.jpg',
    text: 'Platforma JobJob m-a ajutat să găsesc rapid un job cu salariu transparent. Recomand tuturor!'
  },
  {
    name: 'Ion Cebanu',
    img: 'https://randomuser.me/api/portraits/men/32.jpg',
    text: 'Interfață modernă, filtrare ușoară, multe oferte reale. Foarte util pentru tineri!'
  },
  {
    name: 'Maria Rusu',
    img: 'https://randomuser.me/api/portraits/women/68.jpg',
    text: 'Mi-a plăcut că pot vedea salariul din start și pot aplica direct. Super site!'
  }
];

export default function CommentsSection() {
  return (
    <section style={{marginTop:48,marginBottom:48}}>
      <h2 style={{fontSize:26,marginBottom:18}}>Ce spun utilizatorii</h2>
      <div style={{display:'flex',gap:32,flexWrap:'wrap'}}>
        {comments.map(c=>(
          <div key={c.name} style={{background:'#fff',borderRadius:16,padding:24,boxShadow:'0 2px 12px #0001',maxWidth:320,flex:'1 1 220px'}}>
            <img src={c.img} alt={c.name} style={{width:64,height:64,borderRadius:'50%',marginBottom:12}}/>
            <div style={{fontWeight:700,fontSize:18,marginBottom:8}}>{c.name}</div>
            <div style={{fontSize:16}}>{c.text}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
