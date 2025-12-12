// Loader for CV panels: fetch partial HTML and initialize corresponding script
(function(){
  function fetchPartial(url){
    return fetch(url, {cache: 'no-cache'}).then(r => {
      if (!r.ok) throw new Error('Failed to load partial: ' + url);
      return r.text();
    });
  }

  function insertPanel(container, html){
    container.innerHTML = html;
    container.setAttribute('data-loaded','true');
  }

  function removeInnerBackLinks(container){
    try{
      const nodes = Array.from(container.querySelectorAll('a,button'));
      nodes.forEach((n)=>{
        const txt = (n.textContent||'').trim();
        if(!txt) return;
        // match common back labels (Romanian) or left arrow
        if(txt.includes('Înapoi') || txt.includes('Inapoi') || txt.startsWith('←') || txt.startsWith('\u2190')){
          n.remove();
        }
      });
    }catch(e){/* ignore */}
  }

  // handles create panel
  async function loadCreate(panel){
    if (panel.getAttribute('data-loaded') === 'true') return panel;
    const html = await fetchPartial('/JOBMD/assets/partials/create-cv-panel.html');
    insertPanel(panel, html);
    // remove any internal 'Înapoi' links inside the loaded partial so the modal's single back button is used
    removeInnerBackLinks(panel);
    // inject a local back button at top of panel for convenience (uses delegated handler .cv-back)
    try{
      const inner = panel.querySelector('.panel-inner');
      if(inner && !inner.querySelector('.cv-back')){
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cv-back ghost-link';
        btn.textContent = '← Înapoi';
        try{ btn.style.display = 'inline-block'; }catch(e){}
        inner.insertBefore(btn, inner.firstChild);
      }
    }catch(e){/* ignore */}
    if (window.CVCreate && typeof window.CVCreate.init === 'function') {
      window.CVCreate.init(panel);
    }
    return panel;
  }

  async function loadUpload(panel){
    if (panel.getAttribute('data-loaded') === 'true') return panel;
    const html = await fetchPartial('/JOBMD/assets/partials/upload-cv-panel.html');
    insertPanel(panel, html);
    // remove internal back links from partial
    removeInnerBackLinks(panel);
    // inject a local back button at top of panel for convenience
    try{
      const inner = panel.querySelector('.panel-inner');
      if(inner && !inner.querySelector('.cv-back')){
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cv-back ghost-link';
        btn.textContent = '← Înapoi';
        try{ btn.style.display = 'inline-block'; }catch(e){}
        inner.insertBefore(btn, inner.firstChild);
      }
    }catch(e){/* ignore */}
    if (window.CVUpload && typeof window.CVUpload.init === 'function') {
      window.CVUpload.init(panel);
    }
    return panel;
  }

  async function loadContact(panel){
    if (panel.getAttribute('data-loaded') === 'true') return panel;
    let html = '';
    try {
      html = await fetchPartial('/assets/partials/contact-panel.html');
    } catch (err) {
      html = `<form id="contactForm" class="contact-form">
        <div class="field">
          <label for="contactName">Nume</label>
          <input id="contactName" name="name" type="text" placeholder="Ex: Ion Popa" required />
        </div>
        <div class="field">
          <label for="contactEmail">Email</label>
          <input id="contactEmail" name="email" type="email" placeholder="nume@exemplu.com" required />
        </div>
        <div class="field">
          <label for="contactSubject">Subiect</label>
          <input id="contactSubject" name="subject" type="text" placeholder="Despre ce este mesajul" />
        </div>
        <div class="field">
          <label for="contactMessage">Mesaj</label>
          <textarea id="contactMessage" name="message" rows="6" placeholder="Scrie mesajul tău..." required></textarea>
        </div>
        <div class="actions-row">
          <button type="submit" class="primary-button">Trimite mesaj</button>
          <button type="button" id="contactCancel" class="ghost-link">Anulează</button>
        </div>
        <div id="contactResult" class="contact-result" aria-live="polite"></div>
      </form>`;
    }
    insertPanel(panel, html);
    if (window.Contact && typeof window.Contact.init === 'function') {
      window.Contact.init(panel);
    }
    return panel;
  }

  // Expose functions to global use by modal toggler
  window.CVPanelLoader = {
    loadCreate, loadUpload, loadContact
  };
  
  // Delegated click handler to ensure 'Înapoi' and helper links work inside CV modal
  document.addEventListener('click', function (ev) {
    try {
      const el = ev.target.closest && ev.target.closest('#cvPanelBack, .helper-link, .cv-back');
      if (!el) return;
      // If it's an anchor/helper-link, navigate normally
      if (el.matches && el.matches('a.helper-link')) {
        ev.preventDefault();
        const href = el.getAttribute('href');
        if (href) window.location.href = href;
        return;
      }
      // global back button inside CV modal
      if (el.id === 'cvPanelBack' || el.classList.contains('cv-back')) {
        ev.preventDefault();
        const createPanel = document.getElementById('createCvPanel');
        const uploadPanel = document.getElementById('uploadCvPanel');
        const startMenu = document.getElementById('cvStartMenu');
        if (createPanel) createPanel.classList.add('hidden');
        if (uploadPanel) uploadPanel.classList.add('hidden');
        if (startMenu) startMenu.classList.remove('hidden');
        try { el.classList.add('hidden'); el.style.display='none'; } catch(e){}
        // restore title/header when returning to menu (force inline display)
        try{ const cvTitle = document.getElementById('cvTitle'); if(cvTitle) cvTitle.style.display = ''; }catch(e){}
        try{ const startMenu = document.getElementById('cvStartMenu'); if(startMenu) startMenu.style.display = ''; }catch(e){}
        return;
      }
    } catch (e) {
      console.warn('CV back delegated handler error', e);
    }
  });
})();
