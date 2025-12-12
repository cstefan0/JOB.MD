// Expose init so upload panel can be loaded dynamically
window.CVUpload = {
  init(container) {
    const form = container.querySelector('#uploadForm');
    const result = container.querySelector('#uploadResult');
    if (!form) return;

      // Detectează automat contextul JOBMD și folosește calea corectă
      form.addEventListener('submit', function(ev) {
        ev.preventDefault();
        result.textContent = '';
        const formData = new FormData(form);
        // Detectează subfolderul JOBMD
        let base = window.location.pathname;
        let jobmdIdx = base.indexOf('/JOBMD/');
        let apiUrl = '/JOBMD/api/upload_cv.php';
        if (jobmdIdx === -1) {
          // fallback: caută /JOBMD în orice parte a URL-ului
          let m = window.location.href.match(/\/JOBMD\//);
          if (m) apiUrl = m[0] + 'api/upload_cv.php';
          else apiUrl = '/JOBMD/api/upload_cv.php';
        }
        fetch(apiUrl, {
          method: 'POST',
          body: formData
        })
        .then(async resp => {
          if (!resp.ok) {
            let msg = 'Eroare la upload (' + resp.status + ')';
            try { msg = (await resp.json()).error || msg; } catch(e) {}
            throw new Error(msg);
          }
          return resp.json();
        })
        .then(data => {
          if (data.success) {
            result.textContent = 'CV încărcat cu succes!';
          } else {
            result.textContent = data.message || 'Eroare la încărcare.';
          }
        })
        .catch(err => {
          result.textContent = err.message || 'Eroare de rețea la încărcare';
        });
      });

    // make any .helper-link inside the panel navigate normally (workaround pentru listener extern)
    Array.from(container.querySelectorAll('.helper-link')).forEach(a=>{
      a.addEventListener('click', (ev)=>{
        ev.preventDefault();
        const href = a.getAttribute('href');
        if (href) window.location.href = href;
      });
    });
  }
};
