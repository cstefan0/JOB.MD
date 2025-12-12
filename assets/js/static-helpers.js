document.addEventListener('DOMContentLoaded', function(){
  var form = document.getElementById('searchForm');
  if(!form) return;

  // sample job data to simulate filtering
  var sampleJobs = [
    { id:1, title:'Analist financiar - MallDova', city:'Chisinau', salary:'700-900', category:'Finante' },
    { id:2, title:'Manager magazin - Shopping Mall', city:'Chisinau', salary:'500-700', category:'Retail' },
    { id:3, title:'Developer frontend', city:'Balti', salary:'800-1200', category:'IT' },
    { id:4, title:'Analist meciuri', city:'Cahul', salary:'400-600', category:'Sport' },
    { id:5, title:'Casier', city:'Chisinau', salary:'350-450', category:'Retail' }
  ];

  function renderResults(list){
    var container = document.getElementById('results');
    if(!container) return;
    container.innerHTML = '';
    if(!list || !list.length){
      container.innerHTML = '<div class="job-results-empty">Niciun rezultat.</div>';
      return;
    }
    list.forEach(function(job){
      var el = document.createElement('div'); el.className='job-card';
      el.innerHTML = '<div class="job-info"><div class="job-title">'+job.title+'</div><div class="job-meta">'+job.city+' • '+job.category+' • '+job.salary+' €</div></div>' +
        '<div class="job-actions"><a class="cv-link-small" href="#" onclick="event.preventDefault(); try{ document.getElementById(\'cvStartBtn\')?.click(); }catch(e){}">Vezi CV</a><button class="apply-btn" data-id="'+job.id+'">Aplică</button></div>';
      container.appendChild(el);
    });
  }

  // manage recent searches list
  function pushRecent(q, city){
    var ul = document.querySelector('.recent-searches ul');
    if(!ul) return;
    var text = (q||'') + (city ? ' — '+city : '');
    // avoid duplicates
    var existing = Array.from(ul.children).find(li=>li.textContent.trim()===text.trim());
    if(existing) ul.removeChild(existing);
    var li = document.createElement('li'); li.textContent = text; ul.insertBefore(li, ul.firstChild);
    // keep max 6
    while(ul.children.length>6) ul.removeChild(ul.lastChild);
    // attach click to re-run search
    li.addEventListener('click', function(){
      form.querySelector('.search-input').value = q;
      form.querySelector('.search-select').value = city;
      doSearch(q, city);
    });
  }

  function doSearch(q, city){
    q = (q||'').toLowerCase().trim();
    var filtered = sampleJobs.filter(function(job){
      var matchQ = !q || job.title.toLowerCase().indexOf(q)!==-1 || (job.category && job.category.toLowerCase().indexOf(q)!==-1);
      var matchCity = !city || job.city.toLowerCase().indexOf(city.toLowerCase())!==-1;
      return matchQ && matchCity;
    });
    renderResults(filtered);
    pushRecent(q, city);
  }

  // initial render (show all)
  renderResults(sampleJobs);

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var q = form.querySelector('.search-input')?.value || '';
    var city = form.querySelector('.search-select')?.value || '';
    doSearch(q, city);
  });

  // categories click -> filter by category
  var catItems = document.querySelectorAll('.category-item');
  if(catItems && catItems.length){
    catItems.forEach(function(it){
      it.addEventListener('click', function(){
        // mark active
        catItems.forEach(c=>c.classList.remove('active'));
        this.classList.add('active');
        var cat = this.getAttribute('data-category') || '';
        // perform search by category
        doSearch('', cat);
      });
    });
  }
});

// Theme toggle: add dark class to body and persist choice
document.addEventListener('DOMContentLoaded', function(){
  var toggle = document.getElementById('themeToggle');
  if(!toggle) return;

  function applyTheme(isDark){
    document.documentElement.classList.toggle('dark', !!isDark);
    toggle.setAttribute('aria-pressed', !!isDark);
    // update icon
    toggle.textContent = isDark ? '🌙' : '☀️';
  }

  // initialize from localStorage
  var saved = localStorage.getItem('jj_theme');
  var isDark = saved === 'dark' || (saved === null && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  applyTheme(isDark);

  toggle.addEventListener('click', function(e){
    e.preventDefault();
    isDark = !document.documentElement.classList.contains('dark');
    applyTheme(isDark);
    localStorage.setItem('jj_theme', isDark ? 'dark' : 'light');
  });
});

/* Account modal behavior */
document.addEventListener('DOMContentLoaded', function(){
  var accountBtn = document.getElementById('accountBtn');
  var overlay = document.getElementById('accountOverlay');
  var modal = document.getElementById('accountModal');
  var closeBtn = document.getElementById('accountClose');
  var tabs = document.querySelectorAll('.account-tabs .tab');
  var form = document.getElementById('accountForm');

  if(!accountBtn || !overlay || !modal) return;

  function openModal(view){
    overlay.hidden = false; modal.hidden = false;
    overlay.style.display = 'block'; modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    // set view
    setView(view || 'register');
    modal.querySelector('input,button')?.focus();
  }

  function closeModal(){
    overlay.hidden = true; modal.hidden = true;
    overlay.style.display = 'none'; modal.style.display = 'none';
    document.body.style.overflow = '';
  }

  function setView(view){
    tabs.forEach(function(t){
      t.classList.toggle('active', t.dataset.view === view);
    });
    // toggle register-only fields
    modal.querySelectorAll('[data-for]').forEach(function(el){
      var requiredFor = el.getAttribute('data-for');
      if(!requiredFor) return;
      el.style.display = requiredFor === view ? 'block' : 'none';
    });
    // change submit button text
    var submit = document.getElementById('accountSubmit');
    if(submit) submit.textContent = view === 'login' ? 'Intra in cont' : 'Creeaza cont';
  }

  accountBtn.addEventListener('click', function(e){ e.preventDefault(); openModal('register'); });
  overlay.addEventListener('click', closeModal);
  closeBtn?.addEventListener('click', closeModal);

  tabs.forEach(function(t){ t.addEventListener('click', function(){ setView(t.dataset.view); }); });

  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeModal(); });

  // Handle form submit: simulate register/login
  form?.addEventListener('submit', function(e){
    e.preventDefault();
    var view = Array.from(tabs).find(t=>t.classList.contains('active'))?.dataset.view || 'register';
    var data = {};
    new FormData(form).forEach(function(v,k){ data[k]=v; });
    // simple validation
    if(!data.email || !data.password){ alert('Completeaza email si parola.'); return; }
    if(view === 'register'){
      alert('Cont creat (simulat) pentru: ' + (data.fullname||data.email));
    } else {
      alert('Autentificare simulata: ' + data.email);
    }
    closeModal();
  });
});
