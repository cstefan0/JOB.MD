import React from 'react';
import Header from './components/Header';
import HeroSection from './components/HeroSection';

function App() {
  return (
    <div className="app-root">
      <Header />
      <main className="page-container">
        <HeroSection />
      </main>
    </div>
  );
}

export default App;