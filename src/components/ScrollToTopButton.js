import React, { useState, useEffect } from 'react';

export default function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 300);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!visible) return null;
  return (
    <button
      onClick={() => window.scrollTo({top:0,behavior:'smooth'})}
      style={{position:'fixed',right:32,bottom:32,padding:'16px 24px',borderRadius:32,background:'#6fb9a9',color:'#fff',fontWeight:700,fontSize:18,boxShadow:'0 2px 12px #0003',border:'none',cursor:'pointer',zIndex:9999}}
      aria-label="Scroll to top"
    >↑ Sus</button>
  );
}
