// Contact form initializer
(function(){
  function qs(sel, ctx){ return (ctx || document).querySelector(sel); }

  function showResult(container, text, success){
    container.textContent = text;
    container.className = 'contact-result ' + (success ? 'success' : 'error');
  }

  function init(container){
    const form = qs('#contactForm', container);
    if (!form) return;
    const result = qs('#contactResult', container);
    const cancel = qs('#contactCancel', container);
    const submitBtn = form.querySelector('button[type="submit"]');

    function setLoading(on){
      if (!submitBtn) return;
      submitBtn.disabled = on;
      submitBtn.textContent = on ? 'Se trimite…' : 'Trimite mesaj';
    }

    cancel && cancel.addEventListener('click', function(){
      // close parent modal if overlay exists
      const overlay = document.getElementById('contactOverlay');
      const modal = document.getElementById('contactModal');
      if (overlay && modal){ overlay.hidden = true; modal.hidden = true; }
    });

    form.addEventListener('submit', async function(e){
      e.preventDefault();
      setLoading(true);
      showResult(result, '', false);
      const data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        subject: form.subject.value.trim(),
        message: form.message.value.trim()
      };

      try{
        // Build endpoint relative to current page so it works when the site is in a subfolder (e.g. /JOBMD)
        // Use URL() to resolve 'api/contact.php' against the current location (gives /JOBMD/api/contact.php)
        let endpoint = new URL('api/contact.php', location.href).href;
        // If opened via file:// fallback to localhost path
        if (location.protocol === 'file:') {
          endpoint = 'http://localhost/JOBMD/api/contact.php';
        }

        console.debug('Contact submit endpoint:', endpoint);
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        let json = null;
        try {
          json = await res.json();
        } catch(parseErr){
          // response not JSON — read text for diagnostics
          const txt = await res.text().catch(()=>null);
          console.warn('Non-JSON response from contact API', res.status, txt);
          showResult(result, `Server returned status ${res.status}. Response: ${txt || 'no body'}`, false);
          return;
        }
        if (res.ok && json && json.success){
          showResult(result, json.message || 'Mesaj trimis. Mulțumim!', true);
          form.reset();
        } else {
          const errMsg = json && (json.error || json.message) ? (json.error || json.message) : `HTTP ${res.status}`;
          showResult(result, errMsg || 'Eroare la trimitere. Încearcă din nou.', false);
        }
      }catch(err){
        console.error('Contact send error', err);
        if (location.protocol === 'file:'){
          showResult(result, 'Pagina este deschisă local (file://). Pentru a trimite mesajul, deschide site-ul cu serverul local: http://localhost/JOBMD/ și asigură-te că Apache/XAMPP rulează.', false);
        } else {
          showResult(result, 'Eroare de rețea. Verifică conexiunea sau serverul (Apache).', false);
        }
      } finally {
        setLoading(false);
      }
    });
  }

  window.Contact = { init };
})();
