// Expose an init function so the create panel can be loaded dynamically
window.CVCreate = {
  init(container) {
    try{ console.log('CVCreate.init called', container); }catch(e){}
    const form = container.querySelector('#miniCvForm');
    const preview = {
      role: container.querySelector('#previewRole'),
      name: container.querySelector('#previewName'),
      city: container.querySelector('#previewCity'),
      phone: container.querySelector('#previewPhone'),
      age: container.querySelector('#previewAge'),
    };

    if (!form) return;

    // store last saved payload and id so Edit/Delete work
    let lastSaved = null;
    let lastSavedId = null;

    const updatePreview = () => {
      const formData = new FormData(form);
      const first = formData.get('first') || '';
      const last = formData.get('last') || '';
      const role = formData.get('role') || 'IT';
      const city = formData.get('city') || '';
      const phone = formData.get('phone') || '';
      let ageText = '25 ani';
      if (formData.get('birthdate')) {
        const d = new Date(formData.get('birthdate'));
        if (!isNaN(d.getTime())) {
          const age = Math.floor((Date.now() - d.getTime()) / (365.25*24*60*60*1000));
          ageText = age + ' ani';
        }
      }
      if (preview.role) preview.role.textContent = role;
      if (preview.name) preview.name.textContent = `${first} ${last}`.trim();
      if (preview.city) preview.city.textContent = city;
      if (preview.phone) preview.phone.textContent = phone;
      if (preview.age) preview.age.textContent = ageText;
    };

    // (delete button removed) saved id is kept in JS only

    const statusEl = container.querySelector('#cvStatus');
    const setStatus = (msg, ok = true) => {
      try{
        if (!statusEl) return;
        statusEl.textContent = msg || '';
        statusEl.style.color = ok ? '#0a7' : '#d33';
      }catch(e){}
    };

    // prepare robust URLs for API endpoints based on current location
    const createUrl = new URL('api/create_cv.php', location.href).href;
    const updateUrl = new URL('api/update_cv.php', location.href).href;

    // When user submits, send payload to server
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      try{ console.log('CVCreate: submit handler triggered'); }catch(e){}
      const f = new FormData(form);
      const payload = {
        first: (f.get('first') || '').toString().trim(),
        last: (f.get('last') || '').toString().trim(),
        role: (f.get('role') || '').toString().trim(),
        city: (f.get('city') || '').toString().trim(),
        phone: (f.get('phone') || '').toString().trim(),
        birth: (f.get('birthdate') || '').toString().trim(),
        email: (f.get('email') || '').toString().trim(),
        lang: 'RO'
      };

      // Validation
      const phoneDigits = (payload.phone || '').replace(/\D+/g,'');
      if (!phoneDigits) { alert('Număr de telefon invalid'); return; }
      payload.phone = phoneDigits;
      if (payload.email && !/^[^\s@]+@gmail\.com$/i.test(payload.email)) { alert('Folosește adresa de Gmail (ex: nume@gmail.com)'); return; }

      setStatus('Se salvează...', true);
      try {
        let res, json;
        if (lastSavedId) {
          try{ console.log('CVCreate: updating existing CV id=', lastSavedId); }catch(e){}
          res = await fetch(updateUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ id: lastSavedId }, payload)) });
        } else {
          try{ console.log('CVCreate: creating new CV'); }catch(e){}
          res = await fetch(createUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        }
        let text = await res.text();
        try { json = JSON.parse(text); } catch(e) { json = null; }
        console.log('CVCreate: server response', res.status, json || text);
        if (!res.ok) {
          const errMsg = (json && json.error) ? json.error : text || 'Eroare la salvare';
          setStatus(errMsg, false);
          console.warn('CVCreate: server returned error', errMsg);
          try{ alert('Server error: ' + errMsg); }catch(e){}
          return;
        }
        // if created, set lastSavedId
        if (json && json.id) {
          lastSavedId = json.id;
        }
        lastSaved = payload; // keep for edit
        const okMsg = (json && json.message) ? json.message : 'CV salvat cu succes';
        setStatus(okMsg, true);
        try{ alert(okMsg); }catch(e){}
        updatePreview();
        // delete button removed — no UI update needed
        // update preview age if birth present
        try{ if (preview.age && payload.birth){ const d = new Date(payload.birth); if(!isNaN(d.getTime())){ const age = Math.floor((Date.now() - d.getTime()) / (365.25*24*60*60*1000)); preview.age.textContent = age + ' ani'; } } }catch(e){}
        document.dispatchEvent(new CustomEvent('cv:saved', { detail: json }));
      } catch (err) {
        console.error(err);
        const msg = 'Eroare rețea la salvare';
        setStatus(msg, false);
        try{ alert(msg + '\n' + (err && err.message ? err.message : '')); }catch(e){}
      }
    });

    // edit: populate form from lastSaved (if present) or from preview text
    function populateForm(){
      try{
        if (lastSaved) {
          form.querySelector('input[name=first]').value = lastSaved.first || '';
          form.querySelector('input[name=last]').value = lastSaved.last || '';
          form.querySelector('input[name=role]').value = lastSaved.role || '';
          form.querySelector('input[name=city]').value = lastSaved.city || '';
          form.querySelector('input[name=phone]').value = lastSaved.phone || '';
          form.querySelector('input[name=email]').value = lastSaved.email || '';
          form.querySelector('input[name=birthdate]').value = lastSaved.birth || '';
        } else {
          // fallback: parse preview text
          const name = (preview.name && preview.name.textContent) ? preview.name.textContent.trim() : '';
          const parts = name.split(' ');
          form.querySelector('input[name=first]').value = parts[0] || '';
          form.querySelector('input[name=last]').value = parts.slice(1).join(' ') || '';
          form.querySelector('input[name=role]').value = (preview.role && preview.role.textContent) ? preview.role.textContent.trim() : '';
          form.querySelector('input[name=city]').value = (preview.city && preview.city.textContent) ? preview.city.textContent.trim() : '';
          form.querySelector('input[name=phone]').value = (preview.phone && preview.phone.textContent) ? preview.phone.textContent.replace(/\D+/g,'') : '';
        }
      }catch(e){/* ignore */}
    }
    
    // Delete UI removed — deletion can be done elsewhere if needed

    // Top reset button removed — behavior managed via form and explicit UI controls

    // keyboard nav
    const inputs = Array.from(form.querySelectorAll('input, select, textarea'));
    inputs.forEach((el, idx) => {
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowDown' || ev.key === 'Enter') {
          ev.preventDefault(); const next = inputs[idx + 1]; if (next) next.focus();
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault(); const prev = inputs[idx - 1]; if (prev) prev.focus();
        }
      });
    });

    updatePreview();

    // No delegated fallback needed now (buttons removed)
  }
};
