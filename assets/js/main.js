(function () {
  const drawer = document.getElementById('drawer');
  const menuToggle = document.getElementById('menuToggle');
  const closeDrawer = document.getElementById('closeDrawer');
  const overlay = document.getElementById('drawerOverlay');
  const themeToggle = document.getElementById('themeToggle');
  // On load, persist theme from localStorage (default false)
  const isDarkPreferred = localStorage.getItem('dark') === 'true';
  if (isDarkPreferred) document.body.classList.add('dark');
  if (themeToggle) themeToggle.checked = isDarkPreferred;

  const toggleDrawer = (state) => {
    const shouldOpen = typeof state === 'boolean' ? state : !drawer.classList.contains('open');
    drawer.classList.toggle('open', shouldOpen);
    overlay.classList.toggle('visible', shouldOpen);
  };

  // Because the header can be mounted by React after this script runs,
  // we also accept custom events to open and close the drawer.
  document.addEventListener('drawer:open', () => toggleDrawer(true));
  document.addEventListener('drawer:close', () => toggleDrawer(false));
  document.addEventListener('drawer:toggle', () => toggleDrawer());
  // Support direct menu button clicks (for pages without React header mount)
  menuToggle?.addEventListener('click', () => toggleDrawer(true));
  closeDrawer?.addEventListener('click', () => toggleDrawer(false));
  overlay?.addEventListener('click', () => toggleDrawer(false));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      toggleDrawer(false);
    }
  });

  themeToggle?.addEventListener('change', (event) => {
    document.body.classList.toggle('dark', event.target.checked);
    localStorage.setItem('dark', String(event.target.checked));
  });
})();

(function () {
  const accountLinks = document.querySelectorAll('[data-account-link]');
  const closeDrawerIfOpen = () => {
    const drawer = document.getElementById('drawer');
    const overlay = document.getElementById('drawerOverlay');
    drawer?.classList.remove('open');
    overlay?.classList.remove('visible');
  };

  accountLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      closeDrawerIfOpen();
      document.dispatchEvent(new CustomEvent('account:open'));
    });
  });
})();

