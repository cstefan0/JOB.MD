import React, { useState, useEffect } from 'react';
import './HeroSection.css';
import RecentSearches from './RecentSearches';
import ProfessionsCarousel from './ProfessionsCarousel';
import CommentsSection from './CommentsSection';
import ScrollToTopButton from './ScrollToTopButton';

function HeroSection() {
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cities, setCities] = useState(["Chisinau", "Bălți", "Cahul"]);

  // Fetch all cities din backend (o singură dată, la încărcare)
  useEffect(() => {
    fetch('/JOBMD/api/search.php?limit=100')
      .then(r => r.json())
      .then(data => {
        if (data && data.data) {
          const allCities = Array.from(new Set(data.data.map(j => j.city).filter(Boolean)));
          if (allCities.length > 0) setCities(allCities);
        }
      });
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    let params = [];
    if (search) params.push(`q=${encodeURIComponent(search)}`);
    if (city) params.push(`city=${encodeURIComponent(city)}`);
    const url = `/JOBMD/api/search.php?${params.join('&')}`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        setResults(data.data || []);
        setLoading(false);
        if (!data.data || data.data.length === 0) setError('Nu s-au găsit joburi pentru criteriile selectate.');
      })
      .catch(() => {
        setError("Eroare la căutare");
        setLoading(false);
      });
  };

  return (
      <section className="hero-wrapper">
        <div className="hero-content rounded-xxl">
          <div className="hero-left">
            <div className="subtitle">DOAR JOBURI CU SALARII INDICATE</div>
            <h1 className="hero-title">Gaseste jobul potrivit si<br/> vezi salariul din start</h1>
            <p className="hero-desc">Platforma web creata pentru candidati din Moldova. Filtreaza dupa oras, domeniu sau cuvant cheie si primesti oferte transparente.</p>

            <form className="search-form" onSubmit={handleSubmit} style={{marginBottom:24}}>
              <div className="pill search-pill">
                <span className="icon">🔍</span>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Cuvant cheie"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <div className="pill select-pill">
                <span className="icon">📍</span>
                <select
                  className="search-select"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                >
                  <option value="">Toate orașele</option>
                  {cities.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="primary-button btn" disabled={loading} style={{marginTop:12, fontWeight:700, fontSize:20, padding:'16px 32px'}}>Caută joburi</button>
            </form>

            <div style={{minHeight:60}}>
              {loading && <div style={{marginTop:12, fontWeight:600}}>Se caută...</div>}
              {error && <div style={{color:'red',marginTop:12}}>{error}</div>}
              {results.length > 0 && (
                <div style={{marginTop:18}}>
                  <h3 style={{fontSize:22,marginBottom:12}}>Rezultate:</h3>
                  <ul style={{background:'#fff',color:'#20343a',borderRadius:12,padding:16,boxShadow:'0 2px 12px #0001'}}>
                    {results.map(job => (
                      <li key={job.id} style={{marginBottom:18,paddingBottom:12,borderBottom:'1px solid #e6eef0'}}>
                        <b style={{fontSize:18}}>{job.title}</b> <span style={{color:'#6fb9a9',fontWeight:600}}>{job.city}</span><br/>
                        <span>{job.description}</span>
                        {job.salary_min && job.salary_max && (
                          <span style={{marginLeft:8,color:'#6fb9a9',fontWeight:600}}>Salariu: {job.salary_min} - {job.salary_max} MDL</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <aside className="hero-right">
            <RecentSearches />
          </aside>
          <ProfessionsCarousel />
          <CommentsSection />
          <ScrollToTopButton />
        </div>
      </section>
    );
  }

  export default HeroSection;