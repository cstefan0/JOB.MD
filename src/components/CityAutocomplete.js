import React, { useState } from 'react';

const cities = [
  'Chisinau', 'Bălți', 'Cahul', 'Anenii Noi', 'Briceni', 'Călărași', 'Căușeni', 'Cimișlia', 'Criuleni', 'Dondușeni', 'Drochia', 'Dubăsari', 'Edineț', 'Fălești', 'Florești', 'Glodeni', 'Hîncești', 'Ialoveni', 'Leova', 'Nisporeni', 'Ocnița', 'Orhei', 'Rezina', 'Rîșcani', 'Sîngerei', 'Soroca', 'Strășeni', 'Șoldănești', 'Ștefan Vodă', 'Taraclia', 'Telenesti', 'Ungheni'
];

export default function CityAutocomplete({ onSelect }) {
  const [input, setInput] = useState('');
  const [show, setShow] = useState(false);
  const filtered = cities.filter(c => c.toLowerCase().includes(input.toLowerCase()));

  return (
    <div className="autocomplete-wrapper">
      <input
        type="text"
        className="search-input"
        placeholder="Caută oraș..."
        value={input}
        onChange={e => { setInput(e.target.value); setShow(true); }}
        onFocus={() => setShow(true)}
        onBlur={() => setTimeout(() => setShow(false), 150)}
      />
      {show && filtered.length > 0 && (
        <ul className="autocomplete-list">
          {filtered.map(city => (
            <li key={city} onMouseDown={() => { onSelect(city); setInput(city); setShow(false); }}>{city}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