(function () {
  const container = document.getElementById('accountApp');
  if (!container || !window.React || !window.ReactDOM) {
    return;
  }

  const { useState, useEffect } = React;
  const h = React.createElement;

  const AccountOverlay = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [view, setView] = useState('login');
    const [message, setMessage] = useState(null);

    useEffect(() => {
      const open = () => setIsOpen(true);
      const close = () => setIsOpen(false);

      document.addEventListener('account:open', open);
      document.addEventListener('account:close', close);

      return () => {
        document.removeEventListener('account:open', open);
        document.removeEventListener('account:close', close);
      };
    }, []);

    useEffect(() => {
      document.body.style.overflow = isOpen ? 'hidden' : '';
      if (!isOpen) {
        setView('login');
      }
    }, [isOpen]);

    const closeOverlay = () => {
      setIsOpen(false);
    };

    const handleSubmit = async (event) => {
      event.preventDefault();
      setMessage(null);
      const form = event.currentTarget;
      const formData = new FormData(form);
      const json = {};
      for (let [key, value] of formData.entries()) {
        json[key] = value;
      }
      try {
        if (view === 'login') {
          const res = await fetch('/api/login.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) });
          const data = await res.json();
          if (!res.ok) {
            setMessage({ type: 'error', text: data.error || 'Login failed' });
            return;
          }
          // If server requires two-factor, prompt for code and verify
          if (data && data.two_factor) {
            // Show the inline 2FA modal (fallback to prompt only if modal not present)
            const code = await (async function showTwoFactorModal(){
              // If modal elements are missing, fall back to prompt
              const overlay = document.getElementById('twoFactorOverlay');
              const modal = document.getElementById('twoFactorModal');
              const form = document.getElementById('twoFactorForm');
              const input = document.getElementById('twoFactorInput');
              const cancel = document.getElementById('twoFactorCancel');
              const close = document.getElementById('twoFactorClose');
              if(!overlay || !modal || !form || !input) {
                try{
                  return window.prompt('Am trimis un cod pe email. Introdu codul aici:');
                }catch(e){ return null; }
              }
              return new Promise((resolve) => {
                overlay.hidden = false; modal.hidden = false; try{ overlay.style.display='block'; modal.style.display='flex'; }catch(e){}
                input.value = '';
                setTimeout(()=>{ try{ input.focus(); }catch(e){} }, 50);

                const cleanup = () => {
                  try{ overlay.hidden = true; modal.hidden = true; overlay.style.display='none'; modal.style.display='none'; }catch(e){}
                  form.removeEventListener('submit', onsubmit);
                  if(cancel) cancel.removeEventListener('click', oncancel);
                  if(close) close.removeEventListener('click', oncancel);
                };

                const onsubmit = (ev) => {
                  ev.preventDefault();
                  if(form && !form.checkValidity()){ form.reportValidity(); return; }
                  const v = input.value.trim();
                  cleanup();
                  resolve(v);
                };

                const oncancel = (ev) => { if(ev) ev.preventDefault(); cleanup(); resolve(null); };

                form.addEventListener('submit', onsubmit);
                if(cancel) cancel.addEventListener('click', oncancel);
                if(close) close.addEventListener('click', oncancel);
              });
            })();

            if (!code) { setMessage({ type: 'error', text: 'Codul este necesar.' }); return; }
            try{
              const vres = await fetch('/api/verify_login_code.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: json.email, code: code }) });
              const vjson = await vres.json();
              if (!vres.ok) { setMessage({ type: 'error', text: vjson.error || 'Verificare cod eșuată' }); return; }
              setMessage({ type: 'success', text: vjson.message || 'Autentificat' });
              document.dispatchEvent(new CustomEvent('account:close'));
              document.dispatchEvent(new CustomEvent('user:updated'));
              return;
            }catch(err){ setMessage({ type: 'error', text: 'Eroare verificare cod' }); return; }
          }
          // fallback: login without two-factor
          setMessage({ type: 'success', text: data.message || 'Autentificat' });
          document.dispatchEvent(new CustomEvent('account:close'));
          // Optionally refresh user state
          document.dispatchEvent(new CustomEvent('user:updated'));
        } else {
          // register flow
          // For 'Nume complet' split to first and last (simple split by last space)
          if (json['Nume complet']) {
            const parts = json['Nume complet'].trim().split(/\s+/);
            json.first = parts.shift() || '';
            json.last = parts.join(' ') || '';
            delete json['Nume complet'];
          }
          // map keys
          if (json['Email']) { json.email = json['Email']; delete json['Email']; }
          if (json['Parola']) { json.password = json['Parola']; delete json['Parola']; }
          if (json['Telefon']) { json.phone = json['Telefon']; delete json['Telefon']; }
          const res = await fetch('/api/register.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) });
          const data = await res.json();
          if (!res.ok) {
            setMessage({ type: 'error', text: data.error || 'Registration failed' });
            return;
          }
          setMessage({ type: 'success', text: data.message || 'Inregistreazare OK' });
          // show login view
          setView('login');
        }
      } catch (err) {
        setMessage({ type: 'error', text: String(err) });
      }
    };

    const formFields =
      view === 'login'
        ? [
            { label: 'Email', name: 'Email', type: 'email', placeholder: 'nume@exemplu.com' },
            { label: 'Parola', name: 'Parola', type: 'password', placeholder: 'Parola' },
          ]
        : [
            { label: 'Nume complet', name: 'Nume complet', type: 'text', placeholder: 'Prenume si nume' },
            { label: 'Email', name: 'Email', type: 'email', placeholder: 'nume@exemplu.com' },
            { label: 'Telefon', name: 'Telefon', type: 'tel', placeholder: '+373 xxx xxx' },
            { label: 'Parola', name: 'Parola', type: 'password', placeholder: 'Creeaza parola' },
          ];

    const formChildren = [
      ...formFields.map((field) =>
        h(
          'label',
          { key: field.label },
          h('span', null, field.label),
          h('input', {
            name: field.name || field.label,
            type: field.type,
            placeholder: field.placeholder,
            required: true,
          })
        )
      ),
    ];

    if (view === 'login') {
      formChildren.push(
        h(
          'a',
          {
            key: 'forgot',
            className: 'helper-link',
            href: '#',
            onClick: (event) => event.preventDefault(),
          },
          'Ti-ai uitat parola?'
        )
      );
    }

    formChildren.push(
      h(
        'div',
        { key: 'actions', className: 'form-actions' },
        h(
          'button',
          { type: 'submit', className: 'primary-button' },
          view === 'login' ? 'Intra in cont' : 'Creeaza cont'
        ),
        view === 'login'
          ? h(
              'button',
              {
                type: 'button',
                className: 'ghost-link',
                onClick: () => alert('Continua ca oaspete'),
              },
              'Continua ca oaspete'
            )
          : h(
              'button',
              {
                type: 'button',
                className: 'ghost-link',
                onClick: () => setView('login'),
              },
              'Am deja cont'
            )
      )
    );

    if (view === 'login') {
      formChildren.push(
        h(
          'p',
          { key: 'cta', className: 'helper-text' },
          'Ai deja un cont? ',
          h(
            'a',
            {
              href: '#',
              onClick: (event) => {
                event.preventDefault();
                setView('register');
              },
            },
            'Creeaza un cont'
          )
        )
      );
    }

    return h(
      'div',
      { className: `account-overlay ${isOpen ? 'visible' : ''}` },
      h(
        'div',
        { className: 'account-panel' },
        h(
          'button',
          {
            className: 'close-button',
            onClick: closeOverlay,
            type: 'button',
          },
          '×'
        ),
        h(
          'div',
          { className: 'brand' },
          h('span', { className: 'brand-icon' }, 'JJ'),
          h('span', { className: 'brand-text' }, 'JobJob')
        ),
        h('h2', null, view === 'login' ? 'Intra in cont' : 'Creeaza cont nou'),
        h(
          'div',
          { className: 'account-tabs' },
          h(
            'button',
            {
              className: `account-tab ${view === 'login' ? 'active' : ''}`,
              onClick: () => setView('login'),
              type: 'button',
            },
            'Autentificare'
          ),
          h(
            'button',
            {
              className: `account-tab ${view === 'register' ? 'active' : ''}`,
              onClick: () => setView('register'),
              type: 'button',
            },
            'Inregistrare'
          )
        ),
        h(
          'form',
          {
            className: 'account-form',
            onSubmit: handleSubmit,
          },
          message && h('div', { className: `alert ${message.type === 'error' ? 'error' : 'success'}` }, message.text),
          ...formChildren
        )
      )
    );
  };

  ReactDOM.createRoot(container).render(h(AccountOverlay));

  /*
   * Header component rendered with React. It dispatches custom DOM events
   * to communicate with the pre-existing non-React drawer and overlay logic.
   */
  const Header = () => {
    const { useState, useEffect } = React;
    const [lang, setLang] = useState(localStorage.getItem('lang') || 'RO');
    const [langOpen, setLangOpen] = useState(false);
    const [isDark, setIsDark] = useState(localStorage.getItem('dark') === 'true' || document.body.classList.contains('dark'));
    const [user, setUser] = useState(null);

    useEffect(() => {
      // Ensure we use persisted language on load and listen for changes
      const persisted = localStorage.getItem('lang');
      if (persisted) setLang(persisted);
      const onLangChange = (ev) => {
        if (ev?.detail?.lang) setLang(ev.detail.lang);
      };
      document.addEventListener('lang:changed', onLangChange);
      return () => document.removeEventListener('lang:changed', onLangChange);
    }, []);

    useEffect(() => {
      // fetch current user session
      const loadUser = async () => {
        try {
          const res = await fetch('/api/me.php');
          const data = await res.json();
          if (data && data.logged_in) setUser(data.user);
          else setUser(null);
        } catch (err) {
          setUser(null);
        }
      };
      loadUser();
      const onUserUpdate = () => loadUser();
      document.addEventListener('user:updated', onUserUpdate);
      return () => document.removeEventListener('user:updated', onUserUpdate);
    }, []);

    useEffect(() => {
      // keep document class and themeToggle checkbox in sync
      const themeToggleInput = document.getElementById('themeToggle');
      document.body.classList.toggle('dark', isDark);
      if (themeToggleInput) {
        themeToggleInput.checked = isDark;
      }
      localStorage.setItem('dark', String(isDark));
    }, [isDark]);

    useEffect(() => {
      // persist language and notify other parts if necessary
      localStorage.setItem('lang', lang);
      document.dispatchEvent(new CustomEvent('lang:changed', { detail: { lang } }));
    }, [lang]);

    const handleAccountOpen = (event) => {
      event.preventDefault();
      document.dispatchEvent(new CustomEvent('account:open'));
    };

    const handleLogout = async () => {
      await fetch('/api/logout.php');
      document.dispatchEvent(new CustomEvent('user:updated'));
    };

    const handleToggleDrawer = (event) => {
      event.preventDefault();
      document.dispatchEvent(new CustomEvent('drawer:open'));
    };

    const handleToggleTheme = () => {
      setIsDark((prev) => !prev);
    };

    const toggleLangOpen = (event) => {
      event.preventDefault();
      setLangOpen((v) => !v);
    };

    // close lang dropdown when clicking outside
    useEffect(() => {
      const onOutside = (ev) => {
        const target = ev.target;
        const headerEl = document.getElementById('reactHeader');
        if (!headerEl) return;
        // if click was inside language wrapper, skip
        const wrapper = headerEl.querySelector('.lang-wrapper');
        if (wrapper && wrapper.contains(target)) return;
        setLangOpen(false);
      };
      if (langOpen) {
        document.addEventListener('click', onOutside);
        const onKey = (ev) => {
          if (ev.key === 'Escape') setLangOpen(false);
        };
        document.addEventListener('keydown', onKey);
        return () => {
          document.removeEventListener('click', onOutside);
          document.removeEventListener('keydown', onKey);
        };
      }
      return undefined;
    }, [langOpen]);

    const selectLang = (selected) => {
      setLang(selected);
      setLangOpen(false);
    };

    return h('header', { className: 'web-header' },
      h(
        'div',
        { className: 'brand' },
        h('span', { className: 'brand-icon' }, 'JJ'),
        h('span', { className: 'brand-text' }, 'JobJob')
      ),
      h(
        'nav',
        { className: 'desktop-nav' },
        h(
          'a',
          { href: '#', 'data-account-link': true, onClick: handleAccountOpen },
          h('span', { className: 'nav-icon' }, '👤'),
          h('span', null, user ? (user.first_name || user.email || 'Cont') : 'Cont')
        ),
        h(
          'a',
          { href: '#history' },
          h('span', { className: 'nav-icon' }, '📋'),
          h('span', null, 'Istoric')
        ),
        h(
          'a',
          { href: '#categories' },
          h('span', { className: 'nav-icon' }, '📑'),
          h('span', null, 'Caută după rubrici')
        ),
        h(
          'a',
          { href: '#professions' },
          h('span', { className: 'nav-icon' }, '🧑‍💼'),
          h('span', null, 'Profesii')
        ),
        h(
          'a',
          { href: '#contact' },
          h('span', { className: 'nav-icon' }, '📞'),
          h('span', null, 'Contact')
        )
      ),
        h('div', { className: 'header-actions' },
        h('a', { href: '#', className: 'cv-button btn', onClick: (e) => { e.preventDefault(); try{ document.getElementById('cvStartBtn')?.click(); }catch(err){} } }, h('span', { className: 'nav-icon' }, '📄'), h('span', null, 'CV')),
        h('div', { className: 'lang-wrapper' },
          h('button', { className: 'language-switcher btn', onClick: toggleLangOpen, 'aria-haspopup': true, 'aria-expanded': !!langOpen, type: 'button' },
            h('span', null, lang),
            h('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: 'M5 8l5 5 5-5' }))
          ),
          langOpen && h('div', { className: 'lang-dropdown' },
            h('button', { className: 'lang-option', onClick: () => selectLang('RO'), type: 'button' }, 'RO'),
            h('button', { className: 'lang-option', onClick: () => selectLang('EN'), type: 'button' }, 'EN')
          )
        ),
        h('button', { className: 'dark-toggle btn', onClick: handleToggleTheme, 'aria-pressed': !!isDark, 'aria-label': 'Toggle dark mode', type: 'button' },
          h('span', { className: 'nav-icon' }, isDark ? '🌙' : '☀️')
        ),
        user
          ? h('button', { className: 'ghost-link btn', onClick: () => handleLogout(), type: 'button' }, 'Iesi')
          : h('button', { className: 'menu-button', id: 'menuToggle', 'aria-label': 'Deschide meniul', onClick: handleToggleDrawer, type: 'button' }, h('span', null), h('span', null), h('span', null))
      )
    );
  };

  const rootHeader = document.getElementById('reactHeader');
  if (rootHeader) {
    ReactDOM.createRoot(rootHeader).render(h(Header));
  }

  // Update other parts of the app when the language changes
  document.addEventListener('lang:changed', (event) => {
    // event.detail.lang contains language code like 'RO' or 'EN'
    // This handler can be extended to translate static labels or fetch translations
    // For now, it simply console.logs to confirm the change
    console.log('Language changed to:', event.detail?.lang);
    // try to sync the drawer select if present
    const drawerLang = document.getElementById('drawerLang');
    if (drawerLang) {
      drawerLang.value = event.detail?.lang || 'RO';
    }
  });

  // drawer-based language switch
  const drawerLangSelect = document.getElementById('drawerLang');
  if (drawerLangSelect) {
    drawerLangSelect.value = localStorage.getItem('lang') || 'RO';
    drawerLangSelect.addEventListener('change', (ev) => {
      const val = ev.target.value;
      localStorage.setItem('lang', val);
      document.dispatchEvent(new CustomEvent('lang:changed', { detail: { lang: val } }));
    });
  }

  const Footer = () =>
    h(
      'footer',
      { className: 'bottom-nav' },
      h(
        'button',
        { className: 'nav-item active', type: 'button' },
        h('span', null, 'Joburi')
      ),
      h(
        'button',
        { className: 'nav-item', type: 'button' },
        h('span', null, 'Favorite')
      ),
      h(
        'button',
        { className: 'nav-item', type: 'button' },
        h('span', null, 'Alarma')
      ),
      h(
        'button',
        { className: 'nav-item', type: 'button', onClick: () => { try{ document.getElementById('cvStartBtn')?.click(); }catch(e){} } },
        h('span', null, 'CV-ul meu')
      )
    );

  const rootFooter = document.getElementById('reactFooter');
  if (rootFooter) {
    ReactDOM.createRoot(rootFooter).render(h(Footer));
  }

  // Debugging React mounting
  console.log('React script loaded');

  var rootHeader = document.getElementById('reactHeader');
  var rootMain = document.getElementById('reactMain');
  var rootFooter = document.getElementById('reactFooter');

  if (rootHeader) {
    console.log('Mounting header');
    ReactDOM.createRoot(rootHeader).render(
      React.createElement('header', null, 'Header Content')
    );
  } else {
    console.error('Header root not found');
  }

  if (rootMain) {
    console.log('Mounting main');
    ReactDOM.createRoot(rootMain).render(
      React.createElement('main', null, 'Main Content')
    );
  } else {
    console.error('Main root not found');
  }

  if (rootFooter) {
    console.log('Mounting footer');
    ReactDOM.createRoot(rootFooter).render(
      React.createElement('footer', null, 'Footer Content')
    );
  } else {
    console.error('Footer root not found');
  }

  // React components for structured layout
  const Header = () => (
    <header className="header">
      <div className="header-logo">
        <img src="assets/img/logo.svg" alt="JJ Logo" className="logo" />
        <span className="site-title">JobJob</span>
      </div>
      <nav className="header-nav">
        <a href="#" className="nav-link">Cont</a>
        <a href="#" className="nav-link">Istoric</a>
        <a href="#" className="nav-link">Rubrici</a>
        <a href="#" className="nav-link">Profesii</a>
        <a href="#" className="nav-link">Contact</a>
        <a href="#" onClick={(e)=>{e.preventDefault(); try{ document.getElementById('cvStartBtn')?.click(); }catch(err){} }} className="nav-link">CV</a>
      </nav>
    </header>
  );

  const HeroSection = () => (
    <section className="hero">
      <h1>Gaseste jobul potrivit si vezi salariul din start</h1>
      <p>Platforma web creata pentru candidati din Moldova. Filtreaza dupa oras, domeniu sau cuvant cheie si primesti oferte transparente.</p>
      <form className="search-form">
        <input type="text" placeholder="Cuvant cheie" className="search-input" />
        <select className="search-select">
          <option>Chisinau</option>
          <option>Balti</option>
          <option>Cahul</option>
        </select>
        <button type="submit" className="search-button">Cauta job</button>
      </form>
    </section>
  );

  const RecentSearches = () => (
    <aside className="recent-searches">
      <h2>Ultimele cautari</h2>
      <ul>
        <li>Shopping Malldova</li>
        <li>mall dova</li>
        <li>Analist meciuri</li>
      </ul>
    </aside>
  );

  const Footer = () => (
    <footer className="footer">
      <p>&copy; 2025 JobJob. Toate drepturile rezervate.</p>
    </footer>
  );

  const App = () => (
    <div className="page">
      <Header />
      <main>
        <HeroSection />
        <RecentSearches />
      </main>
      <Footer />
    </div>
  );

  ReactDOM.createRoot(document.getElementById('reactMain')).render(<App />);

  // Client-side wiring: real-time filter, recent searches persistence, and auth persistence
  (function() {
    const input = document.querySelector('.search-input');
    const recentList = document.querySelector('.recent-searches ul');
    const results = document.getElementById('results');
    const accountBtn = document.getElementById('accountBtn');
    const accountOverlay = document.getElementById('accountOverlay');
    const accountModal = document.getElementById('accountModal');
    const accountClose = document.getElementById('accountClose');
    const accountForm = document.getElementById('accountForm');

    // Simple in-memory dataset for demo results (replace with API later)
    // Generate a larger set of demo jobs for client-side filtering and testing
    const JOBS = (function generateInitialJobs(){
      const titles = [
        'Programator Frontend','Programator Backend','Fullstack Developer','DevOps Engineer','QA Engineer',
        'Analist Date','Contabil Senior','Specialist HR','Manager Magazin','Vânzător','Designer UI/UX','Product Manager'
      ];
      const companies = ['Acme SRL','TechNova','Alpha Solutions','BestWork','Vesta Group','Orizont','Unifun','NovaMart','RetailPro','FinCorp'];
      const cities = ['Chisinau','Bălți','Cahul','Ungheni','Rîșcani','Orhei','Cimislia'];
      const categories = ['IT','Finante','Retail','Constructii','HR','Marketing','Ingineri'];
      const types = ['Full-time','Part-time','Remote','Contract'];
      const out = [];
      const now = Date.now();
      for(let i=0;i<80;i++){
        const title = titles[i % titles.length] + (i>0 ? ' #' + (i+1) : '');
        const company = companies[i % companies.length];
        const city = cities[i % cities.length];
        const category = categories[i % categories.length];
        const type = types[i % types.length];
        const salaryMin = 3500 + ((i%12) * 300);
        const salaryMax = salaryMin + (1500 + (i%5)*200);
        out.push({
          id: 'job-' + (now + i),
          title,
          company,
          city,
          category,
          type,
          salary: `${salaryMin} - ${salaryMax} MDL`,
          salary_min: salaryMin,
          salary_max: salaryMax,
          snippet: `Responsabilități: experiență în ${category.toLowerCase()}, comunicare, livrare rezultate pentru ${title}.`,
        });
      }
      return out;
    })();

    // Generate a list of demo jobs for a given category (5-10 items)
    function generateSampleJobs(category){
      const cat = String(category || '').trim();
      const cities = ['Chisinau','Bălți','Cahul','Ungheni','Rîșcani'];
      const companies = ['Acme SRL','TechNova','Alpha Solutions','BestWork','Vesta Group','Orizont','Unifun'];
      const titlesByCategory = {
        'it': ['Programator Frontend','Programator Backend','Fullstack Developer','DevOps Engineer','QA Automation'],
        'it, programare': ['Programator Frontend','Inginer Software','Mobile Developer','Trainee Developer','Team Lead'],
        'finante': ['Contabil Senior','Analist Financiar','Trezorerie Specialist','Audit Intern','Consultant Fiscal'],
        'retail': ['Vânzător','Casier','Manager Magazin','Merchandiser','Lucrător Depozit'],
        'constructii': ['Mecanic Echipamente','Muncitor Construcții','Inginer Șantier','Electrician','Șef Echipă'],
        'hr': ['Specialist HR','Recruiter','Talent Acquisition','HR Generalist','Coordonator Training'],
        'marketing': ['Content Writer','Social Media Specialist','SEO Specialist','Brand Manager','PR Coordinator'],
        'ingineri': ['Inginer Proiectare','Inginer Mecanic','Inginer Electric','Inginer Calitate','Tehnician'],
        'default': ['Specialist','Coordonator','Consultant','Asistent','Operator']
      };

      const seed = cat.toLowerCase();
      const pool = titlesByCategory[seed] || titlesByCategory[seed.replace(/\s+/g,'')] || titlesByCategory['default'];
      const count = Math.max(5, Math.min(10, Math.floor(Math.random()*6)+5));
      const results = [];
      for(let i=0;i<count;i++){
        const title = pool[i % pool.length] + (i>0 ? ' - poziție ' + (i+1) : '');
        const company = companies[i % companies.length];
        const city = cities[i % cities.length];
        const salaryMin = 4000 + (i*500);
        const salaryMax = salaryMin + 3000;
        results.push({
          id: 'demo-' + Date.now() + '-' + i,
          title,
          company,
          city,
          category: cat,
          salary: `${salaryMin} - ${salaryMax} MDL`,
          snippet: `Responsabilități: lucrul în echipă, comunicare cu managerii, livrare rezultate pentru rolul ${title}.`,
        });
      }
      return results;
    }

    // Small helper to escape HTML when injecting text into innerHTML
    function escapeHtml(str){
      if (!str) return '';
      return String(str).replace(/[&<>"']/g, function(s){
        return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[s];
      });
    }

    function loadRecent() {
      const raw = localStorage.getItem('recentSearches');
      let items = [];
      try { items = raw ? JSON.parse(raw) : []; } catch(e){ items = []; }
      renderRecent(items);
      return items;
    }

    function renderRecent(items){
      if(!recentList) return;
      recentList.innerHTML = '';
      items.forEach(term => {
        const li = document.createElement('li');
        li.textContent = term;
        li.addEventListener('click', ()=>{
          if(input){ input.value = term; applySearch(term); }
        });
        recentList.appendChild(li);
      });
    }

    function saveRecent(term){
      if(!term) return;
      const raw = localStorage.getItem('recentSearches');
      let items = [];
      try { items = raw ? JSON.parse(raw) : []; } catch(e){ items = []; }
      // move to front, unique
      items = items.filter(i=>i.toLowerCase()!==term.toLowerCase());
      items.unshift(term);
      if(items.length>10) items = items.slice(0,10);
      localStorage.setItem('recentSearches', JSON.stringify(items));
      renderRecent(items);
    }

    function renderResults(list){
      if(!results) return;
      results.innerHTML = '';
      if(!list || list.length===0){
        results.innerHTML = '<p>Niciun rezultat</p>';
        return;
      }
      const frag = document.createDocumentFragment();
      list.forEach(job=>{
        const el = document.createElement('article');
        el.className = 'job-card';
        const salary = job.salary ? `<div class="job-salary">${job.salary}</div>` : '';
        const company = job.company ? `<div class="job-company">${escapeHtml(job.company)}</div>` : '';
        const snippet = job.snippet ? `<p class="job-snippet">${job.snippet}</p>` : '';
        el.innerHTML = `
          <div class="job-card-inner">
            <div class="job-main">
              <h3 class="job-title">${job.title}</h3>
              ${company}
              <div class="job-meta">${job.city} — ${job.category || ''}</div>
            </div>
            <div class="job-side">
              ${salary}
            </div>
            ${snippet}
          </div>
        `;
        frag.appendChild(el);
      });
      results.appendChild(frag);
    }

    // Try remote search first; fallback to local JOBS if API fails
    async function applySearch(term, opts) {
      // term: legacy string query; opts: structured filters { q, city, type, category }
      const q = String(term || (opts && opts.q) || '').trim();
      const params = Object.assign({}, opts || {}, { q });
      localStorage.setItem('lastSearch', q);
      // try remote (send structured params; arrays appended as repeated keys)
      try {
        const usp = new URLSearchParams();
        Object.keys(params || {}).forEach(k => {
          const v = params[k];
          if (v == null) return;
          if (Array.isArray(v)) {
            v.forEach(x => { if (x !== null && x !== '') usp.append(k, x); });
          } else if (v !== '') {
            usp.append(k, v);
          }
        });
        const url = '/api/search.php?' + usp.toString();
        const res = await fetch(url);
        if (!res.ok) throw new Error('Remote search failed');
        const json = await res.json();
        if (json && Array.isArray(json.data)) {
          renderResults(json.data);
          if (q) saveRecent(q);
          return;
        }
        throw new Error('Invalid response');
      } catch (err) {
        // fallback to client filtering using structured opts
        const qq = (params.q || '').toLowerCase();
        const city = (params.city || '').toLowerCase();
        const types = Array.isArray(params.type) ? params.type.map(s=>String(s).toLowerCase()) : (params.type ? [String(params.type).toLowerCase()] : []);
        const categories = Array.isArray(params.category) ? params.category.map(s=>String(s).toLowerCase()) : (params.category ? [String(params.category).toLowerCase()] : []);
        const salaryMinFilter = params.salary_min ? Number(params.salary_min) : null;
        const salaryMaxFilter = params.salary_max ? Number(params.salary_max) : null;

        const matches = JOBS.filter(job => {
          // keyword match in title, company, snippet
          if (qq) {
            const hay = ((job.title||'') + ' ' + (job.company||'') + ' ' + (job.snippet||'')).toLowerCase();
            if (!hay.includes(qq)) return false;
          }
          if (city && job.city && job.city.toLowerCase() !== city) return false;
          if (types.length > 0) {
            if (!job.type || types.indexOf(job.type.toLowerCase()) === -1) return false;
          }
          if (categories.length > 0) {
            if (!job.category || categories.indexOf(job.category.toLowerCase()) === -1) return false;
          }
          if (salaryMinFilter !== null && job.salary_max && Number(job.salary_max) < salaryMinFilter) return false;
          if (salaryMaxFilter !== null && job.salary_min && Number(job.salary_min) > salaryMaxFilter) return false;
          return true;
        });
        // if no filters provided, show all
        if (!params.q && !params.city && (!params.type || (Array.isArray(params.type) && params.type.length===0)) && (!params.category || (Array.isArray(params.category) && params.category.length===0)) && !params.salary_min && !params.salary_max) {
          renderResults(JOBS);
          return;
        }
        // Dacă nu găsește nimic, caută joburi similare (după oraș, categorie, sau salariu)
        if(matches.length === 0 && (params.city || params.category || params.salary_min || params.salary_max)) {
          const fallback = JOBS.filter(job => {
            let cityMatch = params.city && job.city && job.city.toLowerCase() === params.city.toLowerCase();
            let catMatch = false;
            if(params.category){
              if(Array.isArray(params.category)){
                catMatch = params.category.some(cat => job.category && job.category.toLowerCase() === String(cat).toLowerCase());
              } else {
                catMatch = job.category && job.category.toLowerCase() === String(params.category).toLowerCase();
              }
            }
            let salaryMatch = false;
            if(params.salary_min || params.salary_max){
              let min = parseInt(params.salary_min)||0, max = parseInt(params.salary_max)||999999;
              salaryMatch = (job.salary_min && job.salary_min >= min) || (job.salary_max && job.salary_max <= max);
            }
            return cityMatch || catMatch || salaryMatch;
          });
          if(fallback.length > 0){
            results.innerHTML = '<div class="no-results">Nu există potrivire exactă, dar am găsit joburi similare:</div>';
            renderResults(fallback);
            return;
          }
        }
        if(matches.length === 0){
          results.innerHTML = '<div class="no-results">Nu există joburi pentru acest filtru, încearcă altceva!</div>';
          return;
        }
        renderResults(matches);
        if (params.q) saveRecent(params.q);
      }
    }

    // --- Professions carousel population ---
    // Generate 10 sample profession jobs for the carousel
    function generateProfessionJobs(){
      const professions = [
        'Programator Frontend','DevOps Engineer','Data Analyst','Product Manager','UX Designer',
        'Support Engineer','System Administrator','Mobile Developer','QA Engineer','Technical Writer'
      ];
      const companies = ['TechNova','Acme SRL','Orizont','Alpha Solutions','Vesta Group'];
      const cities = ['Chisinau','Bălți','Cahul','Ungheni','Rîșcani'];
      const out = [];
      for(let i=0;i<10;i++){
        const title = professions[i % professions.length];
        const company = companies[i % companies.length];
        const city = cities[i % cities.length];
        const salaryMin = 5000 + i*400;
        const salaryMax = salaryMin + 3000;
        out.push({
          id: 'prof-' + i,
          title: title,
          company: company,
          city: city,
          salary: `${salaryMin} - ${salaryMax} MDL`,
        });
      }
      return out;
    }

    if(input){
      input.addEventListener('input', (e)=>{
        applySearch(e.target.value);
      });
    }

    // load initial state
    renderResults(JOBS);
    loadRecent();
    const last = localStorage.getItem('lastSearch');
    if(last && input){ input.value = last; applySearch(last); }

    // --- Categories (rubrici) real-time filter and sync ---
    const categoriesList = document.querySelector('.categories-list');
    if(categoriesList){
      // create a small filter input above the list if not present
      let catFilter = document.querySelector('.category-filter-input');
      if(!catFilter){
        catFilter = document.createElement('input');
        catFilter.type = 'search';
        catFilter.placeholder = 'Caută rubrica...';
        catFilter.className = 'category-filter-input';
        categoriesList.parentNode.insertBefore(catFilter, categoriesList);
      }

      const items = Array.from(categoriesList.querySelectorAll('li'));

      function filterCategories(q){
        const term = String(q || '').trim().toLowerCase();
        items.forEach(li => {
          const txt = li.textContent.trim().toLowerCase();
          li.style.display = term === '' || txt.includes(term) ? '' : 'none';
        });
      }

      // wire input to filter in real time
      catFilter.addEventListener('input', (e)=>{
        filterCategories(e.target.value);
      });

      // make items accessible (focusable) and clickable
      items.forEach(li => {
        li.setAttribute('role', 'button');
        li.setAttribute('tabindex', '0');

        const activate = ()=>{
          const term = li.textContent.trim();
          // set active class on this and remove from others
          items.forEach(x=>x.classList.toggle('active', x===li));
          // generate demo results for this category and render
          const demo = generateSampleJobs(term);
          renderResults(demo);
          // set search input and persist
          if(input){ input.value = term; }
          localStorage.setItem('lastCategory', term);
          const resEl = document.getElementById('results');
          if(resEl) resEl.scrollIntoView({behavior:'smooth', block:'start'});
        };

        li.addEventListener('click', activate);
        li.addEventListener('keydown', (ev)=>{
          if(ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar'){
            ev.preventDefault();
            activate();
          }
        });
      });

      // restore last selected category highlight
      const lastCat = localStorage.getItem('lastCategory');
      if(lastCat){
        items.forEach(li => {
          if(li.textContent.trim().toLowerCase() === lastCat.toLowerCase()){
            li.classList.add('active');
            // ensure visible
            li.style.display = '';
            // also set filter input
            if(catFilter) catFilter.value = '';
            // apply search for persisted category
            if(input) { input.value = lastCat; applySearch(lastCat); }
          } else {
            li.classList.remove('active');
          }
        });
      }
    }

    // --- Filter modal wiring ---
    function initFilterModal(){
      const filterOverlay = document.getElementById('filterOverlay');
      const filterModal = document.getElementById('filterModal');
      const filterClose = document.getElementById('filterClose');
      const filterForm = document.getElementById('filterForm');
      const filterClear = document.getElementById('filterClear');
      const filterLinks = document.querySelectorAll('[data-filter-link], [aria-label="Filtru"]');
      // Debug: log found filter links
      console.debug('Filter links found:', filterLinks);
      // professions modal elements
      const professionsOverlay = document.getElementById('professionsOverlay');
      const professionsModal = document.getElementById('professionsModal');
      const professionsClose = document.getElementById('professionsClose');
      const professionsListbox = document.querySelector('.professions-listbox');
      const professionsLinks = document.querySelectorAll('[data-professions-link], [aria-label="Profesii"]');

      function openFilterModal(){
        // close account modal if open
        if(typeof closeAccountModal === 'function') closeAccountModal();
        if(filterOverlay) filterOverlay.hidden = false;
        if(filterModal) filterModal.hidden = false;
        // block background scroll and focus first input
        document.body.style.overflow = 'hidden';
        try{ const first = filterForm && filterForm.querySelector('[name="q"]'); if(first) first.focus(); }catch(e){}
        document.addEventListener('keydown', filterEscHandler);
      }
      // expose for debugging
      window.openFilterModal = openFilterModal;
      // also bind directly to any element with aria-label="Filtru" as a fallback
      try{
        const direct = document.querySelector('[aria-label="Filtru"]');
        if(direct){ direct.addEventListener('click', function(e){ e.preventDefault(); openFilterModal(); }); }
      }catch(e){}
      function closeFilterModal(){
        // Forțează ascunderea filtrului și overlay-ului, deblochează scroll-ul
        if(filterOverlay) {
          filterOverlay.hidden = true;
          filterOverlay.style.display = 'none';
        }
        if(filterModal) {
          filterModal.hidden = true;
          filterModal.style.display = 'none';
        }
        document.body.style.overflow = '';
        document.removeEventListener('keydown', filterEscHandler);
      }

      function filterEscHandler(ev){
        if(ev.key === 'Escape') closeFilterModal();
      }

      filterLinks.forEach(el=>{
        el.addEventListener('click',(e)=>{
          console.debug('Filter link clicked:', el);
          e.preventDefault();
          document.dispatchEvent(new CustomEvent('drawer:close'));
          openFilterModal();
        });
      });
      // Fallback: listen at document level for clicks on any element that should open the filter
      document.addEventListener('click', function(evt){
        try{
          const el = evt.target.closest && evt.target.closest('[data-filter-link], [aria-label="Filtru"]');
          if (el) {
            console.debug('Filter click captured by document click fallback', el);
            evt.preventDefault();
            document.dispatchEvent(new CustomEvent('drawer:close'));
            openFilterModal();
          }
        }catch(e){console.warn('Filter click fallback error', e)}
      });
      // Also listen for pointerdown (some mobile browsers) as additional fallback
      document.addEventListener('pointerdown', function(evt){
        try{
          const el = evt.target.closest && evt.target.closest('[data-filter-link], [aria-label="Filtru"]');
          if (el) {
            console.debug('Filter pointerdown captured', el);
            evt.preventDefault();
            document.dispatchEvent(new CustomEvent('drawer:close'));
            openFilterModal();
          }
        }catch(e){/* ignore */}
      });
      // MutationObserver: if header/nav is rendered later (React), attach direct listener when it appears
      try{
        const mo = new MutationObserver((records)=>{
          const el = document.querySelector('[data-filter-link], [aria-label="Filtru"]');
          if (el) {
            console.debug('Filter element appeared, attaching listener', el);
            el.addEventListener('click', function(e){
              console.debug('Filter link clicked (MutationObserver):', el);
              e.preventDefault();
              openFilterModal();
            });
            mo.disconnect();
          }
        });
        mo.observe(document.documentElement, { childList:true, subtree:true });
      }catch(e){/* ignore */}
      // Robust: always close modal on X click, even if bubbling fails
      if(filterClose) {
        filterClose.onclick = function(e) {
          e.preventDefault();
          closeFilterModal();
        };
        filterClose.addEventListener('click', function(e) {
          e.preventDefault();
          closeFilterModal();
        });
        document.addEventListener('click', function(ev) {
          if(ev.target && (ev.target.id === 'filterClose' || ev.target.classList.contains('filter-close'))){
            closeFilterModal();
          }
        });
      }
      if(filterOverlay) {
        filterOverlay.onclick = function(e) {
          // Only close if click is directly on overlay, not bubbling from modal
          if(e.target === filterOverlay) {
            closeFilterModal();
          }
        };
      }

      if(filterForm){
        filterForm.addEventListener('submit', (e)=>{
          e.preventDefault();
          const form = new FormData(filterForm);
          const q = form.get('q') || '';
          const city = form.get('city') || '';
          // read multiple values
          const types = form.getAll('type') || [];
          const categories = form.getAll('category') || [];
          const salary_min = form.get('salary_min') || '';
          const salary_max = form.get('salary_max') || '';
          // show friendly term in input
          const term = [q, city, types.join(','), categories.join(',')].filter(Boolean).join(' ').trim();
          if(input){ input.value = term; }
          applySearch('', { q, city, type: types, category: categories, salary_min, salary_max });
          // persist filters
          localStorage.setItem('lastFilter', JSON.stringify({q,city,types,categories,salary_min,salary_max}));
          closeFilterModal();
        });
      }
      if(filterClear){
        filterClear.addEventListener('click', ()=>{
          if(filterForm){
            filterForm.reset();
          }
          localStorage.removeItem('lastFilter');
        });
      }
    }
    // --- Add job modal wiring ---
    function initAddJobModal(){
      try{ console.debug && console.debug('initAddJobModal() running'); }catch(e){}
      const addBtn = document.getElementById('addJobBtn');
      const addOverlay = document.getElementById('addJobOverlay');
      const addModal = document.getElementById('addJobModal');
      const addClose = document.getElementById('addJobClose');
      const addCancel = document.getElementById('addJobCancel');
      const addForm = document.getElementById('addJobForm');
      const addResult = document.getElementById('addJobResult');

      function openAdd(){
        try{ console.debug && console.debug('openAdd() called'); }catch(e){}
        if(addOverlay){ addOverlay.hidden = false; try{ addOverlay.style.display='block'; }catch(e){} }
        if(addModal){ addModal.hidden = false; try{ addModal.style.display='flex'; }catch(e){} }
        document.body.style.overflow='hidden';
      }
      function closeAdd(){
        try{ console.debug && console.debug('closeAdd() called'); }catch(e){}
        if(addOverlay){ addOverlay.hidden = true; try{ addOverlay.style.display='none'; }catch(e){} }
        if(addModal){ addModal.hidden = true; try{ addModal.style.display='none'; }catch(e){} }
        document.body.style.overflow='';
      }

      if(addBtn) addBtn.addEventListener('click', function(e){ e.preventDefault(); try{ console.debug && console.debug('addJobBtn clicked'); }catch(ex){}; document.dispatchEvent(new CustomEvent('drawer:close')); openAdd(); });
      if(addClose) addClose.addEventListener('click', function(e){ e.preventDefault(); closeAdd(); });
      if(addCancel) addCancel.addEventListener('click', function(e){ e.preventDefault(); closeAdd(); });
      if(addOverlay) addOverlay.addEventListener('click', function(e){ if(e.target === addOverlay) closeAdd(); });

      if(addForm){
        addForm.addEventListener('submit', async function(e){
          e.preventDefault();
          // HTML5 constraint validation: show messages if invalid and don't proceed
          if(addForm && !addForm.checkValidity()){ addForm.reportValidity(); return; }
          if(addResult) { addResult.textContent=''; addResult.className='contact-result'; }
          const form = new FormData(addForm);
          const payload = {
            title: form.get('title') || '',
            description: form.get('description') || '',
            city: form.get('city') || '',
            profession: form.get('profession') || '',
            category: form.get('category') || '',
            job_type: form.get('job_type') || '',
            salary_min: form.get('salary_min') || '',
            salary_max: form.get('salary_max') || '',
            remote: form.get('remote') ? 1 : 0
          };
          try{
            try{ console.debug && console.debug('AddJob submit payload', payload); }catch(e){}
            const res = await fetch(new URL('api/add_job.php', location.href).href, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
            const json = await res.json();
            if(res.ok && json.success){
              if(addResult) { addResult.className='contact-result success'; addResult.textContent = json.message || 'Adăugat cu succes'; }
              // refresh results: call applySearch to reload from server
              try{ applySearch(''); }catch(e){}
              // close modal after short delay
              setTimeout(()=>{ closeAdd(); if(addForm) addForm.reset(); }, 900);
            } else {
              if(addResult) { addResult.className='contact-result error'; addResult.textContent = json.error || 'Eroare la adăugare'; }
            }
          }catch(err){
            if(addResult) { addResult.className='contact-result error'; addResult.textContent = 'Eroare de rețea. Încearcă din nou.'; }
          }
        });
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initFilterModal);
      document.addEventListener('DOMContentLoaded', initAddJobModal);
    } else {
      initFilterModal();
      // ensure Add Job modal wiring runs as well
      try{ initAddJobModal(); }catch(e){}
    }

    // restore last filters if present
    try{
      const lastFilter = JSON.parse(localStorage.getItem('lastFilter')||'null');
      if(lastFilter){
        const ff = document.getElementById('filterForm');
        if(ff){
          if(lastFilter.q) ff.querySelector('[name="q"]').value = lastFilter.q;
          if(lastFilter.city) ff.querySelector('[name="city"]').value = lastFilter.city;
          if(lastFilter.types && Array.isArray(lastFilter.types)){
            const opts = ff.querySelectorAll('[name="type"] option');
            opts.forEach(o=> o.selected = lastFilter.types.indexOf(o.value) !== -1);
          }
          if(lastFilter.categories && Array.isArray(lastFilter.categories)){
            const opts = ff.querySelectorAll('[name="category"] option');
            opts.forEach(o=> o.selected = lastFilter.categories.indexOf(o.value) !== -1);
          }
          if(lastFilter.salary_min) ff.querySelector('[name="salary_min"]').value = lastFilter.salary_min;
          if(lastFilter.salary_max) ff.querySelector('[name="salary_max"]').value = lastFilter.salary_max;
        }
      }
    }catch(err){/* ignore */}

    // -- professions modal wiring --
    function openProfessions(){
      if(typeof closeAccountModal === 'function') closeAccountModal();
      // populate professions list from API if present
      try {
        fetch('/api/professions.php')
          .then(r=>r.json())
          .then(json=>{
            if(json && Array.isArray(json.data) && professionsListbox){
              const ul = professionsListbox.querySelector('ul') || document.createElement('ul');
              ul.innerHTML = '';
              json.data.forEach(p=>{
                const li = document.createElement('li');
                li.setAttribute('data-profession', p.name);
                li.setAttribute('data-profession-id', p.id);
                li.setAttribute('role','button');
                li.setAttribute('tabindex','0');
                li.textContent = p.name;
                ul.appendChild(li);
              });
              if(!professionsListbox.querySelector('ul')) professionsListbox.appendChild(ul);
            }
          })
          .catch(()=>{});
      } catch(e) {}
      if(professionsOverlay) professionsOverlay.hidden = false;
      if(professionsModal) professionsModal.hidden = false;
      document.body.style.overflow = 'hidden';
      try{ const first = professionsModal && professionsModal.querySelector('[data-profession]'); if(first) first.focus(); }catch(e){}
      document.addEventListener('keydown', professionsEscHandler);
    }
    function closeProfessions(){
      if(professionsOverlay) professionsOverlay.hidden = true;
      if(professionsModal) professionsModal.hidden = true;
      if(!(accountModal && !accountModal.hidden)) document.body.style.overflow = '';
      document.removeEventListener('keydown', professionsEscHandler);
    }
    professionsLinks.forEach(el=>el.addEventListener('click',(e)=>{ e.preventDefault(); document.dispatchEvent(new CustomEvent('drawer:close')); openProfessions(); }));
    if(professionsClose) professionsClose.addEventListener('click', closeProfessions);
    if(professionsOverlay) professionsOverlay.addEventListener('click', closeProfessions);
    if(professionsListbox){
      professionsListbox.addEventListener('click',(ev)=>{
        const li = ev.target.closest('[data-profession]');
        if(!li) return;
        const profession = li.getAttribute('data-profession') || li.textContent.trim();
        if(input){ input.value = profession; applySearch(profession); }
        localStorage.setItem('lastCategory', profession);
        closeProfessions();
      });
    }

    function professionsEscHandler(ev){ if(ev.key === 'Escape') closeProfessions(); }

    // --- Carousel basic logic ---
    (function setupCarousel(){
      // Carousel JS dezactivat complet pentru a permite HTML/CSS să afișeze cardurile fără suprascriere sau manipulare.
    })();

    // --- Header shrink/expand on scroll ---
    (function headerScroll(){
      const header = document.querySelector('.site-header');
      if(!header) return;
      let last = window.scrollY;
      header.classList.add('expand');
      window.addEventListener('scroll', ()=>{
        const cur = window.scrollY;
        if(cur > last && cur > 50){
          // scrolling down
          header.classList.add('shrink');
          header.classList.remove('expand');
        } else if(cur < last){
          // scrolling up
          header.classList.remove('shrink');
          header.classList.add('expand');
        }
        last = cur;
      }, {passive:true});
    })();

    // Account modal helpers
    function openAccountModal(){
      if(accountOverlay) accountOverlay.hidden = false;
      if(accountModal) accountModal.hidden = false;
      if(accountModal) accountModal.setAttribute('open','true');
    }
    function closeAccountModal(){
      if(accountOverlay) accountOverlay.hidden = true;
      if(accountModal) accountModal.hidden = true;
      if(accountModal) accountModal.removeAttribute('open');
    }

    if(accountBtn) accountBtn.addEventListener('click', ()=>{
      openAccountModal();
    });
    if(accountClose) accountClose.addEventListener('click', closeAccountModal);
    if(accountOverlay) accountOverlay.addEventListener('click', closeAccountModal);

    // Enhanced account form handler: call API for register/login and handle 2FA modal
    if(accountForm){
      accountForm.addEventListener('submit', async (e)=>{
        e.preventDefault();
        const form = accountForm;
        const fullname = form.fullname && form.fullname.value ? form.fullname.value.trim() : '';
        const email = form.email && form.email.value ? form.email.value.trim() : '';
        const phone = form.phone && form.phone.value ? form.phone.value.trim() : '';
        const password = form.password && form.password.value ? form.password.value : '';
        if(!email || !password){ alert('Email și parola sunt necesare'); return; }

        // If fullname was provided, treat as registration, otherwise login
        try{
          if(fullname){
            // split fullname into first/last
            const parts = fullname.split(/\s+/);
            const first = parts.shift() || '';
            const last = parts.join(' ') || '';
            const payload = { email, password, first, last, phone };
            const res = await fetch('/api/register.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'same-origin' });
            const j = await res.json();
            if(!res.ok){ alert(j.error || 'Eroare la înregistrare'); return; }
            alert(j.message || 'Cont creat. Verifică emailul.');
            // switch to login view by clearing fullname
            form.fullname.value = '';
            return;
          } else {
            const payload = { email, password };
            const res = await fetch('/api/login.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'same-origin' });
            const j = await res.json();
            if(!res.ok){ alert(j.error || 'Autentificare eșuată'); return; }
            if(j.two_factor){
              // show 2FA modal and wait for code
              const overlay = document.getElementById('twoFactorOverlay');
              const modal = document.getElementById('twoFactorModal');
              const twoForm = document.getElementById('twoFactorForm');
              const twoInput = document.getElementById('twoFactorInput');
              const twoResult = document.getElementById('twoFactorResult');
              overlay.hidden = false; modal.hidden = false; try{ overlay.style.display='block'; modal.style.display='flex'; }catch(e){}
              twoResult.textContent = '';
              twoInput.value = '';
              twoInput.focus();
              const onsubmit = async (ev)=>{
                ev.preventDefault();
                if(twoForm && !twoForm.checkValidity()){ twoForm.reportValidity(); return; }
                const code = twoInput.value.trim();
                try{
                  const vres = await fetch('/api/verify_login_code.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code }), credentials: 'same-origin' });
                  const vj = await vres.json();
                  if(!vres.ok){ twoResult.className='contact-result error'; twoResult.textContent = vj.error || 'Verificare eșuată'; return; }
                  twoResult.className='contact-result success'; twoResult.textContent = vj.message || 'Autentificat';
                  // close modal and update UI
                  overlay.hidden = true; modal.hidden = true; try{ overlay.style.display='none'; modal.style.display='none'; }catch(e){}
                  document.dispatchEvent(new CustomEvent('user:updated'));
                  // update nav label
                  const label = accountBtn && accountBtn.querySelector('.nav-label');
                  if(label) label.textContent = (vj.user && (vj.user.first_name || vj.user.email)) || email;
                }catch(err){ twoResult.className='contact-result error'; twoResult.textContent = 'Eroare rețea'; }
                twoForm.removeEventListener('submit', onsubmit);
              };
              twoForm.addEventListener('submit', onsubmit);
              // cancel handler
              document.getElementById('twoFactorCancel')?.addEventListener('click', function(ev){ ev.preventDefault(); overlay.hidden=true; modal.hidden=true; try{ overlay.style.display='none'; modal.style.display='none'; }catch(e){}; twoForm.removeEventListener('submit', onsubmit); });
            } else {
              alert(j.message || 'Autentificat');
              document.dispatchEvent(new CustomEvent('user:updated'));
              const label = accountBtn && accountBtn.querySelector('.nav-label');
              if(label) label.textContent = email;
              openAccountModal();
            }
          }
        }catch(err){ alert('Eroare comunicare cu serverul'); console.error(err); }
      });
    }

    // Auto-open account if user already logged in
    const auth = localStorage.getItem('authUser');
    if(auth){
      // update label
      const label = accountBtn && accountBtn.querySelector('.nav-label');
      if(label) label.textContent = auth;
    }
  })();

})();
